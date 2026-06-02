# Iron Peak Fitness — Gym QR Page

This is your GYM version, built on the SAME working engine as your café app
(Firebase, admin panel, likes, comments, sub-options all work the same way).

## What it is
A scan-to-view gym page: membership plans, personal training, group classes,
and trainer profiles. Customers scan the QR -> browse programs -> like, review,
and post to the Member Wall -> tap through to the gym's Instagram.

## Programs included (editable in admin)
- Iron Forge Membership (with 1 / 3 / 12 month options)
- Elite Personal Training (single / 10-pack options)
- Group Class Pass (HIIT / Yoga / Spin options)
- Coach Arjun & Coach Priya (trainer profiles)
- Single Day Pass

## Owner admin
- Gear / owner login passcode: **77777778**
- To change it: open src/App.tsx, find ADMIN_PASSCODE = '77777778'
- In the admin you can add/edit/delete programs, set prices, upload images,
  and create sub-options (like 1 Month / 3 Months / Annual).

## Deploy order (same as before)
1. Upload the whole project to GitHub (use GitHub Desktop to avoid missing files)
2. Vercel builds it -> live URL
3. Publish firestore.rules in Firebase console (Firestore -> Rules -> paste -> Publish)
   --> WITHOUT this, saving/likes/comments will fail.
4. Open the page, log in with 77777778, add/edit a program.

## Note on Firebase
This uses the same firebase-applet-config.json as your café project, so it
points at the SAME Firebase project. If you want the gym to have its OWN
separate data, create a new Firebase project and paste its config into
firebase-applet-config.json before deploying.
