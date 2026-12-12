# Crops-Sikap (React + Supabase prototype)

Draft for review. Not yet reviewed or approved by the adviser or the academic panel.

A working slice of the Crops-Sikap crop disease system for sitaw, okra, sili, kalabasa and ampalaya in Tigaon, Camarines Sur. It runs on its own: React (Vite) for the app and Supabase for sign-in, database and photo storage.

## What it does
- **Starred requirement (FR-1):** a grower saves a case (crop, plant part, barangay, photo). The app validates it, uploads the photo, saves the case, an AEW confirms the label, and the grower sees the diagnosis and prevention tips.
- **My cases:** a grower's saved cases, which stay after sign-out and update when an AEW confirms one.
- **Incidence:** an AEW sees confirmed cases by disease and barangay, with no names, photos or notes.
- **Performance (measured requirement):** every real submission is timed. The tab shows the median, the 95th percentile and the share within 5 seconds.
- **Feedback and Test results:** the 10 SUS statements, saved to the database, with scores computed.

Not included: the trained MobileNetV2 classifier, the 3D plant guide and the AI chat. An AEW's label stands in for the model, so the prototype makes no accuracy claim.

## Setup (about 10 minutes)
1. Create a free project at https://supabase.com.
2. Open **SQL Editor > New query**, paste all of `supabase/schema.sql`, and press **Run**.
3. Open **Authentication > Providers > Email**. For testing, turn **Confirm email** off so new accounts can sign in at once.
4. Open **Project Settings > API**. Copy the Project URL and the `anon` public key.
5. In this folder: copy `.env.example` to `.env` and paste the two values.
6. Run:
   ```
   npm install
   npm run dev
   ```
   Open the address it prints (usually http://localhost:5173).
7. Sign up in the app. Then, in the SQL Editor, make your own account the AEW (the last lines of `schema.sql`):
   ```sql
   update public.profiles set role = 'aew'
     where id = (select id from auth.users where email = 'your-email@example.com');
   ```
   Sign out and in again. You now see the Review queue, Incidence, Performance and Test results tabs. Other accounts stay growers.

## Try it end to end
1. As a grower: New case, fill in the form, add a photo, Save case.
2. As the AEW: Review queue, open the case, choose a label, Confirm diagnosis.
3. As the grower: My cases shows "Confirmed by AEW", the diagnosis and prevention tips.
4. Close the browser and sign in again: the case is still there.

## Put it online (optional)
`npm run build` makes a `dist/` folder. Upload it to Netlify, Vercel or Cloudflare Pages, and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment settings. Then add the site address under **Authentication > URL Configuration** in Supabase.

## Layout
```
src/App.jsx              sign-in gate, tabs, data loading
src/components/          one file per screen
src/lib/                 Supabase client, photo checks, statistics, live-data hook
supabase/schema.sql      tables, row-level security, photo bucket, sample data
```

## Security notes
- Row-level security is on. A grower can read and add only their own cases, metrics and feedback; only AEWs can change a case or the knowledge base.
- Photos are in a private bucket and shown through one-hour signed links.
- The `anon` key is meant to be public. Never put the `service_role` key in this app.
- The 10 knowledge entries are unverified samples with general guidance. An AEW must review them. The app gives no chemical or dosage advice.

## If you cannot sign in
The sign-in screen now tests the connection and explains errors. The usual causes:
1. **"Setup needed" screen:** `.env` is missing, misnamed, or still has the placeholder text. Fix it, then restart `npm run dev`.
2. **"Email not confirmed":** in Supabase, open Authentication > Providers > Email and turn off **Confirm email**, or open the confirmation email. Existing unconfirmed accounts can use "Send confirmation email again".
3. **"Invalid login credentials":** the account does not exist yet (use Create an account first), or the password is wrong.
4. **"Email rate limit exceeded":** Supabase's built-in email sender allows only a few emails an hour. Turn off **Confirm email**, or wait.
5. **"Database error saving new user":** `supabase/schema.sql` was not run, or it failed partway. Run the whole file again in the SQL Editor.
6. **Signed in but no AEW tabs:** run the `update public.profiles set role = 'aew' ...` line, then sign out and in.
7. **"Cannot reach Supabase":** the project URL is wrong, you are offline, or a free project was paused (open the Supabase dashboard and restore it).
