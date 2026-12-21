//! The press request's checks, its once-a-second ticker and the log line for what was refused.
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager};

use super::cdp::{self, Job};
use super::{
    check, css_viewport, on_page, row_of, tick, whole, Facts, Limiter, Press, Tick, TickFacts,
};
use crate::logbook;
use crate::overlay::{self, Overlay};
use crate::page;
use crate::service;

const TICK: Duration = Duration::from_secs(1);

/// Per page, except the limiter: a new page never resets what the press may cost.
#[derive(Default)]
pub struct State {
    limiter: Mutex<Limiter>,
    logged: AtomicBool,
    watching: AtomicBool,
    /// The generation (plus one) the ticker thread runs for; 0 while none does.
    ticker: AtomicU64,
}

impl State {
    pub fn reset(&self) {
        self.logged.store(false, Ordering::SeqCst);
        self.watching.store(false, Ordering::SeqCst);
    }

    pub fn set_watching(&self, watching: bool) {
        self.watching.store(watching, Ordering::SeqCst);
    }
}

fn state(app: &AppHandle) -> tauri::State<'_, page::Page> {
    page::page(app)
}

/// Logged once per page, however often a request is refused; never with a URL or title.
pub fn refuse(app: &AppHandle, why: &str) {
    if !state(app).press.logged.swap(true, Ordering::SeqCst) {
        logbook::write(
            app,
            &format!("page script: a skip press was refused: {why}"),
        );
    }
}

fn service_row(app: &AppHandle) -> Option<&'static super::Row> {
    service::shown_id(app).as_deref().and_then(row_of)
}

/// The page asked for a press: checks it and, if all holds, runs the hit test and the click.
pub fn request(app: &AppHandle, generation: u64, hotkey: bool, press: Press) {
    let Some(webview) = service::current(app) else {
        return;
    };
    let press = whole(press);
    let scale = overlay::main_window(app).scale_factor();
    let (Ok(url), Ok(size), Ok(scale)) = (webview.url(), webview.size(), scale) else {
        return refuse(app, "the page cannot be read");
    };
    let logical = (
        f64::from(size.width) / scale,
        f64::from(size.height) / scale,
    );
    let handle = app.clone();
    let asked = webview.with_webview(move |platform| {
        let controller = platform.controller();
        let mut zoom = 0.0;
        // SAFETY: the controller is alive during this callback.
        let (core, zoomed) =
            unsafe { (controller.CoreWebView2(), controller.ZoomFactor(&mut zoom)) };
        let (Ok(core), Ok(())) = (core, zoomed) else {
            return refuse(&handle, "the page zoom cannot be read");
        };
        let facts = Facts {
            row: service_row(&handle),
            press,
            same_generation: page::generation(&handle) == generation,
            skip_ads: handle.state::<Overlay>().settings().skip_ads,
            hotkey,
            viewport: css_viewport(logical, zoom),
            url,
            rate_ok: state(&handle)
                .press
                .limiter
                .lock()
                .unwrap()
                .allows(Instant::now()),
            active: page::is_active(&handle),
        };
        match check(&facts) {
            Ok(row) => cdp::start(
                &core,
                Job {
                    app: handle.clone(),
                    generation,
                    hotkey,
                    x: press.x,
                    y: press.y,
                    row,
                },
            ),
            Err(reject) => refuse(&handle, reject.why()),
        }
    });
    if asked.is_err() {
        refuse(app, "the page cannot be reached");
    }
}

/// Right before the click: the same page and address, floawty in use, the switch or hotkey still holding, a slot free.
pub fn may_click(job: &Job) -> bool {
    let app = &job.app;
    let skip_ads = app.state::<Overlay>().settings().skip_ads;
    let still_there = service::current(app)
        .and_then(|webview| webview.url().ok())
        .is_some_and(|url| on_page(job.row, &url));
    page::generation(app) == job.generation
        && still_there
        && page::is_active(app)
        && (skip_ads || job.hotkey)
        && state(app)
            .press
            .limiter
            .lock()
            .unwrap()
            .take(Instant::now())
}

fn tick_facts(app: &AppHandle) -> TickFacts {
    TickFacts {
        skip_ads: app.state::<Overlay>().settings().skip_ads,
        active: page::is_active(app),
        has_row: service_row(app).is_some(),
        watching: state(app).press.watching.load(Ordering::SeqCst),
        ask_pending: page::ask_pending(app),
    }
}

/// Starts the ticker for this page unless one runs; it ends itself when a condition turns false.
pub fn start_ticker(app: &AppHandle, generation: u64) {
    if tick(&tick_facts(app)) == Tick::Stop {
        return;
    }
    let mine = generation + 1;
    if state(app).press.ticker.swap(mine, Ordering::SeqCst) == mine {
        return;
    }
    let app = app.clone();
    thread::spawn(move || run_ticker(&app, generation));
}

fn run_ticker(app: &AppHandle, generation: u64) {
    loop {
        thread::sleep(TICK);
        // A newer page owns the slot by now.
        if page::generation(app) != generation {
            return;
        }
        match tick(&tick_facts(app)) {
            Tick::Stop => break,
            Tick::Skip => {}
            Tick::Ask => page::sync(app),
        }
    }
    let ticker = &state(app).press.ticker;
    let _ = ticker.compare_exchange(generation + 1, 0, Ordering::SeqCst, Ordering::SeqCst);
}
