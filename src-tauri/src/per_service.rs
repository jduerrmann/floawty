//! Size, place and opacity per service in the floaty view; off by default ([[geometry-per-service]]).
use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::geometry::{self, Rect};
use crate::settings::Settings;

/// A service's floaty view, as `floaty` and `floatyPortrait` were while it was open.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Geometry {
    pub floaty: Rect,
    #[serde(default)]
    pub floaty_portrait: Option<Rect>,
}

pub type Geometries = BTreeMap<String, Geometry>;
pub type Opacities = BTreeMap<String, f64>;

/// Every monitor's work area, and the scale of the window's monitor.
pub struct Screen {
    pub scale: f64,
    pub work_areas: Vec<Rect>,
}

impl Screen {
    fn area_of(&self, rect: Rect) -> Option<Rect> {
        geometry::work_area_of(rect, &self.work_areas)
    }
}

/// Copies the open service's values into its records, as far as the switches ask.
pub fn capture(settings: &mut Settings) {
    let Some(id) = settings.last_service.as_ref().map(|s| s.id.clone()) else {
        return;
    };
    let geometry = settings.remember_size || settings.remember_place;
    if let (true, Some(floaty)) = (geometry, settings.floaty) {
        let record = Geometry {
            floaty,
            floaty_portrait: settings.floaty_portrait,
        };
        settings.service_geometry.insert(id.clone(), record);
    }
    if settings.remember_opacity {
        settings.service_opacity.insert(id, settings.opacity);
    }
}

/// Brings back `id`'s values; `current` is the landscape floaty view now.
pub fn recall(settings: &mut Settings, id: &str, current: Rect, screen: &Screen) {
    if let (true, Some(&opacity)) = (settings.remember_opacity, settings.service_opacity.get(id)) {
        settings.opacity = opacity;
    }
    let Some(&saved) = settings.service_geometry.get(id) else {
        return;
    };
    let (size, place) = (settings.remember_size, settings.remember_place);
    // Also a missing one: the previous service's upright size must not carry over.
    if size {
        settings.floaty_portrait = saved.floaty_portrait;
    }
    let floaty = saved.floaty;
    // A place on a monitor that is gone counts as no place.
    let saved_area = screen.area_of(floaty).filter(|_| place);
    let current_area = screen
        .area_of(current)
        .or(screen.work_areas.first().copied());
    // The same size needs no turn, whose clamp would pull a hanging-over overlay inside.
    let same_size = (floaty.width, floaty.height) == (current.width, current.height);
    let target = match (size, saved_area, current_area) {
        (true, Some(_), _) => floaty,
        (false, Some(_), _) if same_size => floaty,
        (true, None, _) if same_size => return,
        // Its size, grown from where the overlay is: a snapped edge stays, as when turning.
        (true, None, Some(area)) => {
            geometry::turn(current, (floaty.width, floaty.height), area, screen.scale)
        }
        // The current size at its place, by the same rule.
        (false, Some(area), _) => {
            geometry::turn(floaty, (current.width, current.height), area, screen.scale)
        }
        _ => return,
    };
    settings.floaty = Some(target);
}

/// The opacity the open service shows: its own while opacity is remembered.
pub fn open_opacity(settings: &Settings) -> f64 {
    let own = settings
        .last_service
        .as_ref()
        .and_then(|service| settings.service_opacity.get(&service.id));
    match (settings.remember_opacity, own) {
        (true, Some(&opacity)) => opacity,
        _ => settings.opacity,
    }
}

/// Forgets the values of own tiles that no longer exist; their ids are given out again.
pub fn prune(settings: &mut Settings) {
    let tiles: Vec<&str> = settings
        .custom_tiles
        .iter()
        .map(|t| t.id.as_str())
        .collect();
    let kept = |id: &String| !id.starts_with("custom-") || tiles.contains(&id.as_str());
    settings.service_geometry.retain(|id, _| kept(id));
    settings.service_opacity.retain(|id, _| kept(id));
}

#[cfg(test)]
#[path = "per_service_tests.rs"]
mod tests;
