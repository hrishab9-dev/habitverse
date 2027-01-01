# HABITVERSE — VS Code project

A responsive habit tracker with email/password accounts, per-user cloud data, XP/levels, streaks, monthly checkboxes, expense tracking and reminder preferences.

## 1. Requirements
- A Supabase account (free tier is enough to start).
- VS Code and the **Live Server** extension (or any static local server).
- Internet connection (Supabase JS and Google Fonts are loaded from CDNs).

## 2. Create the database
1. Go to https://supabase.com and create a project.
2. Open **SQL Editor → New query**.
3. Copy all of `schema.sql` into the editor and run it.
4. Open **Project Settings → API**. Copy the Project URL and the `anon` / publishable public key.

## 3. Configure the website
1. Open `config.js`.
2. Replace `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE` with your project URL.
3. Replace `PASTE_YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY_HERE` with the public anon/publishable key.
4. Never use the `service_role` or secret key in browser code.

## 4. Run in VS Code
1. Open this folder in VS Code.
2. Install **Live Server** if needed.
3. Right-click `index.html` → **Open with Live Server**.
4. Create an account with your email and password. If email confirmation is enabled in Supabase, confirm your email first.
5. Log in and add habits.

## 5. Share it with friends
Deploy the folder as a static site on Netlify or Vercel. Add your deployed domain to Supabase **Authentication → URL Configuration → Site URL / Redirect URLs**. Share the deployed URL. Each person signs up with their own email/password. Row Level Security in `schema.sql` restricts records to their account.

## Included features
- Email/password sign up and login
- User-specific habits and check-ins
- Daily checklist
- Monthly sheet with daily tick boxes and per-habit percentages
- XP and levels calculated from check-ins
- Current streak
- Expense history and monthly budget
- Reminder time preference (browser reminder only while the page is open)

## Important limitations
- This is a working starter project, not a managed production service. Test the deployment and Supabase policies before inviting others.
- Email confirmation and password reset settings are controlled in Supabase. A password reset screen is not included in this starter.
- Reminder time is saved, but browser reminders only work while the site is open. Real background push notifications require a service worker and push provider.
- Data is stored in Supabase cloud. The website does not store account passwords itself.
- Monthly sheet and dashboard share the same habit/check-in records.

## Troubleshooting
- **Setup needed message:** check `config.js` values and refresh.
- **Invalid API key:** copy the public anon/publishable key, not a secret/service-role key.
- **Email not confirmed:** use the confirmation email or adjust confirmation settings in Supabase Auth for testing.
- **relation does not exist / permission denied:** run `schema.sql` in the correct Supabase project.
- **Redirect URL issue:** add your local and deployed URLs in Supabase Auth URL Configuration.
