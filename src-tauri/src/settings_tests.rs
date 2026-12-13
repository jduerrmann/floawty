use super::*;

#[test]
fn broken_text_gives_defaults() {
    assert_eq!(parse("{ not json"), Settings::default());
}

#[test]
fn missing_fields_are_filled_with_defaults() {
    let settings = parse(r#"{ "version": 1, "opacity": 0.6 }"#);
    assert_eq!(settings.opacity, 0.6);
    assert_eq!(settings.hotkeys, Hotkeys::default());
    assert_eq!(settings.floaty, None);
}

#[test]
fn a_file_without_version_is_migrated_to_the_current_version() {
    let settings = parse(r#"{ "opacity": 0.5 }"#);
    assert_eq!(settings.version, CURRENT_VERSION);
    assert_eq!(settings.opacity, 0.5);
}

#[test]
fn a_file_from_before_window_mode_starts_floaty() {
    let settings =
        parse(r#"{ "version": 1, "floaty": { "x": 16, "y": 16, "width": 480, "height": 270 } }"#);
    assert_eq!(settings.mode, Mode::Floaty);
    assert_eq!(settings.window, None);
    assert_eq!(settings.hotkeys.window_mode, "Ctrl+Alt+Shift+F");
}

#[test]
fn a_file_from_before_the_intro_has_greeted_no_version() {
    let settings = parse(r#"{ "version": 1, "noticeAccepted": true }"#);
    assert_eq!(settings.intro_seen_version, None);
}

#[test]
fn custom_tiles_and_the_last_service_survive_a_round_trip() {
    let settings = Settings {
        notice_accepted: true,
        intro_seen_version: Some("0.1.0".into()),
        custom_tiles: vec![CustomTile {
            id: "custom-1".into(),
            name: "My stream".into(),
            url: "https://example.com/live".into(),
        }],
        last_service: Some(OpenService {
            id: "netflix".into(),
            url: "https://www.netflix.com/browse".into(),
            allowed_domains: vec!["netflix.com".into()],
            sign_in_hosts: vec!["accounts.google.com".into()],
        }),
        ..Settings::default()
    };
    assert_eq!(parse(&to_json(&settings)), settings);
}

#[test]
fn an_open_service_from_before_sign_in_windows_keeps_everything_else() {
    let settings = parse(
        r#"{ "version": 1, "opacity": 0.5, "lastService": { "id": "tiktok",
        "url": "https://www.tiktok.com/foryou", "allowedDomains": ["tiktok.com"] } }"#,
    );
    let service = settings.last_service.expect("the open service survives");
    assert_eq!(service.allowed_domains, vec!["tiktok.com".to_string()]);
    assert!(service.sign_in_hosts.is_empty());
    assert_eq!(settings.opacity, 0.5);
}

#[test]
fn a_file_from_before_tiles_has_no_tiles_and_shows_the_notice() {
    let settings = parse(r#"{ "version": 1, "opacity": 0.5 }"#);
    assert!(!settings.notice_accepted);
    assert!(settings.custom_tiles.is_empty());
    assert_eq!(settings.last_service, None);
    assert_eq!(settings.hotkeys.play_pause, "Ctrl+Alt+Shift+Space");
}

#[test]
fn a_file_from_before_the_settings_panel_gets_default_preferences() {
    let settings = parse(r#"{ "version": 1, "opacity": 0.5 }"#);
    assert_eq!(settings.language, Language::System);
    assert_eq!(
        settings.shorts,
        Shorts {
            auto: false,
            pause_seconds: 1.0,
            hold_on_hover: true,
            portrait_size: PortraitSize::Rotated,
        }
    );
    assert_eq!(settings.floaty_portrait, None);
    assert!(!settings.update_check);
}

#[test]
fn a_file_without_video_only_has_it_off() {
    let settings = parse(r#"{ "version": 1, "opacity": 0.5 }"#);
    assert!(!settings.video_only);
    assert_eq!(settings.hotkeys.video_only, "Ctrl+Alt+Shift+V");
}

#[test]
fn video_only_survives_a_round_trip() {
    assert!(parse(r#"{ "videoOnly": true }"#).video_only);
    let settings = Settings {
        video_only: true,
        ..Settings::default()
    };
    let written = to_json(&settings);
    assert!(written.contains(r#""videoOnly": true"#), "{written}");
    assert_eq!(parse(&written), settings);
}

#[test]
fn a_file_without_zoom_has_it_off() {
    let settings = parse(r#"{ "version": 1, "opacity": 0.5 }"#);
    assert!(!settings.zoom);
    assert_eq!(settings.hotkeys.zoom, "Ctrl+Alt+Shift+Z");
}

#[test]
fn zoom_survives_a_round_trip() {
    assert!(parse(r#"{ "zoom": true }"#).zoom);
    let settings = Settings {
        zoom: true,
        ..Settings::default()
    };
    let written = to_json(&settings);
    assert!(written.contains(r#""zoom": true"#), "{written}");
    assert_eq!(parse(&written), settings);
}

#[test]
fn a_file_without_always_on_top_keeps_floawty_on_top() {
    let settings = parse(r#"{ "version": 1, "opacity": 0.5 }"#);
    assert!(settings.always_on_top);
    assert_eq!(settings.hotkeys.always_on_top, "Ctrl+Alt+Shift+T");
}

#[test]
fn always_on_top_off_survives_a_round_trip() {
    let off = Settings {
        always_on_top: false,
        ..Settings::default()
    };
    assert!(to_json(&off).contains(r#""alwaysOnTop": false"#));
    assert_eq!(parse(&to_json(&off)), off);
}

#[test]
fn an_unknown_language_follows_windows_and_keeps_the_rest() {
    let settings = parse(r#"{ "opacity": 0.5, "language": "klingon" }"#);
    assert_eq!(settings.language, Language::System);
    assert_eq!(settings.opacity, 0.5);
}

#[test]
fn the_theme_follows_windows_unless_light_or_dark_is_chosen() {
    assert_eq!(parse(r#"{ "version": 1 }"#).theme, Theme::System);
    assert_eq!(parse(r#"{ "theme": "light" }"#).theme, Theme::Light);
    assert_eq!(parse(r#"{ "theme": "dark" }"#).theme, Theme::Dark);
    let unknown = parse(r#"{ "opacity": 0.5, "theme": "sepia" }"#);
    assert_eq!((unknown.theme, unknown.opacity), (Theme::System, 0.5));
}

#[test]
fn page_fullscreen_stays_in_the_window_unless_switched_off() {
    assert!(parse(r#"{ "version": 1, "opacity": 0.5 }"#).fullscreen_in_window);
    let off = to_json(&parse(r#"{ "fullscreenInWindow": false }"#));
    assert!(off.contains(r#""fullscreenInWindow": false"#), "{off}");
}

#[test]
fn the_preferences_switch_page_fullscreen_to_the_whole_screen() {
    let preferences = serde_json::from_str(
        r#"{ "language": "en", "theme": "system", "animations": true, "updateCheck": false,
             "fullscreenInWindow": false, "shorts": { "auto": false } }"#,
    )
    .expect("the panel's preferences");
    let mut settings = Settings::default();
    apply_preferences(&mut settings, preferences);
    assert!(!settings.fullscreen_in_window);
}

#[test]
fn animations_are_on_unless_switched_off() {
    let on = to_json(&parse(r#"{ "version": 1, "opacity": 0.5 }"#));
    assert!(on.contains(r#""animations": true"#), "{on}");
    assert!(on.contains(r#""opacity": 0.5"#), "{on}");
    let off = to_json(&parse(r#"{ "animations": false }"#));
    assert!(off.contains(r#""animations": false"#), "{off}");
}

#[test]
fn the_preferences_switch_animations_off() {
    let preferences = serde_json::from_str(
        r#"{ "language": "en", "theme": "system", "animations": false, "updateCheck": false,
             "fullscreenInWindow": true, "shorts": { "auto": false } }"#,
    )
    .expect("the panel's preferences");
    let mut settings = Settings::default();
    apply_preferences(&mut settings, preferences);
    let text = to_json(&settings);
    assert!(text.contains(r#""animations": false"#), "{text}");
}

#[test]
fn preferences_survive_a_round_trip() {
    let mut settings = Settings::default();
    apply_preferences(
        &mut settings,
        Preferences {
            language: Language::De,
            theme: Theme::Dark,
            animations: false,
            shorts: Shorts {
                auto: true,
                pause_seconds: 2.5,
                hold_on_hover: false,
                portrait_size: PortraitSize::Separate,
            },
            update_check: true,
            fullscreen_in_window: false,
            remember_size: true,
            remember_place: false,
            remember_opacity: true,
            skip_intro: true,
            skip_recap: false,
            skip_credits: true,
            skip_still_watching: false,
            skip_ads: true,
        },
    );
    let text = to_json(&settings);
    assert!(text.contains(r#""language": "de""#), "{text}");
    assert!(text.contains(r#""theme": "dark""#), "{text}");
    assert_eq!(parse(&text), settings);
}

#[test]
fn the_shorts_pause_stays_between_0_and_10_seconds() {
    let pause_after = |seconds: f64| {
        let mut settings = Settings::default();
        let shorts = Shorts {
            auto: true,
            pause_seconds: seconds,
            ..Shorts::default()
        };
        apply_preferences(
            &mut settings,
            Preferences {
                language: Language::En,
                theme: Theme::System,
                animations: true,
                shorts,
                update_check: false,
                fullscreen_in_window: true,
                remember_size: false,
                remember_place: false,
                remember_opacity: false,
                skip_intro: false,
                skip_recap: false,
                skip_credits: false,
                skip_still_watching: false,
                skip_ads: false,
            },
        );
        settings.shorts.pause_seconds
    };
    assert_eq!(pause_after(99.0), 10.0);
    assert_eq!(pause_after(-1.0), 0.0);
    assert_eq!(pause_after(f64::NAN), 1.0);
    assert_eq!(
        parse(r#"{ "shorts": { "pauseSeconds": 60 } }"#)
            .shorts
            .pause_seconds,
        10.0
    );
}

#[test]
fn an_unknown_portrait_size_is_read_as_rotated() {
    let settings = parse(r#"{ "shorts": { "portraitSize": "diagonal", "auto": true } }"#);
    assert_eq!(settings.shorts.portrait_size, PortraitSize::Rotated);
    assert!(settings.shorts.auto);
}

#[test]
fn the_separate_portrait_size_is_written_in_lowercase() {
    let mut settings = Settings::default();
    settings.shorts.portrait_size = PortraitSize::Separate;
    assert!(to_json(&settings).contains(r#""portraitSize": "separate""#));
}

#[test]
fn a_saved_portrait_rect_survives_a_round_trip() {
    let settings = Settings {
        floaty_portrait: Some(Rect {
            x: 1634,
            y: 544,
            width: 360,
            height: 640,
        }),
        ..Settings::default()
    };
    let text = to_json(&settings);
    assert!(text.contains(r#""floatyPortrait""#), "{text}");
    assert_eq!(parse(&text), settings);
}

#[test]
fn out_of_range_opacity_is_clamped_on_load() {
    assert_eq!(parse(r#"{ "opacity": 0.01 }"#).opacity, opacity::MIN);
    assert_eq!(parse(r#"{ "opacity": 7 }"#).opacity, 1.0);
}

#[test]
fn written_settings_read_back_the_same() {
    let settings = Settings {
        opacity: 0.7,
        floaty: Some(Rect {
            x: -900,
            y: 300,
            width: 480,
            height: 270,
        }),
        ..Settings::default()
    };
    let text = to_json(&settings);
    assert!(text.contains("\"version\": 1"), "{text}");
    assert_eq!(parse(&text), settings);
}

const SKIP_KEYS: [&str; 5] = [
    "skipIntro",
    "skipRecap",
    "skipCredits",
    "skipStillWatching",
    "skipAds",
];

fn skip_switches(settings: &Settings) -> [bool; 5] {
    [
        settings.skip_intro,
        settings.skip_recap,
        settings.skip_credits,
        settings.skip_still_watching,
        settings.skip_ads,
    ]
}

#[test]
fn the_skip_switches_are_off_by_default_and_in_a_file_from_before_them() {
    assert_eq!(skip_switches(&Settings::default()), [false; 5]);
    let old = parse(r#"{ "version": 1, "opacity": 0.5 }"#);
    assert_eq!(skip_switches(&old), [false; 5]);
    assert_eq!(old.opacity, 0.5);
    assert_eq!(old.hotkeys.skip, "Ctrl+Alt+Shift+S");
}

#[test]
fn the_skip_switches_are_flat_keys_that_survive_a_round_trip() {
    let on = Settings {
        skip_intro: true,
        skip_recap: true,
        skip_credits: true,
        skip_still_watching: true,
        skip_ads: true,
        ..Settings::default()
    };
    let text = to_json(&on);
    for key in SKIP_KEYS {
        assert!(text.contains(&format!("\"{key}\": true")), "{key}: {text}");
    }
    assert_eq!(parse(&text), on);
    assert!(parse(r#"{ "skipAds": true }"#).skip_ads);
}

#[test]
fn a_wrong_type_for_a_skip_switch_makes_the_file_fall_back_to_defaults() {
    for key in SKIP_KEYS {
        let text = format!(r#"{{ "opacity": 0.5, "{key}": "yes" }}"#);
        assert_eq!(parse(&text), Settings::default(), "{key}");
    }
}

#[test]
fn the_preferences_copy_all_five_skip_switches() {
    let panel = |on: &str| {
        let keys = SKIP_KEYS.map(|key| format!(r#""{key}": {on}"#)).join(", ");
        serde_json::from_str::<Preferences>(&format!(
            r#"{{ "language": "en", "theme": "system", "animations": true, "updateCheck": false,
                 "fullscreenInWindow": true, "shorts": {{ "auto": false }}, {keys} }}"#
        ))
        .expect("the panel's preferences")
    };
    let mut settings = Settings::default();
    apply_preferences(&mut settings, panel("true"));
    assert_eq!(skip_switches(&settings), [true; 5]);
    apply_preferences(&mut settings, panel("false"));
    assert_eq!(skip_switches(&settings), [false; 5]);
}

#[test]
fn a_hotkey_set_without_skip_gets_the_default_skip_hotkey() {
    let settings = parse(r#"{ "hotkeys": { "zoom": "Ctrl+Alt+Z" } }"#);
    assert_eq!(settings.hotkeys.zoom, "Ctrl+Alt+Z");
    assert_eq!(settings.hotkeys.skip, "Ctrl+Alt+Shift+S");
}

#[test]
fn loading_moves_skip_off_a_hotkey_another_action_holds() {
    let settings = parse(r#"{ "hotkeys": { "zoom": "Shift+Ctrl+Alt+S" } }"#);
    assert_eq!(settings.hotkeys.zoom, "Shift+Ctrl+Alt+S");
    assert_eq!(settings.hotkeys.skip, "Ctrl+Alt+Shift+K");
}

#[test]
fn graphics_acceleration_is_on_unless_turned_off() {
    assert!(parse(r#"{ "version": 1, "opacity": 0.5 }"#).graphics_acceleration);
    let off = Settings {
        graphics_acceleration: false,
        ..Settings::default()
    };
    assert!(to_json(&off).contains("\"graphicsAcceleration\": false"));
    assert_eq!(parse(&to_json(&off)), off);
}
