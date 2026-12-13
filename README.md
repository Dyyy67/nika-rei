# Nika & Rei — a private little world

A shared, two-person website: letters & notes, music, memories and a live activity feed, behind a secret word.
React + TypeScript + Vite + Tailwind + shadcn-style components (Radix) + Lucide + Framer Motion, on Firebase **Spark (free) plan only**: Firestore, Anonymous Auth, Hosting. No billing account, no card, nothing to upgrade.

## How it stays free

* **No Cloud Functions, no Firebase Storage** (both need the paid Blaze plan for new projects).
* **Songs** are split into ~500 KB pieces and stored in Firestore (`music/{id}/chunks`). They load when you press play. Limit: **10 MB per song** (most MP3s are 3–6 MB).
* **Photos** are shrunk in the browser (max 1280 px JPEG) and stored in Firestore (`photos/{memoryId}`).
* Free Firestore quota: 1 GiB stored, 20k writes and 50k reads per day. For two people that is far more than enough (a 4 MB song ≈ 8 writes to add, ≈ 8 reads per first play per browser). If you ever hit a limit, Firebase just pauses writes until the next day; it never charges on Spark.

## How the secret word works

1. When someone enters the word, the browser signs in **anonymously** (no account, no email) and tries to create a document `unlocked/{their uid}` containing the word.
2. **Firestore security rules** accept that write only if the word equals the one in `private/secret`, a document that **no client can read or write** (only you, in the console).
3. Every other rule (`letters`, `music`, `memories`, …) requires that `unlocked` document to exist and be less than 12 hours old. No word, no data.
4. The sign-in is kept only for the current browser tab session.

**Honest limits of the free setup**
* The word is stored in a Firestore document (unreadable by the site, but visible to you in the console), not in a server environment secret. A "server secret" needs Cloud Functions, which needs Blaze.
* Firestore rules **cannot rate-limit** guesses, so someone who finds your site could try words quickly. A short word like `still` could be guessed by a determined person. The site is `noindex` and unlisted, but if you want real protection, make the word a longer phrase (e.g. `still waters run deep`); the page accepts any word.
* Anyone who knows the word has full access (that's the point). Drafts are hidden from the other person in the UI only.

## Setup (all free)

**Requirements:** Node 20+, a Google account, `npm i -g firebase-tools`.

1. https://console.firebase.google.com → **Add project** (decline Google Analytics). Stay on the **Spark** plan; never click Upgrade.
2. **Build → Firestore Database → Create database** (production mode, any region).
3. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable.**
4. **Project settings → Your apps → Web (`</>`)** → register, then copy the config.
5. `cp .env.example .env` and fill in the four `VITE_FIREBASE_*` values.
6. `cp .firebaserc.example .firebaserc` and put in your project id.
7. **Create the secret** in the console: Firestore → *Start collection* → collection id `private`, document id `secret`, one field `word` (string) = your word in **lowercase** (e.g. `still`). The site lowercases and trims what people type.
8. ```bash
   npm install
   firebase login
   firebase deploy --only firestore:rules
   ```
   (The site does nothing until the rules are deployed.)
9. **Run locally:** `npm run dev`
10. **Put it online (pick one).** Option A, GitHub Pages: see the section below. Option B, Firebase Hosting: `npm run build && firebase deploy --only hosting`
    Then in Authentication → Settings → Authorized domains, make sure your `*.web.app` domain is listed (it is by default).

To change the word later: edit the `word` field of `private/secret` in the console.
Optional rotating welcome lines: create `settings/shared` with an array field `welcomes` of strings.

## Using it

* On first unlock each browser asks "Who's here?" (stored locally; switch from the header).
* **Letters & Notes:** 7 papers, 5 fonts, 6 inks. Drafts autosave (debounced) and show only to their author; Publish shares them. Saves check a revision number inside a transaction; if the other person changed it first you pick *Use their version* or *Keep mine*.
* **Music:** MP3/M4A/WAV/OGG/AAC/FLAC up to 10 MB, with progress and cancel. A song only appears once fully uploaded; failed uploads clean up after themselves; deleting removes all its data.
* **Memories:** timeline by year, optional photo (any image up to 15 MB, resized automatically).

## Test checklist

- [ ] Wrong word → "Not quite. Try again."; right word → bloom → app; closing the tab locks it
- [ ] Create/edit/delete a letter and a note; draft autosaves after ~1.5 s
- [ ] Two browsers: anything added in one appears in the other without refresh (+ "new" dot, activity feed)
- [ ] Edit the same letter in both → second save shows the conflict dialog
- [ ] Upload a song under 10 MB, play/pause/seek, edit details, delete
- [ ] Add a memory with a photo; replace it; delete it
- [ ] ~375 px wide: bottom nav, no sideways scrolling

Please only upload audio you own or are authorized to share.

## Hosting on GitHub Pages (free)

1. Create a GitHub repo and push this folder to the `main` branch (`.env` is git-ignored, so it is not uploaded).
2. Repo → **Settings → Pages → Source: GitHub Actions**.
3. Repo → **Settings → Secrets and variables → Actions → New repository secret**, add four secrets with the same values as your `.env`: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
4. Push (or run the workflow from the **Actions** tab). Your site appears at `https://<your-username>.github.io/<repo-name>/`.
5. Firebase console → **Authentication → Settings → Authorized domains → Add domain** → `<your-username>.github.io`. Without this, the secret word screen will fail.

Notes: GitHub Pages is only free for **public** repos on a free GitHub account. That's fine here: the secret word is not in the code (it lives in your Firestore `private/secret` document), and Firebase web config values are designed to be public. Your rules (deployed with `firebase deploy --only firestore:rules`) are what protect the data.
