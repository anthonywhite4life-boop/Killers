# Making Killers a real, shareable app

Right now the game is a page inside Claude. The standalone version is already built (see `web/dist`). It installs to a phone's home screen, shows the four girls as its icon and its link preview, and anyone can play it with no Claude account. It needs two free services: GitHub to host the site and Firebase for online tables and stats. Setup takes about 10 minutes.

## 1. GitHub (hosts the website)
1. Connect GitHub to Claude: https://claude.ai/connect-github. If you don't have an account, create one first at github.com.
2. Install the Claude GitHub App on your account: https://github.com/apps/claude/installations/select_target
3. Create an empty **public** repository named `killers` at https://github.com/new. Don't add a README.
4. Tell Claude the repository name, for example `yourname/killers`. Claude pushes the site and turns on GitHub Pages. Your link becomes `https://yourname.github.io/killers/`.

## 2. Firebase (online tables and stats)
1. Open https://console.firebase.google.com, then **Add project**. Name it `killers`. You can turn Google Analytics off.
2. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save.**
3. **Build → Firestore Database → Create database.** Pick a location near you, then **Start in production mode**.
4. In Firestore, open the **Rules** tab, replace everything with the rules below, then click **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```
5. Click the **gear icon → Project settings → General → Your apps → the `</>` (Web) button**. Name it `Killers`, skip Hosting, then **Register app**. Copy the `firebaseConfig = { ... }` block it shows and paste it to Claude. These values are public identifiers, not passwords.
6. **Authentication → Settings → Authorized domains → Add domain →** `yourname.github.io`

## What you get
- A public link anyone can open, plus "Add to Home Screen" on iPhone or Android for a full-screen app with the Killers icon.
- Online tables with 4-letter codes. "Copy code" in the lobby copies an invite link that drops friends straight into your table.
- Shared stats and head-to-head records for everyone who plays.
- The free tiers are far more than a friend group needs: Firebase allows 50,000 reads and 20,000 writes a day.

## Updating
Claude rebuilds from the same source as the Claude version (`python3 build_web.py`) and pushes to the repository. The site updates within a minute.
