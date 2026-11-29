//! A service that takes over the window brings back its own values ([[geometry-per-service]]).
use tauri::{AppHandle, Window};

use super::{
    apply_opacity, current_area, effective_opacity, emit_state, main_window, overlay, set_rect,
    visible_rect, work_areas,
};
use crate::geometry::Rect;
use crate::logbook;
use crate::mode::Mode;
use crate::per_service::{self, Screen};
use crate::service;
use crate::settings::{OpenService, Settings};

/// `service` becomes the last service and gets back what the switches ask for.
pub fn take_service(app: &AppHandle, service: OpenService) {
    let handle = app.clone();
    // On the main thread, behind a queued turn back to landscape and never inside a settle.
    let _ = app.run_on_main_thread(move || take(&handle, service));
}

fn take(app: &AppHandle, service: OpenService) {
    let id = service.id.clone();
    // Closed or replaced before the main thread got here.
    if service::shown_id(app).as_deref() != Some(id.as_str()) {
        return;
    }
    let window = main_window(app);
    // Without the screen the service still becomes the last one, only nothing comes back.
    let view = screen(&window).ok().flatten().zip(
        overlay(app)
            .settings()
            .floaty
            .or(visible_rect(&window).ok()),
    );
    let before = overlay(app).settings();
    // In the same update: saving captures the open service's values, which must be its own.
    overlay(app).update(app, |s| {
        s.last_service = Some(service);
        if let Some((screen, current)) = &view {
            per_service::recall(s, &id, *current, screen);
        }
    });
    // A close in between must not leave the tiles with a last service.
    if service::shown_id(app).as_deref() != Some(id.as_str()) {
        overlay(app).update(app, |s| {
            s.last_service = None;
            (s.floaty, s.floaty_portrait) = (before.floaty, before.floaty_portrait);
            s.opacity = before.opacity;
        });
    } else if let Err(error) = show(app, &window, &before) {
        logbook::write(
            app,
            &format!("could not bring back a service's view: {error}"),
        );
    }
    emit_state(app);
}

/// Moves and fades the floaty view only where the record changed it.
fn show(app: &AppHandle, window: &Window, before: &Settings) -> tauri::Result<()> {
    let settings = overlay(app).settings();
    // A page on the whole screen keeps it; window mode never moves for a service.
    if settings.mode == Mode::Window || window.is_fullscreen()? {
        return Ok(());
    }
    if let (true, Some(target)) = (settings.floaty != before.floaty, settings.floaty) {
        place(app, window, target)?;
    }
    if settings.opacity != before.opacity {
        apply_opacity(window, effective_opacity(&settings))?;
    }
    Ok(())
}

// Placed as recalled, never pulled inside: a moved overlay may hang over the edge.
fn place(app: &AppHandle, window: &Window, target: Rect) -> tauri::Result<()> {
    if target == visible_rect(window)? {
        return Ok(());
    }
    set_rect(window, target)?;
    // The next settle must not read the new size as the user's drag.
    let state = overlay(app);
    *state.settled.lock().unwrap() = Some((target.width, target.height));
    // A turn of the previous service must not bring its landscape view back here.
    *state.before_turn.lock().unwrap() = None;
    *state.turned_to.lock().unwrap() = None;
    Ok(())
}

fn screen(window: &Window) -> tauri::Result<Option<Screen>> {
    let work_areas = work_areas(window)?;
    Ok(current_area(window)?.map(|(_, scale)| Screen { scale, work_areas }))
}
