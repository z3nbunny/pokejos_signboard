# Offline recovery and application updates

## Offline startup

The signage app caches its application files and images as they are
loaded. Firestore persistence retains previously received content.

A display must load successfully online before offline startup can
work. Images that have never loaded may be unavailable offline.

On the tested Fire TV Stick, Fully Kiosk Browser successfully restored
cached signage after an offline reload, force-stop, and device restart.

Required Fully setting:

- Web Browsing Settings → Wait for Network Connection: OFF

Keep the normal production Start URL and kiosk configuration in place.

## Application update schedule

Paired displays running in Fully Kiosk Browser check for application
updates while running.

Downloaded application updates activate automatically between
3:00 a.m. inclusive and 4:00 a.m. exclusive, America/Chicago.
Daylight saving time is handled automatically.

The display reloads after the new service worker takes control.
If the display misses the window, automatic activation waits for
a later eligible window while the app is running.

Ordinary desktop browsers and development sessions do not perform
this automatic overnight activation. The admin route is excluded.

These hours govern application code updates. Published menu changes,
Sold-Out changes, and Spotlight content continue to update through
their existing subscriptions while online.

Saving a menu draft does not publish it to production displays.

## Immediate update override

The dashboard Reload command checks for an application update and
can activate a downloaded update outside the overnight window.

After the new service worker takes control, the page reloads.
If no update is available, the command performs a normal reload.

If activation does not finish within the timeout, the existing page
remains displayed. Navigating to the admin route or unmounting the
display cancels a pending reload.

Reload does not clear pairing or browser storage.

## Verification

Run the update tests:

    node --test tests/appUpdatePolicy.test.js tests/appUpdates.test.js tests/appReload.test.js

Run lint:

    npm run lint

Verified in staging:

- A new build remains waiting while the previous build is displayed.
- Dashboard Reload activates the waiting build immediately.
- Pairing survives the update.
- The updated application reloads successfully offline.
- Previously cached images remain available.
- Heartbeats and weather recover after connectivity returns.

Automatic overnight activation has passed automated tests.
Observing that activation overnight on a Fire TV Stick remains
a field verification step.