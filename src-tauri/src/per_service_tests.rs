use super::*;
use crate::settings::{CustomTile, OpenService, PortraitSize};

const AREA: Rect = Rect {
    x: 0,
    y: 0,
    width: 1920,
    height: 1040,
};
const LEFT_AREA: Rect = Rect {
    x: -1920,
    y: 0,
    width: 1920,
    height: 1040,
};
// Snapped into the bottom-right corner.
const SMALL: Rect = Rect {
    x: 1440,
    y: 770,
    width: 480,
    height: 270,
};
// Snapped into the top-left corner.
const BIG: Rect = Rect {
    x: 0,
    y: 0,
    width: 1280,
    height: 720,
};
const UPRIGHT: Rect = Rect {
    x: 1560,
    y: 400,
    width: 360,
    height: 640,
};

fn screen() -> Screen {
    Screen {
        scale: 1.0,
        work_areas: vec![AREA],
    }
}

fn open(id: &str) -> Option<OpenService> {
    Some(OpenService {
        id: id.into(),
        url: format!("https://{id}.example/"),
        allowed_domains: vec![],
        sign_in_hosts: vec![],
    })
}

fn remembering(size: bool, place: bool, opacity: bool) -> Settings {
    Settings {
        remember_size: size,
        remember_place: place,
        remember_opacity: opacity,
        ..Settings::default()
    }
}

fn record(floaty: Rect) -> Geometry {
    Geometry {
        floaty,
        floaty_portrait: None,
    }
}

#[test]
fn with_every_switch_off_nothing_is_captured() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        opacity: 0.5,
        last_service: open("youtube"),
        ..Settings::default()
    };
    capture(&mut settings);
    assert!(settings.service_geometry.is_empty());
    assert!(settings.service_opacity.is_empty());
}

#[test]
fn without_an_open_service_nothing_is_captured() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(true, true, true)
    };
    capture(&mut settings);
    assert!(settings.service_geometry.is_empty());
    assert!(settings.service_opacity.is_empty());
}

#[test]
fn size_or_place_captures_both_floaty_rects_of_the_open_service() {
    for (size, place) in [(true, false), (false, true)] {
        let mut settings = Settings {
            floaty: Some(SMALL),
            floaty_portrait: Some(UPRIGHT),
            last_service: open("youtube"),
            ..remembering(size, place, false)
        };
        capture(&mut settings);
        let expected = Geometry {
            floaty: SMALL,
            floaty_portrait: Some(UPRIGHT),
        };
        assert_eq!(settings.service_geometry.get("youtube"), Some(&expected));
        assert!(settings.service_opacity.is_empty());
    }
}

#[test]
fn opacity_captures_only_the_opacity() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        opacity: 0.6,
        last_service: open("netflix"),
        ..remembering(false, false, true)
    };
    capture(&mut settings);
    assert!(settings.service_geometry.is_empty());
    assert_eq!(settings.service_opacity.get("netflix"), Some(&0.6));
}

#[test]
fn a_first_visit_keeps_the_overlay_as_it_is() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        opacity: 0.7,
        ..remembering(true, true, true)
    };
    recall(&mut settings, "twitch", SMALL, &screen());
    assert_eq!(settings.floaty, Some(SMALL));
    assert_eq!(settings.opacity, 0.7);
}

#[test]
fn size_and_place_bring_back_the_whole_rect() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(true, true, false)
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    recall(&mut settings, "netflix", SMALL, &screen());
    assert_eq!(settings.floaty, Some(BIG));
}

#[test]
fn size_alone_grows_from_the_snapped_corner() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(true, false, false)
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    recall(&mut settings, "netflix", SMALL, &screen());
    let grown = Rect {
        x: 640,
        y: 320,
        width: 1280,
        height: 720,
    };
    assert_eq!(settings.floaty, Some(grown));
}

#[test]
fn place_alone_moves_and_keeps_the_size() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(false, true, false)
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    recall(&mut settings, "netflix", SMALL, &screen());
    let moved = Rect {
        x: 0,
        y: 0,
        ..SMALL
    };
    assert_eq!(settings.floaty, Some(moved));
}

#[test]
fn a_place_on_a_missing_monitor_is_ignored_but_the_size_still_applies() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(true, true, false)
    };
    let gone = Rect {
        x: LEFT_AREA.x,
        ..BIG
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(gone));
    recall(&mut settings, "netflix", SMALL, &screen());
    let grown = Rect {
        x: 640,
        y: 320,
        width: 1280,
        height: 720,
    };
    assert_eq!(settings.floaty, Some(grown));
}

