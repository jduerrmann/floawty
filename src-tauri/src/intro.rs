//! The brand intro: due on the first start and on the first start of every other version.
use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{AppHandle, Manager};

use crate::overlay::Overlay;
use crate::service;

/// Marks the version greeted at once, so a page that never reports back cannot hold the
/// last service on every start; returns whether the intro plays.
pub fn start(app: &AppHandle, version: &str) -> bool {
    let overlay = app.state::<Overlay>();
    let due = due(overlay.settings().intro_seen_version.as_deref(), version);
    if due {
        overlay.update(app, |s| s.intro_seen_version = Some(version.to_string()));
    }
    app.manage(Intro::new(due));
    due
}

/// The page ended the intro: the last service the start held back opens now.
pub fn finish(app: &AppHandle) -> tauri::Result<()> {
    if !app.state::<Intro>().take() {
        return Ok(());
    }
    match app.state::<Overlay>().settings().last_service {
        Some(last) => service::open(app, last),
        None => Ok(()),
    }
}

/// Any version other than the greeted one counts, release candidates and downgrades included.
pub fn due(seen: Option<&str>, current: &str) -> bool {
    seen != Some(current)
}

/// Whether this start still waits for the page to end the intro.
pub struct Intro {
    pending: AtomicBool,
}

impl Intro {
    pub fn new(pending: bool) -> Self {
        Self {
            pending: AtomicBool::new(pending),
        }
    }

    pub fn pending(&self) -> bool {
        self.pending.load(Ordering::SeqCst)
    }

    /// True only for the first call after a start with the intro.
    pub fn take(&self) -> bool {
        self.pending.swap(false, Ordering::SeqCst)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_first_start_greets() {
        assert!(due(None, "0.1.0"));
    }

    #[test]
    fn the_greeted_version_does_not_greet_again() {
        assert!(!due(Some("0.1.0"), "0.1.0"));
    }

    #[test]
    fn any_other_version_greets_also_a_candidate_or_an_older_one() {
        assert!(due(Some("0.1.0-rc.1"), "0.1.0"));
        assert!(due(Some("0.2.0"), "0.1.0"));
    }

    #[test]
    fn the_end_of_the_intro_counts_once() {
        let intro = Intro::new(true);
        assert!(intro.take());
        assert!(!intro.take());
        assert!(!intro.pending());
    }

    #[test]
    fn without_an_intro_there_is_no_end_to_report() {
        assert!(!Intro::new(false).take());
    }
}
