// Reminders the phone itself keeps: the iPhone app (Capacitor) hands the coming days' list to iOS, which shows them
// with the app closed or offline. The website and app builds without the plugin never get past hasNativeReminders().
import type { PermissionState } from "@capacitor/core";

export interface NativeReminder {
  title: string;
  body: string;
  at: Date;
}

type Permission = NotificationPermission | "unsupported";

/** Dispatched when the notification permission was read or asked for, so open screens re-read it. */
export const PERMISSION_EVENT = "rp-notification-permission";

// The module, never the plugin itself, comes out of a promise: the plugin answers to any method name, so `await` would
// take it for a promise (`then`) and hang.
const load = () => import("@capacitor/local-notifications");

/** True inside an app that can schedule reminders on the device. The native side lists its plugins before any script runs. */
export function hasNativeReminders(): boolean {
  const cap = (globalThis as { Capacitor?: { PluginHeaders?: { name: string }[] } }).Capacitor;
  return Boolean(cap?.PluginHeaders?.some((h) => h.name === "LocalNotifications"));
}

let permission: Permission = "unsupported";

function setPermission(display: PermissionState): Permission {
  permission = display === "granted" || display === "denied" ? display : "default";
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PERMISSION_EVENT));
  return permission;
}

/** The last known permission; "unsupported" until refreshNativePermission() has answered. */
export const nativePermission = (): Permission => permission;

/** Read it again: the person can change it in the phone's settings at any time. */
export async function refreshNativePermission(): Promise<Permission> {
  return setPermission((await (await load()).LocalNotifications.checkPermissions()).display);
}

/** Ask. iOS shows its question once; after a "no" it answers "denied" without asking. */
export async function requestNativePermission(): Promise<Permission> {
  return setPermission((await (await load()).LocalNotifications.requestPermissions()).display);
}

/** Make `list` the only scheduled reminders. Ids are 1..n, so a new entry replaces the old one with no gap between. */
export async function replaceNativeReminders(list: NativeReminder[]): Promise<void> {
  const { LocalNotifications: reminders } = await load();
  if (list.length > 0) {
    await reminders.schedule({
      notifications: list.map(({ title, body, at }, i) => ({ id: i + 1, title, body, schedule: { at } })),
    });
  }
  const { notifications } = await reminders.getPending();
  const old = notifications.filter((n) => n.id > list.length).map(({ id }) => ({ id }));
  if (old.length > 0) await reminders.cancel({ notifications: old });
}
