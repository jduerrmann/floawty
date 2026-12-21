//! Pressing a service's ad skip control as the user's click; Rust checks every request itself.
use std::collections::VecDeque;
use std::time::{Duration, Instant};

use serde::Deserialize;
use serde_json::Value;
use url::Url;

mod cdp;
mod run;
pub use run::{request, start_ticker, State};

/// At least this long between two presses, and at most `MAX_IN_WINDOW` within `WINDOW`.
const MIN_GAP: Duration = Duration::from_secs(2);
const WINDOW: Duration = Duration::from_secs(60);
const MAX_IN_WINDOW: usize = 4;
/// Elements that can host another page; a click on one could land in a foreign frame.
const FRAME_TAGS: [&str; 5] = ["IFRAME", "FRAME", "OBJECT", "EMBED", "FENCEDFRAME"];

/// What a page may ask floawty to press; the answer is untrusted, so the kinds are closed.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Ad,
}

/// A control's centre in CSS pixels of the viewport.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Press {
    pub kind: Kind,
    pub x: f64,
    pub y: f64,
}

/// Which services may ask for which kind, where and on what; data, not logic.
pub struct Row {
    services: &'static [&'static str],
    kind: Kind,
    pub selector: &'static str,
    host: &'static str,
    path: &'static str,
}

const TABLE: [Row; 1] = [Row {
    services: &["youtube", "youtube-shorts"],
    kind: Kind::Ad,
    // A <button> can host no shadow root, so nothing can hide behind the element hit.
    selector: "button.ytp-skip-ad-button",
    host: "www.youtube.com",
    path: "/watch",
}];

pub fn row_of(service_id: &str) -> Option<&'static Row> {
    TABLE.iter().find(|row| row.services.contains(&service_id))
}

/// Everything `check` looks at, gathered right before the click is prepared.
pub struct Facts {
    pub row: Option<&'static Row>,
    pub press: Press,
    pub same_generation: bool,
    pub skip_ads: bool,
    /// This very ask was the skip hotkey's.
    pub hotkey: bool,
    pub viewport: (f64, f64),
    pub url: Url,
    pub rate_ok: bool,
    pub active: bool,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Reject {
    Stale,
    Kind,
    Switch,
    Point,
    Page,
    Rate,
    Inactive,
}

impl Reject {
    fn why(&self) -> &'static str {
        match self {
            Self::Stale => "the page was replaced meanwhile",
            Self::Kind => "the service has no such control kind",
            Self::Switch => "the skip switch is off",
            Self::Point => "the point lies outside the page",
            Self::Page => "this is no watch page",
            Self::Rate => "too many presses",
            Self::Inactive => "floawty is not in use",
        }
    }
}

/// The row the request is allowed on, or the first check it fails.
pub fn check(facts: &Facts) -> Result<&'static Row, Reject> {
    if !facts.same_generation {
        return Err(Reject::Stale);
    }
    let row = facts
        .row
        .filter(|row| row.kind == facts.press.kind)
        .ok_or(Reject::Kind)?;
    if !(facts.skip_ads || facts.hotkey) {
        return Err(Reject::Switch);
    }
    if !inside(facts.press, facts.viewport) {
        return Err(Reject::Point);
    }
    if !on_page(row, &facts.url) {
        return Err(Reject::Page);
    }
    if !facts.rate_ok {
        return Err(Reject::Rate);
    }
    if !facts.active {
        return Err(Reject::Inactive);
    }
    Ok(row)
}

fn inside(press: Press, (width, height): (f64, f64)) -> bool {
    (0.0..width).contains(&press.x) && (0.0..height).contains(&press.y)
}

/// The host exactly, as the page script's press part runs there only.
pub fn on_page(row: &Row, url: &Url) -> bool {
    url.host_str() == Some(row.host) && url.path() == row.path
}

/// The viewport in CSS pixels; page zoom shrinks it. A zoom that makes no sense leaves none.
pub fn css_viewport((width, height): (f64, f64), zoom: f64) -> (f64, f64) {
    if zoom.is_finite() && zoom > 0.0 {
        (width / zoom, height / zoom)
    } else {
        (0.0, 0.0)
    }
}

/// The hit test and the click use the same whole pixel.
pub fn whole(press: Press) -> Press {
    Press {
        x: press.x.round(),
        y: press.y.round(),
        ..press
    }
}

/// Presses over time, kept across pages so no page can reset the count.
#[derive(Default)]
pub struct Limiter {
    presses: VecDeque<Instant>,
}

impl Limiter {
    fn age(now: Instant, press: Instant) -> Duration {
        now.saturating_duration_since(press)
    }

    pub fn allows(&self, now: Instant) -> bool {
        let recent = self
            .presses
            .iter()
            .filter(|&&press| Self::age(now, press) < WINDOW)
            .count();
        let gap_ok = self
            .presses
            .back()
            .is_none_or(|&last| Self::age(now, last) >= MIN_GAP);
        recent < MAX_IN_WINDOW && gap_ok
    }

    /// Counts a press at `now` if the limits allow it.
    pub fn take(&mut self, now: Instant) -> bool {
        if !self.allows(now) {
            return false;
        }
        while self
            .presses
            .front()
            .is_some_and(|&press| Self::age(now, press) >= WINDOW)
        {
            self.presses.pop_front();
        }
        self.presses.push_back(now);
        true
    }
}

pub struct TickFacts {
    pub skip_ads: bool,
    pub active: bool,
    pub has_row: bool,
    pub watching: bool,
    pub ask_pending: bool,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Tick {
    Ask,
    Skip,
    Stop,
}

/// What the once-a-second ticker does now.
pub fn tick(facts: &TickFacts) -> Tick {
    if !(facts.skip_ads && facts.active && facts.has_row && facts.watching) {
        Tick::Stop
    } else if facts.ask_pending {
        Tick::Skip
    } else {
        Tick::Ask
    }
}

/// Whether the node the hit test found lies in the row's selector and is no frame element.
pub fn hit_verdict(json: &str) -> bool {
    let Ok(answer) = serde_json::from_str::<Value>(json) else {
        return false;
    };
    let found = &answer["result"]["value"];
    let frame_tag = |tag: &str| FRAME_TAGS.iter().any(|f| f.eq_ignore_ascii_case(tag));
    answer.get("exceptionDetails").is_none()
        && found["ok"] == true
        && found["tag"].as_str().is_some_and(|tag| !frame_tag(tag))
}

#[cfg(test)]
#[path = "press_tests.rs"]
mod tests;
