// What WebKitGTK leaves to the app: without these it refuses every permission without asking, forgets an allowed
// notification when the app closes, and shows a bare English error line when the site cannot be reached.
use gtk::prelude::*;
use std::{fs, path::PathBuf};
use tauri::{
  AppHandle, Manager, WebviewWindow,
  webview::{PermissionKind, PermissionResponse},
};
use webkit2gtk::{NetworkError, PolicyError, SecurityOrigin, WebContextExt, WebView, WebViewExt};

const OFFLINE_PAGE: &str = include_str!("../../native/www/index.html");

/// Exists once the user has allowed notifications. Location is not remembered: the site saves the place it found.
fn notifications_allowed_file(app: &AppHandle) -> tauri::Result<PathBuf> {
  Ok(app.path().app_local_data_dir()?.join("notifications-allowed"))
}

fn remember_notifications(app: &AppHandle) -> tauri::Result<()> {
  let file = notifications_allowed_file(app)?;
  if let Some(dir) = file.parent() {
    fs::create_dir_all(dir)?;
  }
  Ok(fs::write(file, "")?)
}

/// Asks before the site may use the location or show notifications.
pub fn ask(app: &AppHandle, kind: PermissionKind) -> PermissionResponse {
  // Bengali first, with English: the shell does not know the language chosen on the site.
  let (bn, en) = match kind {
    PermissionKind::Geolocation => (
      "আপনার এলাকার নামাজ, সেহরি ও ইফতারের সময় দেখাতে আপনার অবস্থান জানতে দেবেন?",
      "Allow your location, to show prayer, sehri and iftar times for your area?",
    ),
    PermissionKind::Notifications => (
      "রিমাইন্ডার দেখাতে নোটিফিকেশন চালু করবেন?",
      "Turn on notifications, to show your reminders?",
    ),
    _ => return PermissionResponse::Default,
  };
  let parent = gtk::Window::list_toplevels().into_iter().find_map(|w| w.downcast::<gtk::ApplicationWindow>().ok());
  let dialog = gtk::MessageDialog::new(
    parent.as_ref(),
    gtk::DialogFlags::MODAL,
    gtk::MessageType::Question,
    gtk::ButtonsType::None,
    bn,
  );
  dialog.set_title("Ramadan Planner");
  dialog.set_secondary_text(Some(en));
  dialog.add_button("এখন না / Not now", gtk::ResponseType::Cancel);
  dialog.add_button("অনুমতি দিন / Allow", gtk::ResponseType::Accept);
  let answer = dialog.run();
  // SAFETY: the dialog is ours, and nothing uses it after this.
  unsafe { dialog.destroy() };
  if answer != gtk::ResponseType::Accept {
    return PermissionResponse::Deny;
  }
  if matches!(kind, PermissionKind::Notifications)
    && let Err(e) = remember_notifications(app)
  {
    eprintln!("could not remember the notification permission: {e}");
  }
  PermissionResponse::Allow
}

pub fn prepare(window: &WebviewWindow) -> tauri::Result<()> {
  let site = window.url()?;
  let notify = notifications_allowed_file(window.app_handle())?.exists();
  window.with_webview(move |webview| {
    let webview = webview.inner();
    if notify && let Some(context) = webview.context() {
      let origin = SecurityOrigin::for_uri(site.as_str());
      // Asked for each new web process. The site gets a new one because it sends Cross-Origin-Opener-Policy; the
      // first process has already started by now, and WebKit has no way to tell it.
      context.connect_initialize_notification_permissions(move |context| {
        context.initialize_notification_permissions(&[&origin], &[]);
      });
    }
    show_offline_page(&webview);
  })
}

/// Shows native/www/index.html when the site cannot be reached (the service worker's saved pages still come first).
fn show_offline_page(webview: &WebView) {
  webview.connect_load_failed(|webview, _event, uri, error| {
    // A cancelled load, or one the shell handed elsewhere (a download, a mail link), is not a lost connection.
    let handled_elsewhere = error.kind::<PolicyError>().is_some()
      || matches!(error.kind::<NetworkError>(), Some(NetworkError::Cancelled))
      || matches!(error.kind::<gtk::gio::IOErrorEnum>(), Some(gtk::gio::IOErrorEnum::Cancelled));
    if !handled_elsewhere {
      webview.load_alternate_html(OFFLINE_PAGE, uri, None);
    }
    !handled_elsewhere
  });
}
