//! Page scripts: floawty asks the service page's adapter script; the page never calls floawty.
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::geometry::Aspect;
use crate::logbook;
use crate::mode::Mode;
use crate::overlay::{self, Overlay};
use crate::press::{self, Press};
use crate::service;
use crate::settings::Settings;

/// After a title change the page needs a moment before its controls can be judged.
const PROBLEM_CHECK_DELAY: Duration = Duration::from_secs(3);
/// A status is a short aspect and a few problems; anything longer did not come from floawty's script.
const MAX_ANSWER_LEN: usize = 256;
/// An ask whose answer never came stops holding the ticker back after this long.
const ASK_STALE: Duration = Duration::from_secs(5);
const MAX_ID_LEN: usize = 32;

#[derive(Default)]
pub struct Page {
    scripted: AtomicBool,
    /// Rises with every opened or closed service, so answers from an earlier page are dropped.
    generation: AtomicU64,
    /// Rises with every wake-up, so only the newest delayed check runs.
    wakes: AtomicU64,
    /// Each problem is logged once per opened service, however often the page reports it.
    logged: Mutex<Vec<Problem>>,
    hover: AtomicBool,
    /// When the ask still waiting for its answer went out.
    asked_at: Mutex<Option<Instant>>,
    pub(crate) press: press::State,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SyncInput {
    shorts: SyncShorts,
    hover: bool,
    active: bool,
    video_only: bool,
    skip: SyncSkip,
    /// True only for the skip hotkey's own ask; the page presses what the switches leave alone.
    skip_now: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SyncShorts {
    auto: bool,
    pause_seconds: f64,
    hold_on_hover: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SyncSkip {
    intro: bool,
    recap: bool,
    credits: bool,
    still_watching: bool,
    ad: bool,
}

#[derive(Debug, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Status {
    aspect: StatusAspect,
    problems: Vec<Problem>,
    /// A skip control the page asks floawty to press as the user's click.
    #[serde(default)]
    press: Option<Press>,
    /// The page shows a watch page: the ticker may ask once a second.
    #[serde(default)]
    watching: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(rename_all = "lowercase")]
enum StatusAspect {
    Portrait,
    Landscape,
}

/// What the page script cannot find; the bar warns about it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Problem {
    ControlsMissing,
    PlayerMissing,
}

impl Problem {
    fn log_line(self) -> &'static str {
        match self {
            Self::ControlsMissing => "page script: the service's controls are missing",
            Self::PlayerMissing => "page script: video only cannot find the player",
        }
    }
}

pub(crate) fn page(app: &AppHandle) -> tauri::State<'_, Page> {
    app.state::<Page>()
}

fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= MAX_ID_LEN
        && id
            .bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

/// The adapter's page script from floawty's own build, if the service has one.
pub fn script(app: &AppHandle, service_id: &str) -> Option<String> {
    if !valid_id(service_id) {
        return None;
    }
    asset_script(app, &format!("page/{service_id}.js"))
}

/// The zoom script for every service page; its fixed asset name never passes `valid_id`.
pub fn zoom_script(app: &AppHandle) -> Option<String> {
    asset_script(app, "page/_zoom.js")
}

fn asset_script(app: &AppHandle, path: &str) -> Option<String> {
    let asset = app.asset_resolver().get(path.into())?;
    let text = String::from_utf8(asset.bytes().to_vec()).ok()?;
    // A missing asset falls back to index.html, which must never run inside a service page.
    if text.trim_start().starts_with('<') {
        return None;
    }
    Some(text)
}

/// Zoom works in the floaty view only; window mode shows the page as it is.
fn zoom_wanted(settings: &Settings) -> bool {
    settings.zoom && settings.mode == Mode::Floaty
}

fn zoom_script_call(on: bool) -> String {
    format!("window.__floawtyZoom && window.__floawtyZoom({on})")
}

/// Tells the open service page whether to zoom; a page without the script ignores it.
pub fn push_zoom(app: &AppHandle) {
    let Some(webview) = service::current(app) else {
        return;
    };
    let on = zoom_wanted(&app.state::<Overlay>().settings());
    let _ = webview.eval(zoom_script_call(on));
}

/// A service was opened or closed: forget everything the previous page reported.
pub fn reset(app: &AppHandle, scripted: bool) {
    page(app).generation.fetch_add(1, Ordering::SeqCst);
    page(app).scripted.store(scripted, Ordering::SeqCst);
    page(app).logged.lock().unwrap().clear();
    page(app).press.reset();
    *page(app).asked_at.lock().unwrap() = None;
    app.state::<Overlay>().set_page_problems(Vec::new());
    overlay::set_aspect(app, Aspect::Landscape);
}

/// The page changed (title or load): ask now, and once more when its controls have settled.
pub fn wake(app: &AppHandle) {
    sync(app);
    let ticket = page(app).wakes.fetch_add(1, Ordering::SeqCst) + 1;
    let app = app.clone();
    thread::spawn(move || {
        thread::sleep(PROBLEM_CHECK_DELAY);
        if page(&app).wakes.load(Ordering::SeqCst) == ticket {
            sync(&app);
        }
    });
}

/// The cursor entered or left floawty; only a change is passed on.
pub fn set_hover(app: &AppHandle, inside: bool) {
    if page(app).hover.swap(inside, Ordering::SeqCst) != inside {
        sync(app);
    }
}

