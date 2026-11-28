# Sarvesh & Shivangi · Wedding website

Static site (HTML/CSS/JS) for GitHub Pages, plus a free Google Apps Script backend for the shared guest photo album on Google Drive.

All content lives in `js/config.js`: names, dates, events, dress codes, venue, hashtags, music and photos. You never need to edit the other files.

## 1. Add your photos
Replace these files and keep the same names (or change the paths in `js/config.js`):
- `assets/img/hero.jpg`: the big cosy photo at the top. A portrait (vertical) photo works best on phones, around 1400 px wide.
- `assets/img/slide-1.jpg` … `slide-5.jpg`: photos in the moving "Moments" strip. Add or remove entries in `slides` in config.js. Keep each under ~400 KB, around 1200 px wide.

The current images are crops of the invitation card, as placeholders.

## 2. Set up the photo album (Google Drive + Apps Script), about 10 minutes
1. In Google Drive, create a folder, for example "Sarvesh & Shivangi Wedding Album".
2. Right-click the folder > Share > General access: **Anyone with the link** > **Viewer**. This lets the site show thumbnails. Guests can't delete anything.
3. Open the folder and copy its ID from the address bar: `https://drive.google.com/drive/folders/THIS_PART_IS_THE_ID`.
4. Go to https://script.google.com > New project. Delete the sample code and paste all of `apps-script/Code.gs`.
5. Paste your folder ID into `FOLDER_ID` at the top. Optionally set `UPLOAD_CODE` (for example `SHIV2026`) so only people with the code can upload.
6. Choose `setupCheck` in the function dropdown and click **Run**. Allow the permissions it asks for (Advanced > Go to project > Allow). The log should say "Folder OK".
7. Click **Deploy > New deployment**, choose the gear icon > **Web app**, and set:
   - Execute as: **Me**
   - Who has access: **Anyone**

   Click Deploy and copy the **Web app URL** (it ends in `/exec`).
8. In `js/config.js`, set:
   - `albumScriptUrl: "https://script.google.com/macros/s/.../exec"`
   - `albumFolderUrl: "https://drive.google.com/drive/folders/YOUR_ID"`
   - `uploadCode: ""` (or the same code as step 5)

If you change Code.gs later: Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy. The URL stays the same.

Limits: 30 MB per file. Large photos are shrunk in the browser automatically; long videos over 30 MB need to be trimmed first. There's a guard of 300 uploads per hour. Everything uses the free storage of your Google account (15 GB shared with Gmail).

## 3. Publish on GitHub Pages
1. Create a new public repository on GitHub, for example `ShaadiNama`.
2. Upload everything in this folder (index.html, css, js, assets, apps-script, README.md) via **Add file > Upload files**, then commit.
3. Go to Settings > Pages > Source: **Deploy from a branch** > Branch: `main` / `(root)` > Save.
4. After 1 to 2 minutes the site is live at `https://YOUR-USERNAME.github.io/ShaadiNama/`.
5. For a nice WhatsApp preview, open `index.html` and change `og:image` to the full URL, for example `https://YOUR-USERNAME.github.io/ShaadiNama/assets/img/hero.jpg`.

## 4. Things to fill in later
- Matra Poojan and Bidaai times and venues: in `events`, set `time: "11:00"` and `venue: "home"` or `"palace"`.
- Home address for Haldi & Mehndi: in `venues.home`, fill `address`, and `mapQuery` if you want a Directions button.
- Hashtags: edit the `hashtags` list.
- Music: replace `assets/audio/wedding-music.mp3` with any song you have the rights to share. Browsers block autoplay, so music starts when a guest taps the floating music button.

## Test locally
Open a terminal in this folder and run `python -m http.server 8000`, then visit http://localhost:8000.

---

## 5. Live Updates app (PWA), Family Chat and Control Room

What's new:
- The site installs as an app ("ShaadiNama") on Android and iPhone.
- Guests enter their name and side once, tap "🔔 Updates chalu karo", and get Hinglish notifications with their own name, e.g. "Neha, Haldi shuru ho gayi hai!".
- A red "● LIVE ABHI" badge appears on the running event, and a live bar shows at the bottom of every page.
- Family Chat: an open chat everyone can read and post in. Guests can't use the name "Prabhuji".
- `control.html` is the Control Room, for Prabhuji only (PIN protected). From there you can:
  - mark each rasam Auto / Abhi nahi / LIVE / Done (LIVE can send the notification);
  - send custom notifications to everyone, only Ladkiwale, only Ladkewale, only Dost, or only your test phone;
  - put up a banner on the site;
  - post in the chat as Control Room, pin messages, delete messages.

