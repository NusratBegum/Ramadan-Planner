import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getUserProfileAction: vi.fn(), updateUserProfileAction: vi.fn() }));
vi.mock("@/actions/planner", () => m);

import { saveAccountPlace } from "./account-place";
import { districtById } from "./districts";
import { locationFromCoords, locationFromDistrict } from "./user-location";

const profile = (latitude: number, longitude: number) => ({ ok: true, data: { displayName: "Rafi", latitude, longitude } });
const sylhet = locationFromDistrict(districtById("sylhet")!);

beforeEach(() => {
  vi.resetAllMocks();
  m.updateUserProfileAction.mockResolvedValue({ ok: true });
});

describe("saveAccountPlace", () => {
  it("saves the district's own coordinates (the official times' key) and keeps the name", async () => {
    m.getUserProfileAction.mockResolvedValue(profile(51.51, -0.13));
    expect(await saveAccountPlace(sylhet, "bn")).toBe(true);
    expect(m.updateUserProfileAction).toHaveBeenCalledWith({
      displayName: "Rafi", timezone: "Asia/Dhaka", locationLabel: "সিলেট", latitude: sylhet.lat, longitude: sylhet.lng,
    });
  });

  it("names a position abroad after its zone's city", async () => {
    m.getUserProfileAction.mockResolvedValue(profile(23.81, 90.41));
    await saveAccountPlace(locationFromCoords(51.5074, -0.1278, "Europe/London"), "en");
    expect(m.updateUserProfileAction).toHaveBeenCalledWith(expect.objectContaining({ timezone: "Europe/London", locationLabel: "London", latitude: 51.51 }));
  });

  it("onlyIfUnset fills a new account and leaves a place the account has, Dhaka included", async () => {
    m.getUserProfileAction.mockResolvedValueOnce(profile(23.8103, 90.4125));
    expect(await saveAccountPlace(sylhet, "bn", { onlyIfUnset: true })).toBe(true);
    expect(m.updateUserProfileAction).toHaveBeenCalledTimes(1);
    m.getUserProfileAction.mockResolvedValueOnce(profile(23.81, 90.41));
    expect(await saveAccountPlace(sylhet, "bn", { onlyIfUnset: true })).toBe(true);
    expect(m.updateUserProfileAction).toHaveBeenCalledTimes(1);
  });

  it("reports a failure, and never writes over a profile it could not read", async () => {
    m.getUserProfileAction.mockResolvedValueOnce({ ok: false, error: "load_failed" });
    expect(await saveAccountPlace(sylhet, "bn")).toBe(false);
    expect(m.updateUserProfileAction).not.toHaveBeenCalled();
    m.getUserProfileAction.mockRejectedValueOnce(new Error("offline"));
    expect(await saveAccountPlace(sylhet, "bn")).toBe(false);
  });
});
