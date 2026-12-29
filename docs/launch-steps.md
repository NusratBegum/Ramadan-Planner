# Launch steps for the founder

What is left for the February 2027 launch that needs the founder's own accounts, in order of deadline. Written on
29 December 2026, after #137, #146, #148, #150, #151 and #152 were merged. Skip what is already done and tick each step
here or in the pull request.

Goal: web, Android, iPhone, Windows, macOS and Linux between 1 and 7 February 2027. Ramadan starts around 9 February.

| | Step | By | If it is late |
| --- | --- | --- | --- |
| ☐ | [1. Open the Play Console account](#1-open-the-play-console-account) | 30 Dec | Android moves back day for day |
| ☐ | [2. Run migration 017](#2-run-migration-017-and-check-one-notification) | 31 Dec | Testers get no push reminders |
| ☐ | [3. Check sign-up in Clerk](#3-check-sign-up-in-clerk) | 31 Dec | New people may not be able to sign up |
| ☐ | [4. Build Android and start the closed test](#4-build-android-and-start-the-closed-test) | Upload 31 Dec, 12 testers in by 5 Jan | After 10 Jan, Android probably misses the launch week |
| ☐ | [5. Add Google's signing key](#5-add-googles-signing-key) | Same day as the first upload | The app shows Chrome's address bar |
| ☐ | [6. Apple account, then the iPhone app](#6-apple-account-then-the-iphone-app) | Account 2 Jan, submit 15 Jan | iPhone comes after the launch |
| ☐ | [7. Microsoft account, then Windows](#7-microsoft-account-then-windows) | Account 8 Jan, submit 18 Jan | Windows users install from the browser |
| ☐ | [8. Ask Google for production access](#8-ask-google-for-production-access) | 19 Jan | Android misses 1 February |

From 1 February: fixes only.

**Why Android comes first.** Google wants 12 testers for 14 days in a row, then takes up to about 7 days to grant
production access, and an app review can take 7 days or longer. Testers in on 5 January means ready between 26 January
and 2 February.

## 1. Open the Play Console account

1. Sign up at <https://play.google.com/console/signup>. Turn on 2-Step Verification for that Google account first.
2. Choose the account type. A new **personal** account must run the 12 tester test in step 4.
3. Pay the one-time $25 fee and finish the identity check. Have your ID ready, with the same name as on the account.
   Personal accounts are also asked to confirm that they have a real Android phone.
4. **Create app**: Ramadan Planner, App, Free.

**Done when** the Dashboard of the new app opens and shows no waiting identity check.

Google's guide: [Get started with Play Console](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en).

## 2. Run migration 017 and check one notification

Changes the live database. It only repoints two links between tables, and both tables were empty on 29 December.

1. Supabase → the project → **SQL Editor** → new query. Look first:

   ```sql
   select to_regclass('public.ramadan_dates') as migration_016,
          (select count(*) from public.push_delivery_logs) as push_logs,
          (select count(*) from public.admin_users) as admins;
   ```

   `migration_016` empty means that `016_*` has not been run: run that file first. If `push_logs` or `admins` is not 0,
   stop and look at those rows before you go on.
2. Paste all of `supabase/migrations/017_user_foreign_keys.sql` and run it. It is safe to run twice.
3. Check:

   ```sql
   select conrelid::regclass as table_name, confrelid::regclass as points_at
   from pg_constraint
   where conname in ('push_delivery_logs_user_id_fkey', 'admin_users_user_id_fkey');
   ```

   Both rows must say `user_profiles` (with or without `public.`).
4. Test one real notification. Sign in on the live site in Chrome, open Reminders, turn on push notifications, and set a
   reminder that falls 10 to 15 minutes from now. Times follow the place saved in the account, not the device. Close the
   tab, but leave Chrome running, and wait 15 minutes.
5. Look at the log:

   ```sql
   select trigger_type, scheduled_for, sent_at from public.push_delivery_logs order by sent_at desc limit 5;
   select status_code, content, created from net._http_response order by created desc limit 5;
   ```

**Done when** the notification appeared and the first query shows its row. Then change "NOT applied yet" in the file's
header, and the "Needs migration 017" part of [reminders.md](reminders.md), to say it is live.

**To undo:** the same statements with `auth.users(id)`; the file's header says so.

## 3. Check sign-up in Clerk

#150 lets Clerk's browser check load on the site. This confirms that it works live.

1. Clerk Dashboard → switch to **Production** → Protect → [Protections](https://dashboard.clerk.com/~/protect/protections).
   Note whether **Require Device Intelligence checks** is on.
2. In a private window, without an ad blocker, create an account on <https://ramadan.tahmid.space/sign-up> with an email
   address that has never been used there.
3. Sign out, sign in again, then delete that account in Settings.
4. If sign-up says "We couldn't verify your browser", turn that protection off until the cause is fixed. Blocked attempts
   are in Clerk's Application Logs as `protect.sign_up.blocked`.

**Done when** sign-up, sign-in and deletion all worked. Record it in the Clerk row of [HANDOVER.md](HANDOVER.md).

Clerk's guide: [Require Device Intelligence checks](https://clerk.com/docs/guides/protect/protections/require-device-intelligence).

## 4. Build Android and start the closed test

Use a new build. Files built before #148 can crash on opening.

1. GitHub → Actions → **Android release** → **Run workflow** on `main`. Do not push a `v*` tag for this.
2. When it is green, download the `ramadan-planner-aab` artifact and unzip it. GitHub keeps it for 30 days.
3. In Play Console, finish the setup tasks on the app's Dashboard. Every text and answer is in
   [store-listing.md](store-listing.md). Make the pictures with `node scripts/store-screenshots.mjs`: they land in
   `store/play/` and, for step 6, `store/ios/`. That folder is not in git.
4. **Test and release → Testing → Closed testing** → open the track:
   - Countries: every country where a tester lives.
   - Testers: an email list, with the Google account address of each tester. Nusrat is collecting the testers. Keep the
     addresses out of this repository. Aim for 15 or more, so that one person leaving does not matter.
   - Create a release, let Google manage the signing key, upload the `.aab`, and send it for review.
5. When the release is published, copy the opt-in link from the Testers tab and send it to Nusrat. Each tester must open
   it, press the button to join, install the app from Google Play, and **stay in for 14 days in a row**.

**Done when** Play Console shows at least 12 testers opted in. Write that date down: step 8 is 14 days later.

If mandatory sign-up goes live, the "no account needed" lines in `store-listing.md` stop being true. Change them in the
store, and give Google and Apple a test account in the App access and review fields, never in this repository.

Google's guides: [testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en),
[set up a closed test](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en).

## 5. Add Google's signing key

Google signs the app again with its own key. The site has to list that key, or the app shows Chrome's address bar.

1. In Play Console, open **Protected with Play → Play Store protection → Manage Play app signing**. Google has moved this
   page; if it is not there, search Play Console for "app signing".
2. Under **App signing key**, copy the **SHA-256** fingerprint. If Google lists more than one app signing key, copy all.
3. Vercel → the project → Settings → Environment Variables → `ANDROID_CERT_SHA256`, Production. Separate several values
   with commas. The upload key is already in the code, so it is not needed here.
4. Redeploy production, then open <https://ramadan.tahmid.space/.well-known/assetlinks.json>.

**Done when** the new fingerprint is on that page, and the app **installed from Google Play** opens without an address
bar. If the bar stays, close the app fully and open it again, or reinstall it.

Back up the upload key and its password now, in two places (see Secrets in [HANDOVER.md](HANDOVER.md)).

Google's guide: [Use Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en).

## 6. Apple account, then the iPhone app

Open the account now, because the check can take time.

1. Enrol as an individual at <https://developer.apple.com/programs/enroll/>, with two-factor authentication on and your
   legal name. It costs $99 a year, and an individual's legal name is shown as the seller. If no confirmation has come 24
   hours after paying, contact Apple.
2. In [App Store Connect](https://appstoreconnect.apple.com), create the app with bundle ID `space.tahmid.ramadanplanner`.
3. On a Mac with **Xcode 26 or later**, on the newest `main`:

   ```bash
   npm ci
   npx cap sync ios && npx cap open ios
   ```

4. Choose your team under Signing & Capabilities. Then choose Any iOS Device → Product → **Archive** → Distribute App →
   App Store Connect. Raise the build number for every new upload.
5. Test it with TestFlight on a real iPhone: open, sign in, prayer times, offline, swipe back.
6. Fill in the listing and App Privacy from [store-listing.md](store-listing.md), with the pictures in `store/ios/`, and
   submit by 15 January.

**Before submitting,** take reminders out of the iPhone text: this app cannot receive them yet
([apps.md](apps.md#known-limits)).

**Done when** the status is Waiting for Review. Apple may refuse it as a wrapped website (guideline 4.2), or because it
asks for an account that a feature does not need (5.1.1(v)). Do not hold the launch for it: iPhone users can add the site
to their Home Screen.

Apple's guides: [enrolment](https://developer.apple.com/help/account/membership/program-enrollment/),
[uploading and TestFlight](https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases),
[review guidelines](https://developer.apple.com/app-store/review/guidelines/).

## 7. Microsoft account, then Windows

The Microsoft Store takes the website as an app, so there is no Windows build and no certificate to buy.

1. Start at <https://storedeveloper.microsoft.com> → **Get started for free** → **Individual developer**. It is free only
   from this page. It asks for an ID and a selfie.
2. Partner Center → Apps and games → **New product** → **MSIX or PWA app** → reserve "Ramadan Planner".
3. From Product management → **Product identity**, copy the Package ID, Publisher ID and Publisher display name.
4. At <https://www.pwabuilder.com>, enter `https://ramadan.tahmid.space` → Package for stores → Windows. Paste the three
   values and download the package.
5. In Partner Center, start a submission, upload the `.msixbundle` and `.classic.appxbundle` files, use the text in
   `store-listing.md`, and submit.

**Done when** the submission is in certification. Microsoft says the review usually takes 24 to 48 hours.

**macOS and Linux:** Actions → **Desktop release** → Run workflow makes both. They are unsigned, so macOS warns people
before opening the app. Signing the Mac app needs the Apple account from step 6.

Microsoft's guides: [open an account](https://learn.microsoft.com/en-us/windows/apps/publish/partner-center/open-a-developer-account),
[publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store).

## 8. Ask Google for production access

1. After 14 full days with 12 or more testers, open the app's Dashboard → **Apply for production**.
2. Google asks how you found testers, what they said and what you changed. Nusrat can prepare the testers' feedback.
3. When access is granted, usually within 7 days, go to **Test and release → Production**, create a release with the
   newest tested build, and send it for review.

**Done when** the app can be found on Google Play from a phone that was not a tester.