/// Hands the page floawty's settings, the hover and whether floawty is seen, and applies the answer.
pub fn sync(app: &AppHandle) {
    ask(app, false);
}

/// The skip hotkey: like `sync`, and the page also presses the skip buttons the switches leave alone.
pub fn sync_skip(app: &AppHandle) {
    ask(app, true);
}

fn ask(app: &AppHandle, skip_now: bool) {
    let state = page(app);
    if !state.scripted.load(Ordering::SeqCst) {
        return;
    }
    let Some(webview) = service::current(app) else {
        return;
    };
    let generation = state.generation.load(Ordering::SeqCst);
    let hover = state.hover.load(Ordering::SeqCst);
    let script = sync_script(&input(app, hover, skip_now));
    let handle = app.clone();
    *state.asked_at.lock().unwrap() = Some(Instant::now());
    let asked = webview.eval_with_callback(script, move |answer| {
        *page(&handle).asked_at.lock().unwrap() = None;
        // On the main thread, like settling and mode changes, so they never interleave.
        let app = handle.clone();
        let _ = handle.run_on_main_thread(move || apply(&app, generation, skip_now, &answer));
    });
    if let Err(error) = asked {
        *state.asked_at.lock().unwrap() = None;
        logbook::write(app, &format!("could not ask the page script: {error}"));
    }
}

/// A service goes out of sight awake: its page script rests as if floawty were hidden.
pub fn rest(app: &AppHandle, webview: &tauri::Webview) {
    let input = sync_input(&app.state::<Overlay>().settings(), false, false, false);
    let _ = webview.eval(sync_script(&input));
}

fn input(app: &AppHandle, hover: bool, skip_now: bool) -> String {
    let settings = app.state::<Overlay>().settings();
    sync_input(&settings, hover, is_active(app), skip_now)
}

/// floawty is shown and the settings do not cover the service.
pub(crate) fn is_active(app: &AppHandle) -> bool {
    let shown = overlay::main_window(app).is_visible().unwrap_or(false);
    shown && !app.state::<Overlay>().state().settings_open
}

pub(crate) fn generation(app: &AppHandle) -> u64 {
    page(app).generation.load(Ordering::SeqCst)
}

/// An ask is out and its answer has not come, for a short while at most.
pub(crate) fn ask_pending(app: &AppHandle) -> bool {
    let asked_at = *page(app).asked_at.lock().unwrap();
    asked_at.is_some_and(|at| at.elapsed() < ASK_STALE)
}

/// Video only works in the floaty view only; window mode shows the whole page.
fn sync_input(settings: &Settings, hover: bool, active: bool, skip_now: bool) -> String {
    let shorts = &settings.shorts;
    let input = SyncInput {
        shorts: SyncShorts {
            auto: shorts.auto,
            pause_seconds: shorts.pause_seconds,
            hold_on_hover: shorts.hold_on_hover,
        },
        hover,
        active,
        video_only: settings.video_only && settings.mode == Mode::Floaty,
        skip: SyncSkip {
            intro: settings.skip_intro,
            recap: settings.skip_recap,
            credits: settings.skip_credits,
            still_watching: settings.skip_still_watching,
            ad: settings.skip_ads,
        },
        skip_now: skip_now && active,
    };
    serde_json::to_string(&input).expect("the sync input always serializes")
}

fn sync_script(input: &str) -> String {
    format!(
        "(() => {{ try {{ const page = window.__floawty; \
         return page ? page.sync({input}) : null; }} catch {{ return null; }} }})()"
    )
}

/// Reads the page's answer; it comes from a web page, so anything unexpected is ignored.
fn parse(answer: &str) -> Option<Status> {
    if answer.len() > MAX_ANSWER_LEN {
        return None;
    }
    let mut status = serde_json::from_str::<Option<Status>>(answer)
        .ok()
        .flatten()?;
    status.problems.sort();
    status.problems.dedup();
    Some(status)
}

fn apply(app: &AppHandle, generation: u64, skip_now: bool, answer: &str) {
    let state = page(app);
    if state.generation.load(Ordering::SeqCst) != generation {
        return;
    }
    let Some(status) = parse(answer) else {
        // A page without floawty's script (a sign-in page in the view) keeps no ticker alive.
        state.press.set_watching(false);
        return;
    };
    // Before the early return below: a press does not depend on the problems changing.
    state.press.set_watching(status.watching);
    if let Some(wanted) = status.press {
        press::request(app, generation, skip_now, wanted);
    }
    press::start_ticker(app, generation);
    let aspect = match status.aspect {
        StatusAspect::Portrait => Aspect::Portrait,
        StatusAspect::Landscape => Aspect::Landscape,
    };
    overlay::set_aspect(app, aspect);
    if !app
        .state::<Overlay>()
        .set_page_problems(status.problems.clone())
    {
        return;
    }
    let new: Vec<Problem> = {
        let mut logged = state.logged.lock().unwrap();
        let new: Vec<Problem> = status
            .problems
            .into_iter()
            .filter(|p| !logged.contains(p))
            .collect();
        logged.extend(&new);
        new
    };
    for problem in new {
        logbook::write(app, problem.log_line());
    }
    overlay::emit_state(app);
}

#[cfg(test)]
#[path = "page_tests.rs"]
mod tests;
