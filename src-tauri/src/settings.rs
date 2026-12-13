//! The settings file: human-readable JSON, versioned, never fatal when broken.
use serde::{Deserialize, Serialize};

use crate::awake::KeepAwake;
use crate::geometry::Rect;
use crate::hotkeys;
use crate::mode::Mode;
use crate::opacity;
use crate::per_service::{self, Geometries, Opacities};

pub const CURRENT_VERSION: u32 = 1;
const DEFAULT_SHORTS_PAUSE: f64 = 1.0;
const MAX_SHORTS_PAUSE: f64 = 10.0;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Hotkeys {
    pub toggle_visible: String,
    pub click_through: String,
    pub opacity_up: String,
    pub opacity_down: String,
    pub window_mode: String,
    pub play_pause: String,
    pub video_only: String,
    pub zoom: String,
    pub always_on_top: String,
    pub skip: String,
}

impl Default for Hotkeys {
    fn default() -> Self {
        Self {
            toggle_visible: "Ctrl+Alt+Shift+O".into(),
            click_through: "Ctrl+Alt+Shift+D".into(),
            opacity_up: "Ctrl+Alt+Shift+Up".into(),
            opacity_down: "Ctrl+Alt+Shift+Down".into(),
            window_mode: "Ctrl+Alt+Shift+F".into(),
            play_pause: "Ctrl+Alt+Shift+Space".into(),
            video_only: "Ctrl+Alt+Shift+V".into(),
            zoom: "Ctrl+Alt+Shift+Z".into(),
            always_on_top: "Ctrl+Alt+Shift+T".into(),
            skip: "Ctrl+Alt+Shift+S".into(),
        }
    }
}

/// A tile the user added for any web page.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomTile {
    pub id: String,
    pub name: String,
    pub url: String,
}

/// The service open at closing time, reopened on the next start.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OpenService {
    pub id: String,
    pub url: String,
    pub allowed_domains: Vec<String>,
    /// Hosts whose sign-in pop-up opens in floawty's sign-in window; older files have none.
    #[serde(default)]
    pub sign_in_hosts: Vec<String>,
}

/// The language of floawty's own UI; `System` follows Windows.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    En,
    De,
    #[default]
    #[serde(other)]
    System,
}

/// Light or dark for floawty's own pages and title bar; `System` follows Windows.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    Light,
    Dark,
    #[default]
    #[serde(other)]
    System,
}

/// How the floaty view finds its size while a Short plays.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PortraitSize {
    /// Each aspect keeps its own saved size.
    Separate,
    /// One size, turned: the sides swap.
    #[default]
    #[serde(other)]
    Rotated,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Shorts {
    pub auto: bool,
    pub pause_seconds: f64,
    pub hold_on_hover: bool,
    pub portrait_size: PortraitSize,
}

impl Default for Shorts {
    fn default() -> Self {
        Self {
            auto: false,
            pause_seconds: DEFAULT_SHORTS_PAUSE,
            hold_on_hover: true,
            portrait_size: PortraitSize::Rotated,
        }
    }
}