#[test]
fn a_place_on_another_existing_monitor_is_kept() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(true, true, false)
    };
    let left = Rect {
        x: LEFT_AREA.x,
        ..BIG
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(left));
    let both = Screen {
        work_areas: vec![AREA, LEFT_AREA],
        ..screen()
    };
    recall(&mut settings, "netflix", SMALL, &both);
    assert_eq!(settings.floaty, Some(left));
}

#[test]
fn size_brings_back_the_services_own_upright_size() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(true, false, false)
    };
    settings.shorts.portrait_size = PortraitSize::Separate;
    let tiktok = Geometry {
        floaty: SMALL,
        floaty_portrait: Some(UPRIGHT),
    };
    settings.service_geometry.insert("tiktok".into(), tiktok);
    recall(&mut settings, "tiktok", SMALL, &screen());
    assert_eq!(settings.floaty_portrait, Some(UPRIGHT));
}

#[test]
fn place_alone_leaves_the_upright_size() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(false, true, false)
    };
    let tiktok = Geometry {
        floaty: SMALL,
        floaty_portrait: Some(UPRIGHT),
    };
    settings.service_geometry.insert("tiktok".into(), tiktok);
    recall(&mut settings, "tiktok", SMALL, &screen());
    assert_eq!(settings.floaty_portrait, None);
}

#[test]
fn opacity_comes_back_only_with_its_switch() {
    for (switch, expected) in [(true, 0.4), (false, 1.0)] {
        let mut settings = Settings {
            floaty: Some(SMALL),
            ..remembering(true, true, switch)
        };
        settings.service_opacity.insert("netflix".into(), 0.4);
        recall(&mut settings, "netflix", SMALL, &screen());
        assert_eq!(settings.opacity, expected);
    }
}

#[test]
fn switched_off_size_and_place_leave_the_geometry() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(false, false, true)
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    recall(&mut settings, "netflix", SMALL, &screen());
    assert_eq!(settings.floaty, Some(SMALL));
}

#[test]
fn recalled_values_survive_the_next_capture() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        opacity: 1.0,
        ..remembering(true, true, true)
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    settings.service_opacity.insert("netflix".into(), 0.4);
    settings.last_service = open("netflix");
    recall(&mut settings, "netflix", SMALL, &screen());
    capture(&mut settings);
    assert_eq!(settings.service_geometry.get("netflix"), Some(&record(BIG)));
    assert_eq!(settings.service_opacity.get("netflix"), Some(&0.4));
}

#[test]
fn removed_own_tiles_lose_their_values_services_keep_theirs() {
    let mut settings = Settings {
        custom_tiles: vec![CustomTile {
            id: "custom-2".into(),
            name: "Kept".into(),
            url: "https://kept.example/".into(),
        }],
        ..Settings::default()
    };
    for id in ["netflix", "custom-1", "custom-2"] {
        settings.service_geometry.insert(id.into(), record(BIG));
        settings.service_opacity.insert(id.into(), 0.5);
    }
    prune(&mut settings);
    let kept = |map: Vec<&String>| map.into_iter().cloned().collect::<Vec<_>>();
    assert_eq!(
        kept(settings.service_geometry.keys().collect()),
        ["custom-2", "netflix"]
    );
    assert_eq!(
        kept(settings.service_opacity.keys().collect()),
        ["custom-2", "netflix"]
    );
}

#[test]
fn size_without_a_saved_upright_size_forgets_the_previous_services_one() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        floaty_portrait: Some(UPRIGHT),
        ..remembering(true, false, false)
    };
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    recall(&mut settings, "netflix", SMALL, &screen());
    assert_eq!(settings.floaty_portrait, None);
}

