# 🎮 Anderdingus Games

A browser-based game library and gaming community. Browse and launch games, build collections, track playtime and achievements, and connect with other players.

**Repository:** https://github.com/Synapsicle/androdingus

## ✨ Features

### 🎮 Game Library
- Browse a large catalog of browser games loaded from the [NEBULACDN catalog](https://github.com/GoatTech-42/NEBULACDN).
- Search games, filter by category, sort results, and load more games as you browse.
- Launch games in the built-in player or a separate browser tab.
- Continue playing from the recently played row; guests keep recents locally and signed-in users sync them to their Firestore profile.
- Use player controls for fullscreen, compatible in-game audio mute, opening the original game in a new tab, and reporting a broken game.
- Favorite and rate games.
- View game details and discover similar games ranked by category and shared tags when provided.
- Add custom public game catalogs through the repository manager.

### 👤 Accounts and Progression
- Register and sign in with email/password or Google.
- Customize your profile with an emoji avatar, bio, theme, title, and cosmetics.
- Earn XP, level up, unlock achievements, and complete daily and weekly missions.
- Track games played, unique games, streaks, and playtime.
- View leaderboards and community activity.

### 🌐 Social Features
- Add friends and view their activity.
- Share posts, game recommendations, and reviews in the community activity feed; like and comment on posts.
- Send direct messages.
- Create and join public or private groups.
- Create, organize, and share game collections.
- Open a public collection with a `?collection=ID` link; private collections remain owner-only and public views are read-only.
- Challenge friends to play games or reach a score.
- Participate in seasonal events.
- Receive notifications.
- Ask Anderdingus AI for catalog recommendations, achievement and progression help, public community discovery, player-stat summaries, and programming assistance through OpenRouter free models.
- Report games, messages, profiles, and other content.

### ⚙️ Preferences and Accessibility
- Reduce motion, use a compact game grid, choose a default game sort, clear browser-local app data, and download a JSON export from Settings.
- Use `/` to focus game search, `R` to choose a random game, `?` for shortcut help, and `Esc` to close dialogs or return from the game player.
- Loading skeletons and friendly empty/error states are provided for the game grid, community feed, friends, and notifications; notifications are grouped by type and can be marked read together.
- Dialogs support keyboard focus trapping, visible focus indicators, and accessible names.

### 📱 Installable Web App
Anderdingus Games includes a web app manifest and service worker. Supported browsers can install it like an app.

The service worker caches the app shell and provides a basic offline fallback. Game catalogs and most online features still require an internet connection.

## 🚀 Getting Started

You can use the hosted deployment or run the project locally.

### Running Locally

1. Clone the repository:

   ```bash
   git clone https://github.com/Synapsicle/androdingus.git
   ```

2. Enter the project directory:

   ```bash
   cd androdingus
   ```

3. Start a local web server in the project directory.
4. Open the local server URL in a modern browser.

**Important:** Do not open `index.html` directly using a `file://` URL. The app uses JavaScript modules and Firebase, so it should be served over HTTP or HTTPS.

The current project is a static web app and does not require a build step or package installation.

## 📚 Game Catalog

The default game catalog is loaded from:

```text
https://cdn.jsdelivr.net/gh/GoatTech-42/NEBULACDN@main/games.json
```

The catalog must return a JSON object containing a `games` array.

### Example Catalog Format

```json
{
  "games": [
    {
      "name": "Sample Game",
      "file": "sample/index.html",
      "category": "Other"
    }
  ]
}
```

Game file paths are resolved relative to the folder containing `games.json`. Additional metadata may be supplied for game details and thumbnails.

### Custom Game Repositories

You can add catalogs through the in-app repository manager by entering a repository folder URL or the direct `games.json` URL.

Custom catalogs must:
- Be publicly accessible.
- Allow browser cross-origin requests (CORS).
- Return valid JSON containing a `games` array.
- Reference game files that are accessible from the catalog location.

Custom repository selections are saved in the current browser.

## 🔥 Firebase Setup

The app uses Firebase for authentication, Cloud Firestore, and Analytics when supported.

The current Firebase project is:

```text
bobby-bcbfe
```

To configure your own deployment:

1. Create a Firebase project and register a web app.
2. Update the Firebase web configuration in `index.html`.
3. Enable the authentication providers you want to support. The app includes Email/Password and Google sign-in.
4. Create a Cloud Firestore database.
5. Add your local and deployed domains to Firebase Authentication's authorized domains.
6. Review and deploy the Firestore rules in `firestore.rules`.

The repository's `firebase.json` configures the Firestore rules and composite indexes. Community posts live in `communityPosts/{postId}`; likes are stored at `communityPosts/{postId}/likes/{uid}` and comments at `communityPosts/{postId}/comments/{commentId}`. Friend and group activity continues to use the existing `users/{uid}/activity` and `groups/{groupId}/posts` paths.

These improvements add no Firestore collections or composite indexes. Broken-game reports use the existing `reports/{reportId}` collection with `type: "game_issue"` and the existing validated game/report fields. Firestore rules now cap a single profile update to +1 `gamesPlayed`, +1 `messagesSent`, +30 `bonusXp`, and at most three newly added achievement IDs; achievement unlocks are batched to match. Playtime remains an estimate stored locally in the browser, not a Firestore field. These are per-write sanity limits for client-reported progression, not cheat-proof records.

Settings are stored locally under `anderdingus-settings-v1`. The JSON export includes browser-local Anderdingus keys plus the signed-in user’s profile and selected account collections; to limit free-tier reads, it includes at most 100 documents per collection, 25 AI conversations, and 100 messages per exported conversation. No settings or export records are written to Firestore.

With the Firebase CLI installed and authenticated, deploy the rules using:

```bash
firebase deploy --only firestore:rules,firestore:indexes --project bobby-bcbfe
```

If you use a different Firebase project, replace `bobby-bcbfe` with your project ID.

The app is designed as a static website and can be hosted on a static web host that serves files over HTTPS.

## ✨ Anderdingus AI (Firebase Spark compatible)

The AI assistant uses OpenRouter's explicitly free model IDs (`:free`) only. Firebase Authentication and Firestore remain on Firebase's Spark/free tier. Since Spark does not provide a secure server runtime for an OpenRouter secret, the API proxy and per-user atomic rate limiter run separately in a Cloudflare Worker and SQLite-backed Durable Object on Cloudflare's Free plan; Firebase Cloud Functions (which would require Blaze billing) are not used. If a separate free worker is not acceptable, a private OpenRouter key cannot safely be used with Firebase Spark alone.

### OpenRouter key and free models

1. Create an OpenRouter account and an API key in [OpenRouter Keys](https://openrouter.ai/settings/keys). Keep the key private. Do not add a payment method, buy credits, enable auto top-ups, or configure a paid model. The assistant never sends model IDs that do not end in `:free`, never uses `openrouter/free`, and never falls back to a paid model.
2. The worker fetches OpenRouter's live text-model list and presents only currently listed chat models whose IDs end in `:free`. A missing, deprecated, or unavailable free model produces an error; no alternative paid model is tried.

### Deploy the worker on its free plan

From the project directory, use an account on Cloudflare's Free plan (do not upgrade to Workers Paid):

```text
cd worker
npm install
npm test
npx wrangler login
npx wrangler secret put OPENROUTER_API_KEY
npm run deploy
```

Paste the OpenRouter key only when the secret command prompts. It is stored as a server-side Worker secret; it is not included in the repository, browser JavaScript, or Firestore. The deployment prints a URL similar to `https://anderdingus-ai.<your-account-subdomain>.workers.dev`.

Set `AI_API_BASE_URL` near the Firebase configuration in `index.html` to that exact HTTPS URL (without a trailing slash), then publish the updated static site. Review `worker/wrangler.jsonc` and add the exact origin of the deployed app to `AI_ALLOWED_ORIGINS` before deploying the Worker. Local development origins on ports 5000 and 8000 are included by default. Free-plan limits can make the worker reject requests after its included quota; no paid plan or provider fallback is enabled by this project.

### Firebase configuration and stored data

- Set `FIREBASE_PROJECT_ID` in `worker/wrangler.jsonc` to the same project ID used in `index.html` (`bobby-bcbfe` for this checkout). The worker validates Firebase ID-token signatures and project claims on every non-preflight request. Firestore reads use that user's ID token and existing security rules; no Firebase service-account key is needed.
- If no administrator document exists yet, create `admins/{your-auth-uid}` in the Firebase console for the account allowed to manage AI settings. The existing rules prevent users from granting themselves administrator access.
- Deploy the updated Firestore rules (no Blaze upgrade is needed):

```text
firebase deploy --only firestore:rules --project bobby-bcbfe
```

- Conversations are stored at `users/{uid}/aiConversations/{conversationId}` with `title`, `createdAt`, and `updatedAt`. Messages are in its `messages/{messageId}` subcollection: user messages contain `role`, `content`, and `createdAt`; assistant messages also store the explicit `:free` model ID.
- The signed-in app owner can read, create, rename, and delete their conversations and messages only. The `aiSettings/default` document stores `defaultModel`, `userModelSelectionEnabled`, `approvedModels`, and `updatedByUid`; signed-in users can read it, but only existing admins can write it. Request counts and cooldown timestamps live in the worker's per-user Durable Object storage, not Firestore.
- Configure daily request, cooldown, message/context limits, timeout, Firebase project, and allowed origins in `worker/wrangler.jsonc`. `OPENROUTER_API_KEY` is the only secret and must be managed with `wrangler secret`, never as a `vars` entry.

The Worker and Durable Object are an additional service on Cloudflare's Free plan; Firebase Auth and Firestore stay on Spark. Cloudflare's included usage limits and OpenRouter's free-model availability can change, so requests may temporarily be unavailable without billing or paid-model fallback.

## ⚠️ Important Notes

- Game availability and compatibility depend on external game files and their hosting providers.
- Some games may block embedding, require network access, or become unavailable if their source is removed.
- Only add custom catalogs that you trust.
- Favorites and some preferences are stored locally in the browser.
- Signed-in account features sync through Firestore.
- Play counts, playtime, challenge progress, and some progression values are reported by the client. They are useful for tracking, but are not tamper-proof competitive records.
- Firestore security rules protect account and community data. Review `firestore.rules` before deploying changes.

## 📁 Project Structure

| File | Purpose |
|---|---|
| `index.html` | Main application, interface, and client-side logic |
| `firestore.rules` | Cloud Firestore security rules |
| `firestore.indexes.json` | Composite indexes for community feed queries |
| `firebase.json` | Firebase CLI configuration |
| `worker/` | Free-tier authenticated OpenRouter proxy, rate limiter, and tests |
| `manifest.json` | Installable web app metadata |
| `sw.js` | Service worker and app-shell caching |
| `icon.svg` | Application icon |

## 🤝 Contributing

Bug reports, suggestions, and improvements are welcome!

Open an issue in the GitHub repository and include clear reproduction steps for bugs or a description of the proposed improvement.

When changing the app, test affected features in a browser. In particular, check:
- Game launching
- Authentication
- Firestore permissions
- Responsive layouts
- Game catalog loading

---

**Made for people who just want to find a game and play.**
