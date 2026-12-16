# 🎮 Anderdingus Games

A browser-based game library and gaming community. Browse and launch games, build collections, track playtime and achievements, and connect with other players.

**Repository:** https://github.com/Synapsicle/androdingus

## ✨ Features

### 🎮 Game Library
- Browse a large catalog of browser games loaded from the [NEBULACDN catalog](https://github.com/GoatTech-42/NEBULACDN).
- Search games, filter by category, sort results, and load more games as you browse.
- Launch games in the built-in player or a separate browser tab.
- Favorite and rate games.
- View game details and discover related games.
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
- Challenge friends to play games or reach a score.
- Participate in seasonal events.
- Receive notifications.
- Report games, messages, profiles, and other content.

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
bobby-ef549
```

To configure your own deployment:

1. Create a Firebase project and register a web app.
2. Update the Firebase web configuration in `index.html`.
3. Enable the authentication providers you want to support. The app includes Email/Password and Google sign-in.
4. Create a Cloud Firestore database.
5. Add your local and deployed domains to Firebase Authentication's authorized domains.
6. Review and deploy the Firestore rules in `firestore.rules`.

The repository's `firebase.json` configures the Firestore rules and composite indexes. Community posts live in `communityPosts/{postId}`; likes are stored at `communityPosts/{postId}/likes/{uid}` and comments at `communityPosts/{postId}/comments/{commentId}`. Friend and group activity continues to use the existing `users/{uid}/activity` and `groups/{groupId}/posts` paths.

With the Firebase CLI installed and authenticated, deploy the rules using:

```bash
firebase deploy --only firestore:rules,firestore:indexes --project bobby-ef549
```

If you use a different Firebase project, replace `bobby-ef549` with your project ID.

The app is designed as a static website and can be hosted on a static web host that serves files over HTTPS.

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
