use super::*;

#[test]
fn reads_a_portrait_status() {
    assert_eq!(
        parse(r#"{"aspect":"portrait","problems":[]}"#),
        Some(Status {
            aspect: StatusAspect::Portrait,
            problems: vec![],
            press: None,
            watching: false,
        })
    );
}

#[test]
fn reads_each_problem_and_both() {
    let problems = |answer: &str| parse(answer).unwrap().problems;
    assert_eq!(
        problems(r#"{"aspect":"landscape","problems":["controls-missing"]}"#),
        vec![Problem::ControlsMissing]
    );
    assert_eq!(
        problems(r#"{"aspect":"landscape","problems":["player-missing"]}"#),
        vec![Problem::PlayerMissing]
    );
    assert_eq!(
        problems(r#"{"aspect":"landscape","problems":["controls-missing","player-missing"]}"#),
        vec![Problem::ControlsMissing, Problem::PlayerMissing]
    );
}

#[test]
fn a_page_without_script_answers_nothing() {
    assert_eq!(parse("null"), None);
    assert_eq!(parse(""), None);
}

#[test]
fn unknown_values_and_fields_are_ignored() {
    assert_eq!(parse(r#"{"aspect":"square","problems":[]}"#), None);
    assert_eq!(
        parse(r#"{"aspect":"portrait","problems":[],"url":"x"}"#),
        None
    );
    assert_eq!(parse(r#"{"aspect":"portrait","problems":["other"]}"#), None);
}

#[test]
fn the_old_single_problem_shape_is_ignored() {
    assert_eq!(parse(r#"{"aspect":"portrait","problem":null}"#), None);
}

#[test]
fn problems_come_sorted_and_once_each() {
    let answer = r#"{"aspect":"portrait","problems":["player-missing","controls-missing","player-missing"]}"#;
    assert_eq!(
        parse(answer).unwrap().problems,
        vec![Problem::ControlsMissing, Problem::PlayerMissing]
    );
}

/// An otherwise valid answer padded with spaces to `len` bytes.
fn padded(len: usize) -> String {
    let answer = r#"{"aspect":"portrait","problems":[]}"#;
    format!("{answer}{}", " ".repeat(len - answer.len()))
}

#[test]
fn an_overlong_answer_is_ignored() {
    assert_eq!(padded(257).len(), 257);
    assert_eq!(parse(&padded(257)), None);
    assert_eq!(parse(&padded(300)), None);
}

#[test]
fn an_answer_of_the_largest_length_is_read() {
    assert_eq!(padded(256).len(), 256);
    assert!(parse(&padded(256)).is_some());
}

#[test]
fn an_answer_with_a_press_and_watching_is_read() {
    let answer = r#"{"aspect":"landscape","problems":[],"press":{"kind":"ad","x":640.5,"y":380},"watching":true}"#;
    assert_eq!(
        parse(answer),
        Some(Status {
            aspect: StatusAspect::Landscape,
            problems: vec![],
            press: Some(Press {
                kind: crate::press::Kind::Ad,
                x: 640.5,
                y: 380.0
            }),
            watching: true,
        })
    );
}

#[test]
fn the_press_and_watching_are_optional_each() {
    let only_watching = parse(r#"{"aspect":"landscape","problems":[],"watching":true}"#).unwrap();
    assert!(only_watching.watching && only_watching.press.is_none());
    let only_press =
        parse(r#"{"aspect":"landscape","problems":[],"press":{"kind":"ad","x":1,"y":2}}"#).unwrap();
    assert!(!only_press.watching && only_press.press.is_some());
}

#[test]
fn a_press_with_unknown_fields_or_another_kind_is_ignored() {
    let with = |press: &str| {
        parse(&format!(
            r#"{{"aspect":"landscape","problems":[],"press":{press}}}"#
        ))
    };
    assert!(with(r#"{"kind":"ad","x":1,"y":2}"#).is_some());
    assert_eq!(with(r#"{"kind":"ad","x":1,"y":2,"w":3}"#), None);
    assert_eq!(with(r#"{"kind":"intro","x":1,"y":2}"#), None);
    assert_eq!(with(r#"{"kind":"skip","x":1,"y":2}"#), None);
    assert_eq!(with(r#"{"kind":"ad","x":1}"#), None);
    assert_eq!(with(r#"{"kind":"ad","x":"1","y":2}"#), None);
}

#[test]
fn an_unknown_top_level_field_next_to_a_press_is_ignored() {
    let answer =
        r#"{"aspect":"landscape","problems":[],"press":{"kind":"ad","x":1,"y":2},"url":"x"}"#;
    assert_eq!(parse(answer), None);
}

#[test]
fn only_plain_service_ids_name_a_script() {
    assert!(valid_id("youtube"));
    assert!(valid_id("custom-1"));
    assert!(!valid_id("../index"));
    assert!(!valid_id("YouTube"));
    assert!(!valid_id(""));
}

#[test]
fn the_sync_script_embeds_the_input_as_json() {
    let script = sync_script(r#"{"hover":true}"#);
    assert!(script.contains(r#"page.sync({"hover":true})"#));
}

#[test]
fn video_only_reaches_the_page_only_in_the_floaty_view() {
    let input = |video_only: bool, mode: Mode| {
        let settings = Settings {
            video_only,
            mode,
            ..Settings::default()
        };
        sync_input(&settings, false, true, false)
    };
    let on = r#""videoOnly":true"#;
    assert!(input(true, Mode::Floaty).contains(on));
    assert!(input(true, Mode::Window).contains(r#""videoOnly":false"#));
    assert!(input(false, Mode::Floaty).contains(r#""videoOnly":false"#));
    assert!(input(false, Mode::Window).contains(r#""videoOnly":false"#));
}

#[test]
fn the_zoom_script_name_can_never_be_a_tile_id() {
    assert!(!valid_id("_zoom"));
}

#[test]
fn zoom_reaches_the_page_only_in_the_floaty_view() {
    let wanted = |zoom: bool, mode: Mode| {
        zoom_wanted(&Settings {
            zoom,
            mode,
            ..Settings::default()
        })
    };
    assert!(wanted(true, Mode::Floaty));
    assert!(!wanted(true, Mode::Window));
    assert!(!wanted(false, Mode::Floaty));
    assert!(!wanted(false, Mode::Window));
}

#[test]
fn the_zoom_script_calls_the_page_function_when_it_exists() {
    assert_eq!(
        zoom_script_call(true),
        "window.__floawtyZoom && window.__floawtyZoom(true)"
    );
    assert!(zoom_script_call(false).ends_with("(false)"));
}

#[test]
fn the_input_has_the_fields_the_page_script_expects() {
    let input = sync_input(&Settings::default(), true, false, false);
    assert_eq!(
        input,
        r#"{"shorts":{"auto":false,"pauseSeconds":1.0,"holdOnHover":true},"hover":true,"active":false,"videoOnly":false,"skip":{"intro":false,"recap":false,"credits":false,"stillWatching":false,"ad":false},"skipNow":false}"#
    );
}

#[test]
fn the_skip_switches_map_one_to_one_and_skip_ads_is_called_ad() {
    let sent = |change: fn(&mut Settings)| {
        let mut settings = Settings::default();
        change(&mut settings);
        let input = sync_input(&settings, false, true, false);
        serde_json::from_str::<serde_json::Value>(&input).unwrap()["skip"].clone()
    };
    let one = |key: &str| {
        let mut skip = serde_json::json!({
            "intro": false, "recap": false, "credits": false, "stillWatching": false, "ad": false
        });
        skip[key] = true.into();
        skip
    };
    assert_eq!(sent(|s| s.skip_intro = true), one("intro"));
    assert_eq!(sent(|s| s.skip_recap = true), one("recap"));
    assert_eq!(sent(|s| s.skip_credits = true), one("credits"));
    assert_eq!(sent(|s| s.skip_still_watching = true), one("stillWatching"));
    assert_eq!(sent(|s| s.skip_ads = true), one("ad"));
}

#[test]
fn skip_now_reaches_the_page_only_when_asked_and_active() {
    let now =
        |active: bool, skip_now: bool| sync_input(&Settings::default(), false, active, skip_now);
    assert!(now(true, true).ends_with(r#""skipNow":true}"#));
    assert!(now(true, false).ends_with(r#""skipNow":false}"#));
    assert!(now(false, true).ends_with(r#""skipNow":false}"#));
    assert!(now(false, false).ends_with(r#""skipNow":false}"#));
}
