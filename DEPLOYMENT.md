# PROJECT NCR — Free Deployment Guide (Vercel Hobby + Firebase Spark)

Deploy **PROJECT NCR** to a fast, public **HTTPS** URL (required for full Android PWA install and Firebase Google Sign-In) with **zero credit card required**.

## 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial PROJECT NCR release"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/PROJECT_NCR.git
git push -u origin main
```

> Double-check that `.env.local` is **NOT** committed (it is already in `.gitignore`).

## 2. Deploy Free on Vercel Hobby
1. Sign in to [Vercel](https://vercel.com/) with GitHub and click **Add New → Project**.
2. Import **`PROJECT_NCR`**. (`vercel.json` automatically configures the Mumbai `bom1` region for fast NCR latency.)
3. Under **Environment Variables**, add the client values from your `.env.local`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
   - `FIREBASE_PROJECT_ID`
4. Click **Deploy**. You'll get a live URL like `https://project-ncr.vercel.app`.

## 3. Authorize Domain in Firebase Console
1. Open [Firebase Console](https://console.firebase.google.com/) → **`projectncr-21d4a`**.
2. **Authentication → Settings → Authorized domains** → add `project-ncr.vercel.app`.
3. **Firestore → Rules** → confirm [firestore.rules](./firestore.rules) is published.

## 4. Install on Android as a PWA
1. Open your HTTPS Vercel link in Chrome on Android.
2. Tap `⋮` → **Install app / Add to Home screen**.
3. **PROJECT NCR** launches fullscreen in landscape!
