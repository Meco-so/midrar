# Midrar Academy app

One website for the whole school. Everyone signs in with their own email (or Google account):

| Who | Sees |
| --- | --- |
| Principal | Everything: arrivals board, lesson plans and approvals, behaviour, messages, absenteeism, exam dates, Teacher KPI, reviews, full report, **People** (who has access) |
| Arrivals & absence (Ustaad Hassan) | Today, Enter arrivals, Teachers, Buses, Absenteeism, Exams & dates |
| Teacher | Their own lesson plans, behaviour notes and messages from the principal |

New accounts start as **waiting**. The principal gives access on the **People** page and links each teacher to their name.

The data and sign-in run on **Firebase** (Google, free plan). The website itself runs on **GitHub Pages** (free).

---

## Setup (about 20 minutes, once)

### 1. Firebase project
1. Go to <https://console.firebase.google.com> and sign in with your Google account.
2. **Create a project** → name it `midrar-academy` → you can switch Google Analytics off → **Create project**.

### 2. Turn on sign-in
1. In the left menu: **Build → Authentication → Get started**.
2. Under **Sign-in method**, turn on **Email/Password** (first switch only) → **Save**.
3. Click **Add new provider → Google** → turn it on → choose your support email → **Save**.

### 3. Create the database
1. **Build → Firestore Database → Create database**.
2. Choose a location (any; it cannot be changed later) → **Start in production mode** → **Create**.

### 4. Database rules (who can see what)
1. Still in Firestore Database, open the **Rules** tab.
2. Delete what is there and paste the whole of `firestore.rules` from this folder.
3. In the line `function ownerEmails() { return ['principal_email_here']; }` put the principal's email, in small letters, e.g. `['principal@gmail.com']`.
4. Press **Publish**.

### 5. Connect the website to Firebase
1. Click the gear ⚙ next to **Project Overview → Project settings**.
2. Under **Your apps**, click the **</>** (Web) button → nickname `Midrar` → **Register app**.
3. Firebase shows `const firebaseConfig = { apiKey: ..., ... }`. Copy those values into `config.js` in this folder.
4. In `config.js`, put the principal's email in `OWNER_EMAILS` (the same email as in step 4).

(These values are not secret. The rules from step 4 are what protect the data.)

### 6. Put the website on GitHub Pages
1. On <https://github.com>, click **+ → New repository**, name it `midrar`, choose **Public**, then **Create repository**.
   Public is needed for free GitHub Pages. The code holds no school data: names, plans and arrivals live only in Firebase.
2. Click **uploading an existing file**, drag in **all the files from this folder**, then **Commit changes**.
3. Open the repository's **Settings → Pages**. Under **Build and deployment**, Source: **Deploy from a branch**, Branch: **main**, folder **/(root)** → **Save**.
4. After a minute the address appears at the top of that page, like `https://YOUR-NAME.github.io/midrar/`.

### 7. Allow sign-in from that address
In Firebase: **Authentication → Settings → Authorized domains → Add domain** → `YOUR-NAME.github.io` → **Add**.

### 8. First sign-in (principal)
1. Open the address. Click **Continue with Google** (or **Create an account** with your email; then click the link Firebase emails you).
2. You land on the board. Open **People → Bring in data**, choose `midrar-data.json` (sent separately, not in this folder) and press **Import**. This brings in arrivals since 3 Oct, absent students, lesson plans with your approvals and comments, behaviour notes, messages, exam dates, reviews and the student list.

### 9. Invite staff
1. Send the address to the teachers and Ustaad Hassan. Each one clicks **Create an account**.
2. On **People**, set each new account:
   - Teachers: Access **Teacher** and their name → **Save**.
   - Ustaad Hassan: Access **Arrivals & absence** → **Save**.
3. Their screen opens by itself as soon as you save.

On phones: open the address in Chrome → menu ⋮ → **Add to Home screen** (iPhone: Share → **Add to Home Screen**). It then opens like an app.

---

## Everyday notes
- **Backup:** People → **Download backup** saves everything as one file. Do it every week or so.
- **Changing the app:** edit the files in the GitHub repository; the website updates within a minute or two.
- **Forgotten password:** on the sign-in screen, **Forgot password?** sends a reset link.

## Files
| File | What it is |
| --- | --- |
| `index.html` | The page and its look |
| `app.js` | All the screens and logic |
| `config.js` | Your Firebase settings and the principal's email |
| `firestore.rules` | Who may read and write what (paste into Firebase) |
| `manifest.webmanifest`, `icon-*.png`, `logo.png` | Name and icons for "Add to Home screen" |
