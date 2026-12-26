# PROJECT NCR — Firebase Setup Guide (Spark Free Plan)

**PROJECT NCR** uses Firebase **Spark (free, no credit card)** compatible services only:
- **Firebase Authentication** (Email/Password, Google Sign-In, Password Reset)
- **Cloud Firestore** (Player profiles, position saves, server-guarded economy)
- **Firebase App Check** (Optional reCAPTCHA v3 protection)

You do **not** need Firebase configured to play — the game automatically saves to IndexedDB & LocalStorage locally.

## 1. Create a Free Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (keep it on the **Spark** free plan; do not enable billing).
2. Enable **Authentication** → Sign-in method → turn on **Email/Password** and **Google**.
3. Enable **Firestore Database** → Create database in **production mode** (choose `asia-south1` Mumbai for best NCR latency).
4. Add a **Web App** inside Project Settings to get your client config keys.

## 2. Configure Local Environment
Copy `.env.example` to `.env.local` and fill in your client keys:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

Never commit `.env.local` or put Firebase Admin private keys in any `NEXT_PUBLIC_*` variable.

## 3. Deploy Firestore Security Rules
The repository includes strict `firestore.rules` that prevent clients from modifying `money`, `level`, `experience`, `vehicles`, `missions`, or `inventory`.

```bash
npm i -g firebase-tools
firebase login
firebase deploy --only firestore:rules
```

## 4. Free Hosting Note
Next.js App Router API routes work best on **Vercel Hobby (free)** or **Cloudflare Pages/Workers** free tiers, while Firebase hosts Authentication and Cloud Firestore cleanly on the Spark plan.
