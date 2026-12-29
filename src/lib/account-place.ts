import { districtById, districtName } from "@/lib/districts";
import { zoneCity, type StoredLocation } from "@/lib/user-location";

/** The place a new account starts with (Dhaka, prisma/schema.prisma). A saved one has 2 decimals, so it never equals this. */
const UNSET = { latitude: 23.8103, longitude: 90.4125 };

/**
 * Copies the place set on this device to the account: push and email reminders and the calendar feed use the
 * account's place. `onlyIfUnset` leaves a place the account already has. False when it could not be saved.
 */
export async function saveAccountPlace(loc: StoredLocation, locale: string, { onlyIfUnset = false } = {}): Promise<boolean> {
  try {
    // Loaded here: guests, most visitors, never need the planner's actions for this.
    const { getUserProfileAction, updateUserProfileAction } = await import("@/actions/planner");
    const profile = await getUserProfileAction();
    if (!profile.ok) return false;
    const { displayName, latitude, longitude } = profile.data;
    if (onlyIfUnset && !(latitude === UNSET.latitude && longitude === UNSET.longitude)) return true;
    const district = districtById(loc.districtId);
    const saved = await updateUserProfileAction({
      displayName,
      timezone: loc.tz,
      locationLabel: district ? districtName(district, locale) : (loc.label ?? zoneCity(loc.tz)),
      latitude: loc.lat,
      longitude: loc.lng,
    });
    return saved.ok;
  } catch {
    return false;
  }
}