#[test]
fn a_broken_per_service_value_is_read_like_any_broken_value() {
    for broken in [
        r#""serviceGeometry": { "netflix": "wide" }"#,
        r#""serviceOpacity": { "netflix": "half" }"#,
        r#""serviceOpacity": [0.5]"#,
        r#""rememberSize": "yes""#,
    ] {
        let text = format!(r#"{{ "version": 1, "opacity": 0.5, {broken} }}"#);
        assert_eq!(
            crate::settings::parse(&text),
            Settings::default(),
            "{broken}"
        );
    }
}

#[test]
fn reading_the_file_forgets_values_of_own_tiles_that_are_gone() {
    let settings = crate::settings::parse(
        r#"{ "version": 1, "serviceOpacity": { "custom-9": 0.5, "netflix": 0.4 } }"#,
    );
    assert_eq!(settings.service_opacity.len(), 1);
    assert_eq!(settings.service_opacity.get("netflix"), Some(&0.4));
}

#[test]
fn reading_the_file_keeps_per_service_opacity_in_range() {
    let settings =
        crate::settings::parse(r#"{ "version": 1, "serviceOpacity": { "netflix": 7 } }"#);
    assert_eq!(settings.service_opacity.get("netflix"), Some(&1.0));
}

#[test]
fn per_service_values_survive_a_round_trip() {
    let mut settings = remembering(true, false, true);
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    settings.service_opacity.insert("netflix".into(), 0.4);
    let text = crate::settings::to_json(&settings);
    assert_eq!(crate::settings::parse(&text), settings);
}

#[test]
fn a_file_from_before_per_service_remembers_nothing() {
    let settings = crate::settings::parse(r#"{ "version": 1, "opacity": 0.5 }"#);
    let switches = (
        settings.remember_size,
        settings.remember_place,
        settings.remember_opacity,
    );
    assert_eq!(switches, (false, false, false));
    assert!(settings.service_geometry.is_empty());
}

#[test]
fn the_open_service_shows_its_own_opacity_while_opacity_is_remembered() {
    let mut settings = Settings {
        opacity: 0.9,
        last_service: open("netflix"),
        ..remembering(false, false, true)
    };
    settings.service_opacity.insert("netflix".into(), 0.4);
    assert_eq!(open_opacity(&settings), 0.4);
    settings.remember_opacity = false;
    assert_eq!(open_opacity(&settings), 0.9);
    settings.remember_opacity = true;
    settings.last_service = open("twitch");
    assert_eq!(open_opacity(&settings), 0.9);
}

#[test]
fn place_alone_keeps_the_snapped_corner_of_the_services_place() {
    let mut settings = Settings {
        floaty: Some(BIG),
        ..remembering(false, true, false)
    };
    settings
        .service_geometry
        .insert("youtube".into(), record(SMALL));
    recall(&mut settings, "youtube", BIG, &screen());
    let in_the_corner = Rect {
        x: 640,
        y: 320,
        ..BIG
    };
    assert_eq!(settings.floaty, Some(in_the_corner));
}

#[test]
fn place_alone_stays_on_the_monitor_of_the_services_place() {
    let mut settings = Settings {
        floaty: Some(BIG),
        ..remembering(false, true, false)
    };
    let on_the_left = Rect {
        x: LEFT_AREA.x + 1440,
        ..SMALL
    };
    settings
        .service_geometry
        .insert("youtube".into(), record(on_the_left));
    let both = Screen {
        work_areas: vec![AREA, LEFT_AREA],
        ..screen()
    };
    recall(&mut settings, "youtube", BIG, &both);
    let expected = Rect {
        x: LEFT_AREA.x + 640,
        y: 320,
        ..BIG
    };
    assert_eq!(settings.floaty, Some(expected));
}

#[test]
fn size_alone_grows_on_the_monitor_of_the_overlay_not_of_the_window() {
    let mut settings = remembering(true, false, false);
    let on_the_left = Rect {
        x: LEFT_AREA.x + 1440,
        ..SMALL
    };
    settings.floaty = Some(on_the_left);
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    let both = Screen {
        work_areas: vec![AREA, LEFT_AREA],
        ..screen()
    };
    recall(&mut settings, "netflix", on_the_left, &both);
    let expected = Rect {
        x: LEFT_AREA.x + 640,
        y: 320,
        ..BIG
    };
    assert_eq!(settings.floaty, Some(expected));
}

#[test]
fn a_record_with_size_and_place_off_leaves_floaty_unset() {
    let mut settings = remembering(false, false, true);
    settings
        .service_geometry
        .insert("netflix".into(), record(BIG));
    recall(&mut settings, "netflix", SMALL, &screen());
    assert_eq!(settings.floaty, None);
}

// Hanging over the right edge, as a moved overlay may.
const HANGING: Rect = Rect {
    x: 1700,
    y: 400,
    width: 480,
    height: 270,
};

#[test]
fn size_alone_of_the_same_size_leaves_a_hanging_over_overlay_where_it_is() {
    let mut settings = Settings {
        floaty: Some(HANGING),
        ..remembering(true, false, false)
    };
    settings
        .service_geometry
        .insert("youtube".into(), record(SMALL));
    recall(&mut settings, "youtube", HANGING, &screen());
    assert_eq!(settings.floaty, Some(HANGING));
}

#[test]
fn place_alone_of_the_same_size_brings_back_a_hanging_over_place_as_it_was() {
    let mut settings = Settings {
        floaty: Some(SMALL),
        ..remembering(false, true, false)
    };
    settings
        .service_geometry
        .insert("youtube".into(), record(HANGING));
    recall(&mut settings, "youtube", SMALL, &screen());
    assert_eq!(settings.floaty, Some(HANGING));
}