/// What the settings panel changes besides the hotkeys.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Preferences {
    pub language: Language,
    pub theme: Theme,
    pub animations: bool,
    pub shorts: Shorts,
    pub update_check: bool,
    pub fullscreen_in_window: bool,
    #[serde(default)]
    pub remember_size: bool,
    #[serde(default)]
    pub remember_place: bool,
    #[serde(default)]
    pub remember_opacity: bool,
    #[serde(default)]
    pub skip_intro: bool,
    #[serde(default)]
    pub skip_recap: bool,
    #[serde(default)]
    pub skip_credits: bool,
    #[serde(default)]
    pub skip_still_watching: bool,
    #[serde(default)]
    pub skip_ads: bool,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    pub version: u32,
    pub opacity: f64,
    pub mode: Mode,
    pub floaty: Option<Rect>,
    pub floaty_portrait: Option<Rect>,
    pub window: Option<Rect>,
    pub hotkeys: Hotkeys,
    pub notice_accepted: bool,
    pub custom_tiles: Vec<CustomTile>,
    pub last_service: Option<OpenService>,
    pub language: Language,
    pub theme: Theme,
    /// Off keeps floawty's own pages still; tiles only glow.
    pub animations: bool,
    pub shorts: Shorts,
    /// Off by default; floawty only talks to GitHub once the user turns it on.
    pub update_check: bool,
    /// One switch for all services; it only takes effect in the floaty view.
    pub video_only: bool,
    /// One switch for all services; it only takes effect in the floaty view.
    pub zoom: bool,
    /// Off starts WebView2 without its GPU; it takes effect at the next start.
    pub graphics_acceleration: bool,
    /// Off lets other windows cover the floaty view; click-through keeps it on top anyway.
    pub always_on_top: bool,
    /// On keeps a page's fullscreen inside the window, in both modes; off fills the screen.
    pub fullscreen_in_window: bool,
    pub keep_awake: KeepAwake,
    /// The app version the intro last greeted; stays a string, another type would reset the file.
    pub intro_seen_version: Option<String>,
    /// Flat switches, so a fourth one later is a new top-level key an older floawty keeps.
    pub remember_size: bool,
    pub remember_place: bool,
    pub remember_opacity: bool,
    /// Flat switches for pressing the service's own skip buttons; all off until the user opts in.
    pub skip_intro: bool,
    pub skip_recap: bool,
    pub skip_credits: bool,
    pub skip_still_watching: bool,
    pub skip_ads: bool,
    /// Never exported: places belong to this PC's monitors.
    pub service_geometry: Geometries,
    pub service_opacity: Opacities,
    /// Keys this version does not know, kept so saving never loses a newer floawty's settings.
    #[serde(flatten)]
    pub extra: serde_json::Map<String, serde_json::Value>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            version: CURRENT_VERSION,
            opacity: 1.0,
            mode: Mode::Floaty,
            floaty: None,
            floaty_portrait: None,
            window: None,
            hotkeys: Hotkeys::default(),
            notice_accepted: false,
            custom_tiles: Vec::new(),
            last_service: None,
            language: Language::System,
            theme: Theme::System,
            animations: true,
            shorts: Shorts::default(),
            update_check: false,
            video_only: false,
            zoom: false,
            graphics_acceleration: true,
            always_on_top: true,
            fullscreen_in_window: true,
            keep_awake: KeepAwake::Off,
            intro_seen_version: None,
            remember_size: false,
            remember_place: false,
            remember_opacity: false,
            skip_intro: false,
            skip_recap: false,
            skip_credits: false,
            skip_still_watching: false,
            skip_ads: false,
            service_geometry: Geometries::new(),
            service_opacity: Opacities::new(),
            extra: serde_json::Map::new(),
        }
    }
}

/// Reads settings text; anything unreadable falls back to defaults.
pub fn parse(text: &str) -> Settings {
    let mut settings: Settings = serde_json::from_str(text).unwrap_or_default();
    if settings.version > CURRENT_VERSION {
        // Saved as version 1, the file must not claim keys of a format this version does not know.
        settings.extra.clear();
    }
    migrate(&mut settings);
    settings
}

/// Brings read settings to the current format and ranges; the one place a file is migrated.
pub fn migrate(settings: &mut Settings) {
    // Version 1 is the first format; files without a version are read as version 1.
    settings.version = CURRENT_VERSION;
    settings.opacity = opacity::clamp(settings.opacity);
    settings.shorts.pause_seconds = clamp_shorts_pause(settings.shorts.pause_seconds);
    for value in settings.service_opacity.values_mut() {
        *value = opacity::clamp(*value);
    }
    settings.hotkeys.skip = hotkeys::free_skip(&settings.hotkeys);
    per_service::prune(settings);
}

/// Takes the panel's choices, kept within their ranges.
pub fn apply_preferences(settings: &mut Settings, preferences: Preferences) {
    settings.language = preferences.language;
    settings.theme = preferences.theme;
    settings.animations = preferences.animations;
    settings.shorts = Shorts {
        pause_seconds: clamp_shorts_pause(preferences.shorts.pause_seconds),
        ..preferences.shorts
    };
    settings.update_check = preferences.update_check;
    settings.fullscreen_in_window = preferences.fullscreen_in_window;
    settings.remember_size = preferences.remember_size;
    settings.remember_place = preferences.remember_place;
    settings.remember_opacity = preferences.remember_opacity;
    settings.skip_intro = preferences.skip_intro;
    settings.skip_recap = preferences.skip_recap;
    settings.skip_credits = preferences.skip_credits;
    settings.skip_still_watching = preferences.skip_still_watching;
    settings.skip_ads = preferences.skip_ads;
}

pub fn to_json(settings: &Settings) -> String {
    serde_json::to_string_pretty(settings).expect("settings always serialize")
}

fn clamp_shorts_pause(seconds: f64) -> f64 {
    if seconds.is_nan() {
        return DEFAULT_SHORTS_PAUSE;
    }
    seconds.clamp(0.0, MAX_SHORTS_PAUSE)
}

#[cfg(test)]
#[path = "settings_tests.rs"]
mod tests;
