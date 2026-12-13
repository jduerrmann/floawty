//! Global hotkeys from the settings; a hotkey another app holds is logged, never fatal.
use std::str::FromStr;

use serde::Deserialize;
use tauri::{AppHandle, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

use crate::logbook;
use crate::overlay::{self, Overlay};
use crate::page;
use crate::service;
use crate::settings::Hotkeys;

/// What a hotkey does; the names are the keys of `hotkeys` in the settings file.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    ToggleVisible,
    ClickThrough,
    OpacityUp,
    OpacityDown,
    WindowMode,
    PlayPause,
    VideoOnly,
    Zoom,
    AlwaysOnTop,
    Skip,
}

const ACTIONS: [Action; 10] = [
    Action::ToggleVisible,
    Action::ClickThrough,
    Action::OpacityUp,
    Action::OpacityDown,
    Action::WindowMode,
    Action::PlayPause,
    Action::VideoOnly,
    Action::Zoom,
    Action::AlwaysOnTop,
    Action::Skip,
];

/// Why a new hotkey was not taken; the UI shows a text for each.
#[derive(Debug, PartialEq, Eq)]
pub enum ChangeError {
    Invalid,
    Taken,
}

impl ChangeError {
    pub fn code(&self) -> &'static str {
        match self {
            Self::Invalid => "hotkeyUnsupported",
            Self::Taken => "hotkeyTaken",
        }
    }
}

fn slot(hotkeys: &mut Hotkeys, action: Action) -> &mut String {
    match action {
        Action::ToggleVisible => &mut hotkeys.toggle_visible,
        Action::ClickThrough => &mut hotkeys.click_through,
        Action::OpacityUp => &mut hotkeys.opacity_up,
        Action::OpacityDown => &mut hotkeys.opacity_down,
        Action::WindowMode => &mut hotkeys.window_mode,
        Action::PlayPause => &mut hotkeys.play_pause,
        Action::VideoOnly => &mut hotkeys.video_only,
        Action::Zoom => &mut hotkeys.zoom,
        Action::AlwaysOnTop => &mut hotkeys.always_on_top,
        Action::Skip => &mut hotkeys.skip,
    }
}

fn run(app: &AppHandle, action: Action) -> tauri::Result<()> {
    match action {
        Action::ToggleVisible => overlay::toggle_visible(app),
        Action::ClickThrough => overlay::toggle_click_through(app),
        Action::OpacityUp => overlay::step_opacity(app, 1),
        Action::OpacityDown => overlay::step_opacity(app, -1),
        Action::WindowMode => overlay::toggle_mode(app),
        Action::PlayPause => service::play_pause(app),
        Action::VideoOnly => {
            overlay::toggle_video_only(app);
            Ok(())
        }
        Action::Zoom => {
            overlay::toggle_zoom(app);
            Ok(())
        }
        Action::AlwaysOnTop => overlay::toggle_always_on_top(app),
        Action::Skip => {
            page::sync_skip(app);
            Ok(())
        }
    }
}

fn bind(
    app: &AppHandle,
    action: Action,
    shortcut: Shortcut,
) -> Result<(), tauri_plugin_global_shortcut::Error> {
    app.global_shortcut()
        .on_shortcut(shortcut, move |app, _, event| {
            if event.state() == ShortcutState::Pressed {
                if let Err(error) = run(app, action) {
                    logbook::write(app, &format!("hotkey action failed: {error}"));
                }
            }
        })
}

/// Every hotkey parses, has Ctrl, Alt or Win (Shift alone would catch typing) and none repeats.
pub fn usable(hotkeys: &Hotkeys) -> bool {
    let mut hotkeys = hotkeys.clone();
    let mut seen = Vec::new();
    for action in ACTIONS {
        let Ok(shortcut) = Shortcut::from_str(slot(&mut hotkeys, action)) else {
            return false;
        };
        let guarded = shortcut
            .mods
            .intersects(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SUPER);
        if !guarded || seen.contains(&shortcut) {
            return false;
        }
        seen.push(shortcut);
    }
    true
}

/// Where `skip` may go when another action holds its shortcut; tried in this order.
const SKIP_CANDIDATES: [&str; 10] = [
    "Ctrl+Alt+Shift+S",
    "Ctrl+Alt+Shift+K",
    "Ctrl+Alt+Shift+N",
    "Ctrl+Alt+Shift+J",
    "Ctrl+Alt+Shift+U",
    "Ctrl+Alt+Shift+Y",
    "Ctrl+Alt+Shift+G",
    "Ctrl+Alt+Shift+B",
    "Ctrl+Alt+Shift+X",
    "Ctrl+Alt+Shift+L",
];

