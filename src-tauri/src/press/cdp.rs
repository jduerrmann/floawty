//! The hit test and the click through WebView2's DevTools protocol, one call after the other.
use serde_json::{json, Value};
use tauri::AppHandle;
use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2;
use webview2_com::{CallDevToolsProtocolMethodCompletedHandler, CoTaskMemPWSTR, CoTaskMemRef};

use super::run;
use super::{hit_verdict, Row};

/// The element a real click at the point reaches, asked in an isolated world the page cannot
/// patch: `elementFromPoint` skips `pointer-events: none` and answers a pseudo-element's owner,
/// but a shadow host for its tree, so the element itself must match. Its coordinates are the
/// layout viewport's; a pinch zoom would move the click elsewhere.
fn hit_expression(job: &Job) -> String {
    let selector = Value::from(job.row.selector);
    format!(
        "(() => {{ const e = document.elementFromPoint({x}, {y}); \
         const unzoomed = (window.visualViewport?.scale ?? 1) === 1; \
         return {{ ok: unzoomed && !!(e && e.matches({selector})), tag: e && e.tagName }}; }})()",
        x = job.x,
        y = job.y,
    )
}

/// What the click was prepared for; the page may have moved on before it goes out.
#[derive(Clone)]
pub struct Job {
    pub app: AppHandle,
    pub generation: u64,
    pub hotkey: bool,
    pub x: f64,
    pub y: f64,
    pub row: &'static Row,
}

/// Calls a DevTools method; `next` gets the raw answer, empty when the call failed.
fn call(
    core: &ICoreWebView2,
    method: &'static str,
    params: &Value,
    next: impl FnOnce(&ICoreWebView2, String) + 'static,
) {
    let again = core.clone();
    let method = CoTaskMemPWSTR::from(method);
    let params = CoTaskMemPWSTR::from(params.to_string().as_str());
    let handler =
        CallDevToolsProtocolMethodCompletedHandler::create(Box::new(move |result, json| {
            next(&again, if result.is_ok() { json } else { String::new() });
            Ok(())
        }));
    // SAFETY: the strings outlive the call, which copies them.
    let started = unsafe {
        core.CallDevToolsProtocolMethod(
            *CoTaskMemRef::from(&method).as_pcwstr(),
            *CoTaskMemRef::from(&params).as_pcwstr(),
            &handler,
        )
    };
    drop(started);
}

fn parsed(raw: &str) -> Value {
    serde_json::from_str(raw).unwrap_or(Value::Null)
}

/// Prepares the isolated world first, so only one round trip lies between the hit test and the click.
pub fn start(core: &ICoreWebView2, job: Job) {
    call(core, "Page.getFrameTree", &json!({}), move |core, raw| {
        let main_frame = parsed(&raw)["frameTree"]["frame"]["id"].clone();
        if !main_frame.is_string() {
            return failed(&job, "the main frame cannot be read");
        }
        let world = json!({ "frameId": main_frame, "worldName": "floawty" });
        call(
            core,
            "Page.createIsolatedWorld",
            &world,
            move |core, raw| {
                let Some(context) = parsed(&raw)["executionContextId"].as_i64() else {
                    return failed(&job, "no isolated world");
                };
                hit_test(core, job, context);
            },
        );
    });
}

/// The hit test, one round trip before the click.
fn hit_test(core: &ICoreWebView2, job: Job, context: i64) {
    let ask = json!({
        "expression": hit_expression(&job),
        "contextId": context,
        "returnByValue": true,
    });
    call(core, "Runtime.evaluate", &ask, move |core, raw| {
        if !hit_verdict(&raw) {
            return failed(&job, "the node at the point is not the control");
        }
        click(core, &job);
    });
}

/// The user's click: left button pressed and released once, inside the page.
fn click(core: &ICoreWebView2, job: &Job) {
    if !run::may_click(job) {
        return failed(job, "the page or floawty changed meanwhile");
    }
    for (kind, buttons) in [("mousePressed", 1), ("mouseReleased", 0)] {
        let event = json!({
            "type": kind, "x": job.x, "y": job.y,
            "button": "left", "buttons": buttons, "clickCount": 1,
        });
        let job = job.clone();
        call(core, "Input.dispatchMouseEvent", &event, move |_, raw| {
            if raw.is_empty() {
                failed(&job, "the click was not delivered");
            }
        });
    }
}

fn failed(job: &Job, why: &str) {
    run::refuse(&job.app, why);
}