New files: `manifest.webmanifest`, `sw.js`, `push/onesignal/OneSignalSDKWorker.js`, `assets/icons/*`, `css/live.css`, `js/live.js`, `js/chat.js`, `control.html`, `js/control.js`. `apps-script/Code.gs` is extended; album and wishes are unchanged.

### Step A: OneSignal (free), about 10 minutes
1. Sign up at https://onesignal.com and create an app. Choose **Web**, then **Custom Code** (not Typical Site).
2. Site URL: your GitHub Pages address, e.g. `https://YOUR-USERNAME.github.io` (the origin only).
3. Under service worker settings, if asked: path `ShaadiNama/push/onesignal/OneSignalSDKWorker.js`, scope `/ShaadiNama/push/onesignal/`. The code passes these itself, so you can leave the dashboard defaults.
4. Turn OFF any automatic prompt or slidedown. The site asks only when a guest taps the button, which iPhone requires.
5. Copy two values from Settings > Keys & IDs:
   - **App ID**: goes into `js/config.js` as `onesignalAppId: "..."`. This one is public and safe.
   - **App API Key** (REST key): goes ONLY into Apps Script (Step B). Never put it in any site file.

### Step B: Apps Script
1. Paste the new `apps-script/Code.gs` over the old code in your existing project.
2. Go to Project Settings (gear icon) > Script Properties and add:
   - `ADMIN_PIN`: your Control Room PIN (e.g. a 6-digit number only you know)
   - `ONESIGNAL_APP_ID`: same App ID as above
   - `ONESIGNAL_REST_KEY`: the App API Key
3. Run `setupCheck` once. It creates a "Chat" tab in your wishes sheet and confirms the properties are set. Allow the new permission ("connect to an external service"), which is needed for sending pushes.
4. Optional backup auto-notify: run `setupAutoNotify` once. Then the "Scheduled time par apne aap notification bhejo" switch in the Control Room works, checking every 5 minutes. Leave it off if you'd rather press LIVE yourself (recommended, since rasmein rarely start on time).
5. Deploy > Manage deployments > Edit (pencil) > Version: **New version** > Deploy. The URL stays the same.

### Step C: Publish and test
1. Upload all files to GitHub (including the new `push` folder and `sw.js` at the root).
2. Open `https://YOUR-USERNAME.github.io/ShaadiNama/control.html` and log in with your PIN.
3. On an Android phone, tap **📱 Is phone ko test device banao**, then **Test notification bhejo**. On iPhone, the Control Room opens in Safari, where Apple doesn't allow push. So test there as a guest: install the app, subscribe, then send a custom notification to "Sabko" before you share the link with anyone.
4. Android: open the site in Chrome, tap 🔔 Updates chalu karo, then Allow. "App install karo" appears too.
5. iPhone (iOS 16.4+): Safari > Share > Add to Home Screen > open the new app > 🔔 Updates chalu karo > Allow. The site shows guests these steps automatically.

### On the wedding day
- When Haldi actually starts: Control Room > Haldi > 🔴 LIVE. Everyone gets "{name}, Haldi shuru ho gayi hai!..." and the site shows LIVE. When it's over, tap ✓ Done.
- Edit message wording per rasam in `js/config.js` (`notifyTitle`, `notify`), or just before sending under "Notification message". `{name}` becomes each guest's name, and "Guest" if they didn't give one.
- If you add events later (Sangeet, Matra Poojan, Bidaai), give them `notifyTitle` and `notify` too, then open the Control Room once so the server learns the new schedule.

### Limits and notes
- Chat checks for new messages every ~9 s while open and every 30 s otherwise, and pauses when the app is in the background. It keeps the latest 120 messages. Guests can post 1 message per 3 s and 25 per 10 minutes.
- Wrong PIN 8 times locks the Control Room for 15 minutes.
- After changing site files, bump `VERSION` in `sw.js` (e.g. `ss-v2`) so installed apps pick up the update.
- I couldn't verify OneSignal's exact personalisation syntax against their docs. The code turns `{name}` into `{{ name | default: "Guest" }}`. Do a test notification first; if names don't appear, tell me what it shows.
