use super::*;
use std::time::Duration;

fn outcome(facts: &Facts) -> Result<(), Reject> {
    check(facts).map(|_| ())
}

fn watch_url() -> Url {
    Url::parse("https://www.youtube.com/watch?v=abc").unwrap()
}

fn good() -> Facts {
    Facts {
        row: row_of("youtube"),
        press: Press {
            kind: Kind::Ad,
            x: 400.0,
            y: 300.0,
        },
        same_generation: true,
        skip_ads: true,
        hotkey: false,
        viewport: (800.0, 450.0),
        url: watch_url(),
        rate_ok: true,
        active: true,
    }
}

fn at(x: f64, y: f64) -> Press {
    Press {
        kind: Kind::Ad,
        x,
        y,
    }
}

#[test]
fn youtube_and_its_shorts_tile_have_the_ad_row() {
    for id in ["youtube", "youtube-shorts"] {
        let row = row_of(id).expect(id);
        assert_eq!(row.kind, Kind::Ad);
        assert_eq!(row.selector, "button.ytp-skip-ad-button");
        assert_eq!((row.host, row.path), ("www.youtube.com", "/watch"));
    }
}

#[test]
fn other_services_have_no_row() {
    for id in ["netflix", "prime", "disney", "custom-1", "", "YouTube"] {
        assert!(row_of(id).is_none(), "{id}");
    }
}

#[test]
fn a_good_request_passes() {
    assert_eq!(outcome(&good()), Ok(()));
}

#[test]
fn a_service_without_a_row_is_refused() {
    assert_eq!(
        outcome(&Facts {
            row: row_of("netflix"),
            ..good()
        }),
        Err(Reject::Kind)
    );
}

#[test]
fn the_switch_off_refuses_unless_the_hotkey_asked() {
    let off = |hotkey| Facts {
        skip_ads: false,
        hotkey,
        ..good()
    };
    assert_eq!(outcome(&off(false)), Err(Reject::Switch));
    assert_eq!(outcome(&off(true)), Ok(()));
}

#[test]
fn a_point_that_is_not_finite_or_outside_the_viewport_is_refused() {
    let at = |press| Facts { press, ..good() };
    let refused = |x, y| outcome(&at(self::at(x, y))) == Err(Reject::Point);
    assert!(refused(f64::NAN, 10.0));
    assert!(refused(10.0, f64::INFINITY));
    assert!(refused(f64::NEG_INFINITY, 10.0));
    assert!(refused(-1.0, 10.0));
    assert!(refused(10.0, -0.5));
    assert!(refused(800.0, 10.0));
    assert!(refused(10.0, 450.0));
    assert!(!refused(0.0, 0.0));
    assert!(!refused(799.0, 449.0));
}

#[test]
fn page_zoom_shrinks_the_css_viewport() {
    assert_eq!(css_viewport((1200.0, 675.0), 1.0), (1200.0, 675.0));
    assert_eq!(css_viewport((1200.0, 675.0), 1.5), (800.0, 450.0));
    let (width, height) = css_viewport((1200.0, 675.0), 0.0);
    assert!(width == 0.0 && height == 0.0);
    let (width, _) = css_viewport((1200.0, 675.0), f64::NAN);
    assert!(width == 0.0);
}

#[test]
fn a_point_inside_the_unzoomed_page_can_lie_outside_the_zoomed_one() {
    let at_zoom = |zoom| Facts {
        press: at(900.0, 100.0),
        viewport: css_viewport((1200.0, 675.0), zoom),
        ..good()
    };
    assert_eq!(outcome(&at_zoom(1.0)), Ok(()));
    assert_eq!(outcome(&at_zoom(1.5)), Err(Reject::Point));
}

#[test]
fn only_a_youtube_watch_page_is_pressed_on() {
    let on = |url: &str| {
        outcome(&Facts {
            url: Url::parse(url).unwrap(),
            ..good()
        })
    };
    // The page script runs its press part on www.youtube.com only.
    assert_eq!(on("https://youtube.com/watch?v=1"), Err(Reject::Page));
    assert_eq!(on("https://m.youtube.com/watch?v=1"), Err(Reject::Page));
    assert_eq!(on("https://music.youtube.com/watch?v=1"), Err(Reject::Page));
    assert_eq!(on("https://www.youtube.com/shorts/abc"), Err(Reject::Page));
    assert_eq!(on("https://www.youtube.com/"), Err(Reject::Page));
    assert_eq!(on("https://www.youtube.com/watch/x"), Err(Reject::Page));
    assert_eq!(on("https://www.example.org/watch"), Err(Reject::Page));
    assert_eq!(on("https://evilyoutube.com/watch"), Err(Reject::Page));
    assert_eq!(on("https://youtube.com.evil.org/watch"), Err(Reject::Page));
}