/// The `skip` hotkey; the first free candidate if another action holds its shortcut (parsed, not as text).
pub fn free_skip(hotkeys: &Hotkeys) -> String {
    let mut others = hotkeys.clone();
    let taken: Vec<Shortcut> = ACTIONS
        .into_iter()
        .filter(|action| *action != Action::Skip)
        .filter_map(|action| Shortcut::from_str(slot(&mut others, action)).ok())
        .collect();
    let collides = Shortcut::from_str(&hotkeys.skip).is_ok_and(|own| taken.contains(&own));
    if !collides {
        return hotkeys.skip.clone();
    }
    let free = SKIP_CANDIDATES
        .into_iter()
        .find(|text| Shortcut::from_str(text).is_ok_and(|candidate| !taken.contains(&candidate)));
    free.map_or_else(|| hotkeys.skip.clone(), String::from)
}

pub fn register(app: &AppHandle, hotkeys: &Hotkeys) {
    let mut hotkeys = hotkeys.clone();
    for action in ACTIONS {
        let text = slot(&mut hotkeys, action).clone();
        let result = Shortcut::from_str(&text)
            .map_err(|error| format!("is not valid: {error}"))
            .and_then(|shortcut| {
                bind(app, action, shortcut)
                    .map_err(|error| format!("not registered (taken by another app?): {error}"))
            });
        if let Err(problem) = result {
            logbook::write(app, &format!("hotkey {text:?} {problem}"));
        }
    }
}

/// Takes all hotkeys away while the settings record a new one, so its keys reach the page.
pub fn set_paused(app: &AppHandle, paused: bool) {
    let _ = app.global_shortcut().unregister_all();
    if !paused {
        register(app, &app.state::<Overlay>().settings().hotkeys);
    }
}

