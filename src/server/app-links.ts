// Digital Asset Links for the Android app (Trusted Web Activity): Chrome opens the site full screen, without the
// address bar, only when https://<host>/.well-known/assetlinks.json lists the app's signing key. The SHA-256
// fingerprints are public, not secret. The upload key's is built in, for builds installed outside Google Play. Play
// signs its copies with its own key (Play Console: Setup → App signing): set ANDROID_CERT_SHA256 in Vercel to that
// one, comma separated if there are more.

const PACKAGE_NAME = "space.tahmid.ramadanplanner";
/** The upload certificate, as recorded in docs/HANDOVER.md. */
const UPLOAD_CERT = "EB:00:61:D0:C5:36:7E:F1:3A:3B:B9:68:72:22:80:22:CC:78:98:52:4D:DE:08:D8:E5:4C:E9:68:6D:46:59:93";
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

/** The assetlinks.json body: the upload key, then every valid configured fingerprint. */
export function assetLinks(raw: string | undefined): unknown[] {
  const configured = (raw ?? "")
    .split(",")
    .map((f) => f.trim().toUpperCase())
    .filter((f) => FINGERPRINT.test(f));
  const fingerprints = [...new Set([UPLOAD_CERT, ...configured])];
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: PACKAGE_NAME, sha256_cert_fingerprints: fingerprints },
    },
  ];
}