#[test]
fn another_generation_the_rate_or_an_inactive_floawty_refuses() {
    let refused = |facts: Facts| outcome(&facts);
    assert_eq!(
        refused(Facts {
            same_generation: false,
            ..good()
        }),
        Err(Reject::Stale)
    );
    assert_eq!(
        refused(Facts {
            rate_ok: false,
            ..good()
        }),
        Err(Reject::Rate)
    );
    assert_eq!(
        refused(Facts {
            active: false,
            ..good()
        }),
        Err(Reject::Inactive)
    );
}

fn seconds(base: Instant, seconds: f64) -> Instant {
    base + Duration::from_secs_f64(seconds)
}

#[test]
fn presses_need_two_seconds_between_them() {
    let (mut limiter, start) = (Limiter::default(), Instant::now());
    assert!(limiter.take(start));
    assert!(!limiter.allows(seconds(start, 1.9)));
    assert!(!limiter.take(seconds(start, 1.9)));
    assert!(limiter.allows(seconds(start, 2.0)));
    assert!(limiter.take(seconds(start, 2.0)));
}

#[test]
fn at_most_four_presses_in_sixty_seconds() {
    let (mut limiter, start) = (Limiter::default(), Instant::now());
    for second in [0.0, 2.0, 4.0, 6.0] {
        assert!(limiter.take(seconds(start, second)), "{second}");
    }
    assert!(!limiter.take(seconds(start, 8.0)));
    assert!(!limiter.take(seconds(start, 59.9)));
    assert!(limiter.take(seconds(start, 60.0)));
    assert!(!limiter.take(seconds(start, 61.0)));
    assert!(limiter.take(seconds(start, 62.0)));
}

#[test]
fn a_refused_press_is_not_counted() {
    let (mut limiter, start) = (Limiter::default(), Instant::now());
    assert!(limiter.take(start));
    assert!(!limiter.take(seconds(start, 1.0)));
    assert!(limiter.take(seconds(start, 2.0)));
}

fn ticking() -> TickFacts {
    TickFacts {
        skip_ads: true,
        active: true,
        has_row: true,
        watching: true,
        ask_pending: false,
    }
}

#[test]
fn the_ticker_asks_only_when_every_condition_holds() {
    assert_eq!(tick(&ticking()), Tick::Ask);
    let stops = |facts: TickFacts| assert_eq!(tick(&facts), Tick::Stop);
    stops(TickFacts {
        skip_ads: false,
        ..ticking()
    });
    stops(TickFacts {
        active: false,
        ..ticking()
    });
    stops(TickFacts {
        has_row: false,
        ..ticking()
    });
    stops(TickFacts {
        watching: false,
        ..ticking()
    });
}

#[test]
fn a_pending_ask_skips_the_tick_and_a_stopped_ticker_stays_stopped() {
    let pending = |facts: TickFacts| {
        tick(&TickFacts {
            ask_pending: true,
            ..facts
        })
    };
    assert_eq!(pending(ticking()), Tick::Skip);
    assert_eq!(
        pending(TickFacts {
            skip_ads: false,
            ..ticking()
        }),
        Tick::Stop
    );
}

fn verdict(tag: &str, ok: bool) -> bool {
    hit_verdict(&format!(
        r#"{{"result":{{"type":"object","value":{{"ok":{ok},"tag":"{tag}","cls":"ytp-skip-ad-button"}}}}}}"#
    ))
}

#[test]
fn a_node_inside_the_selector_is_clicked() {
    assert!(verdict("BUTTON", true));
    assert!(verdict("SPAN", true));
}

#[test]
fn a_node_outside_the_selector_is_not() {
    assert!(!verdict("BUTTON", false));
    assert!(!verdict("DIV", false));
}

#[test]
fn a_frame_element_is_never_clicked_even_inside_the_selector() {
    for tag in [
        "IFRAME",
        "FRAME",
        "OBJECT",
        "EMBED",
        "FENCEDFRAME",
        "iframe",
        "Embed",
    ] {
        assert!(!verdict(tag, true), "{tag}");
    }
}

#[test]
fn missing_or_garbled_answers_click_nothing() {
    for json in [
        "",
        "null",
        "not json",
        "{}",
        r#"{"result":{}}"#,
        r#"{"result":{"value":null}}"#,
        r#"{"result":{"value":{"ok":true}}}"#,
        r#"{"result":{"value":{"tag":"BUTTON"}}}"#,
        r#"{"result":{"value":{"ok":"true","tag":"BUTTON"}}}"#,
        r#"{"result":{"value":{"ok":true,"tag":7}}}"#,
        r#"{"exceptionDetails":{"text":"x"},"result":{"value":{"ok":true,"tag":"BUTTON"}}}"#,
    ] {
        assert!(!hit_verdict(json), "{json}");
    }
}

#[test]
fn the_point_is_rounded_before_it_is_checked_and_clicked() {
    assert_eq!(whole(at(10.4, 20.5)), at(10.0, 21.0));
    assert!(whole(at(f64::NAN, 1.0)).x.is_nan());
}