/// Replaces one hotkey at once; the old one stays if the new one cannot be registered.
pub fn change(app: &AppHandle, action: Action, text: String) -> Result<(), ChangeError> {
    let new = Shortcut::from_str(&text).map_err(|_| ChangeError::Invalid)?;
    let mut hotkeys = app.state::<Overlay>().settings().hotkeys;
    let old = Shortcut::from_str(slot(&mut hotkeys, action)).ok();
    if let Some(old) = old {
        let _ = app.global_shortcut().unregister(old);
    }
    if bind(app, action, new).is_err() {
        if let Some(old) = old {
            let _ = bind(app, action, old);
        }
        return Err(ChangeError::Taken);
    }
    app.state::<Overlay>()
        .update(app, |s| *slot(&mut s.hotkeys, action) = text);
    overlay::emit_state(app);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_action_name_from_the_ui_finds_its_own_setting() {
        let names = [
            ("toggleVisible", "Ctrl+Alt+Shift+O"),
            ("clickThrough", "Ctrl+Alt+Shift+D"),
            ("opacityUp", "Ctrl+Alt+Shift+Up"),
            ("opacityDown", "Ctrl+Alt+Shift+Down"),
            ("windowMode", "Ctrl+Alt+Shift+F"),
            ("playPause", "Ctrl+Alt+Shift+Space"),
            ("videoOnly", "Ctrl+Alt+Shift+V"),
            ("zoom", "Ctrl+Alt+Shift+Z"),
            ("alwaysOnTop", "Ctrl+Alt+Shift+T"),
            ("skip", "Ctrl+Alt+Shift+S"),
        ];
        let mut hotkeys = Hotkeys::default();
        for (name, default) in names {
            let action: Action = serde_json::from_str(&format!("\"{name}\"")).unwrap();
            assert_eq!(slot(&mut hotkeys, action), default, "{name}");
        }
    }

    #[test]
    fn hotkeys_are_usable_with_a_guarding_modifier_and_no_repeat() {
        assert!(usable(&Hotkeys::default()));
        let with_zoom = |zoom: &str| Hotkeys {
            zoom: zoom.into(),
            ..Hotkeys::default()
        };
        assert!(usable(&with_zoom("Super+Z")));
        for zoom in [
            "Z",
            "Shift+Z",
            "Ctrl+Alt+Nope",
            "Ctrl+Alt+Shift+O",
            "Shift+Ctrl+Alt+O",
        ] {
            assert!(!usable(&with_zoom(zoom)), "{zoom}");
        }
    }

    #[test]
    fn the_default_hotkeys_are_valid_shortcuts() {
        let mut hotkeys = Hotkeys::default();
        for action in ACTIONS {
            assert!(
                Shortcut::from_str(slot(&mut hotkeys, action)).is_ok(),
                "{action:?}"
            );
        }
    }

    fn migrated(toggle_visible: &str) -> Hotkeys {
        let mut settings = crate::settings::Settings {
            hotkeys: Hotkeys {
                toggle_visible: toggle_visible.into(),
                ..Hotkeys::default()
            },
            ..Default::default()
        };
        crate::settings::migrate(&mut settings);
        settings.hotkeys
    }

    fn skip_beside(taken: &[&str]) -> String {
        let mut hotkeys = Hotkeys::default();
        let slots = [
            Action::ToggleVisible,
            Action::ClickThrough,
            Action::OpacityUp,
            Action::OpacityDown,
            Action::WindowMode,
            Action::PlayPause,
            Action::VideoOnly,
            Action::Zoom,
        ];
        for (action, text) in slots.into_iter().zip(taken) {
            *slot(&mut hotkeys, action) = (*text).into();
        }
        free_skip(&hotkeys)
    }

    #[test]
    fn skip_stays_where_no_other_action_holds_it() {
        assert_eq!(free_skip(&Hotkeys::default()), "Ctrl+Alt+Shift+S");
        assert_eq!(skip_beside(&["Ctrl+Alt+Shift+K"]), "Ctrl+Alt+Shift+S");
    }

    #[test]
    fn skip_moves_to_the_first_free_candidate() {
        assert_eq!(skip_beside(&["Ctrl+Alt+Shift+S"]), "Ctrl+Alt+Shift+K");
        let two = ["Ctrl+Alt+Shift+S", "Ctrl+Alt+Shift+K"];
        assert_eq!(skip_beside(&two), "Ctrl+Alt+Shift+N");
        let eight = [
            "Ctrl+Alt+Shift+S",
            "Ctrl+Alt+Shift+K",
            "Ctrl+Alt+Shift+N",
            "Ctrl+Alt+Shift+J",
            "Ctrl+Alt+Shift+U",
            "Ctrl+Alt+Shift+Y",
            "Ctrl+Alt+Shift+G",
            "Ctrl+Alt+Shift+B",
        ];
        assert_eq!(skip_beside(&eight), "Ctrl+Alt+Shift+X");
    }

    #[test]
    fn a_shortcut_written_in_another_order_counts_as_taken() {
        assert_eq!(skip_beside(&["Shift+Ctrl+Alt+S"]), "Ctrl+Alt+Shift+K");
        assert_eq!(skip_beside(&["alt+shift+ctrl+s"]), "Ctrl+Alt+Shift+K");
    }

    #[test]
    fn a_custom_skip_hotkey_stays_unless_another_action_holds_it() {
        let custom = |skip: &str, toggle: &str| {
            free_skip(&Hotkeys {
                skip: skip.into(),
                toggle_visible: toggle.into(),
                ..Hotkeys::default()
            })
        };
        assert_eq!(custom("Ctrl+Alt+F5", "Ctrl+Alt+Shift+O"), "Ctrl+Alt+F5");
        assert_eq!(custom("Ctrl+Alt+F5", "Ctrl+Alt+F5"), "Ctrl+Alt+Shift+S");
        assert_eq!(custom("Alt+Ctrl+F5", "Ctrl+Alt+F5"), "Ctrl+Alt+Shift+S");
    }

    #[test]
    fn a_skip_hotkey_that_is_no_shortcut_is_left_for_usable_to_refuse() {
        let hotkeys = Hotkeys {
            skip: "Ctrl+Alt+Nope".into(),
            ..Hotkeys::default()
        };
        assert_eq!(free_skip(&hotkeys), "Ctrl+Alt+Nope");
    }

    #[test]
    fn hotkeys_stay_usable_after_migrate_even_when_another_action_holds_the_skip_default() {
        assert!(usable(&migrated("Ctrl+Alt+Shift+O")));
        let moved = migrated("Ctrl+Alt+Shift+S");
        assert!(usable(&moved));
        assert_eq!(moved.toggle_visible, "Ctrl+Alt+Shift+S");
        assert_eq!(moved.skip, "Ctrl+Alt+Shift+K");
        assert!(usable(&migrated("Shift+Ctrl+Alt+S")));
    }
}
