# Fuel Analysis Dashboard

A web application for analyzing flight fuel data for Firefly Airlines.

## Features

- View fuel consumption data by fleet (B737, ATR72)
- Monthly, quarterly, and yearly analysis
- Interactive charts and tables
- Payment dashboard with contract expiry status, progress, and remarks tracking
- Admin panel for uploading CSV/XLSX data
- Phongle Standby dashboard with per-phone 15 GB roaming quotas, monthly reset on the 15th, and fleet usage/attention summaries
- Responsive design for mobile and desktop

## Deployment on GitHub Pages

1. Create a new GitHub repository
2. Push this code to the repository
3. Go to Settings > Pages
4. Set source to "Deploy from a branch" and select main branch
5. The site will be live at https://yourusername.github.io/repository-name/

## Cloud storage

Shared dashboard data is stored in Supabase, and dashboard accounts sign in with Firebase Authentication. The Firebase web configuration is in [`firebase-client.js`](./firebase-client.js); the Supabase URL and publishable key are in [`supabase-client.js`](./supabase-client.js).

## Usage

- Open [`index.html`](./index.html) for the entry page, then select **Open dashboard** to view [`dashboard.html`](./dashboard.html).
- The main page is public. Click "Admin Login" to sign in or create a Firebase account. Super Admins manage pre-approved staff through **User Management**. Administrators retain full editing access; Staff can be granted Chart Revision editing. New staff still register and verify their Firebase account themselves.
- Fuel and Delay records are uploaded together as flight data and used by both analyses. Firebase Auth identifies the signed-in account; Supabase validates Firebase ID tokens and enforces write access with row-level security. The app does not yet provide a comprehensive audit log for every edit.

## Firebase Auth and Supabase setup

1. In Firebase Authentication, enable the **Email/Password** provider. People can create accounts from the **Create one** link on the Admin Login page; registration requires a name, saves it to the Firebase account profile, and sends a verification email. Only verified email addresses can sign in.
2. In Supabase **Authentication → Third-Party Auth**, configure Firebase with project ID `fireflyfuelanalysis-29d40`. Supabase must trust this Firebase project to validate the ID tokens sent by the app.
3. Run [`supabase/migrations/202612280001_firebase_token_roles.sql`](./supabase/migrations/202612280001_firebase_token_roles.sql) in the Supabase SQL Editor. It creates Firebase-UID role mappings and guarded write policies while keeping dashboard reads public. Firebase tokens without a Supabase role are treated as `anon`; the migration allows only verified, correctly issued Firebase tokens through its role-checked policies and functions.
4. Run [`supabase/bootstrap_superadmin.sql`](./supabase/bootstrap_superadmin.sql) to preassign `amirulasyraf.roslee@fireflyz.com.my` as the first Super Admin. The first verified sign-in links the Firebase UID to that role.
5. Run [`supabase/migrations/202612280002_user_access_management.sql`](./supabase/migrations/202612280002_user_access_management.sql) after the base migration. If the base migration and bootstrap have already been run, run only this new migration. If you rerun the base migration later, rerun this one last because the base migration recreates its policies. It adds staff details, active status, last-login tracking, and a guarded Chart Revision permission while preserving full access for existing Administrators.
6. Sign in with the bootstrap email and open **User Management** from the dashboard profile. Pre-approve staff by email; this does not create a Firebase account or send an invite, so staff must register with that email and verify it. Administrators retain full editing access. Staff can be given Chart Revision editing. Deactivation removes editing access while the public dashboard remains viewable; email addresses cannot be changed from this page.
7. Serve local development over `http://localhost`. The Firebase modules may be blocked if the HTML files are opened directly with `file://`.

Firebase Auth and Supabase third-party-token settings must be configured in their respective dashboards before sign-in and protected writes can work. Never put a Supabase service-role key in the browser. The app uses only the project’s publishable key; role changes run through permission-checked database functions.

## Gmail Email Reminders

Navigation database and payment reminders are configured separately below, but use the same free Gmail and Google Apps Script project. The script runs on a daily time trigger, so your PC does not need to stay on. Google applies daily sending and execution quotas to free accounts; see [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas) and [time-driven triggers](https://developers.google.com/apps-script/guides/triggers/installable).

### Shared setup

1. Sign in to [script.google.com](https://script.google.com/) using the Gmail account you want the email to come **from**, then create a project.
2. Replace the default code with the contents of [database-shipout-reminder.gs](./database-shipout-reminder.gs).
3. In `REMINDER_CONFIG`, set `recipient` to the shared email address that should receive reminders and `supabasePublishableKey` to the publishable key configured in [`supabase-client.js`](./supabase-client.js). Never use a service-role key.
4. In **Project Settings**, set the time zone to `Asia/Kuala_Lumpur`.
5. In the Supabase project, confirm the `app_storage` table permits read access to the publishable/anon role.

### Navigation database ship-out reminders

The dashboard calculates ship-out as 8 days before the cycle effective date. The script emails the configured recipient 3 days before ship-out (11 days before the effective date) for ATR and B737. It reads the latest saved cycle data from Supabase and handles the 28-day cycle rollover.

To test this reminder, select `testShipOutReminderEmail` in the Apps Script function menu, click **Run**, approve Google's authorization prompt, and confirm the test email arrives.

### Payment due reminders

Add a payment term of 15, 30, 60, or 90 days. The Payment Dashboard calculates the expected payment date by adding the selected term to the payment's created date. The script sends a consolidated email 3 days before the due date for payments due that day. It skips any payment with a `paymentDoneDate`, so entering a Payment Done Date stops future reminders for that payment. It reads the latest `paymentDashboardData` saved in Supabase.

To test this reminder, select `testPaymentDueReminderEmail` in the Apps Script function menu, click **Run**, approve Google's authorization prompt if prompted, and confirm the test email arrives.

### Contract expiry reminders

The Payment Dashboard sends a consolidated email for contracts with an expiry date at 6 months, 3 months, and 1 month before expiry, 7 days before expiry, on the expiry date, and every 3 days after expiry. Calendar-month reminders use the matching day of the month, or the last day of that month when the expiry day does not exist (for example, 31 August minus six months is the last day of February). In-progress contracts without an expiry date are skipped. Each scheduled alert is sent once per contract and expiry date.

To test email delivery, select `testContractExpiryReminderEmail` in the Apps Script function menu and click **Run**. To test an actual scheduled alert, select `sendContractExpiryReminders` and click **Run**; it sends only alerts due today.

### Enable the daily reminder schedule

After testing the reminders you want, select `setupDailyShipOutReminderTrigger` and click **Run** once. The script creates one daily trigger that checks navigation ship-out, payment due, and contract expiry reminders at around 9 AM Malaysia time. Google may run it at a slightly varied time within that hour. Verify it under **Triggers**. If you already created a reminder trigger, running setup again replaces it with the combined reminder trigger.

No paid service is required. The script sends through Gmail's free Apps Script allowance; it does not require Gmail SMTP passwords or app passwords. The sender must keep the Gmail account active and the installed trigger enabled. The calendar marks payment due dates in red, the exact reminder date (3 days before) in yellow, and created dates in soft orange, with labels and payment names shown on each date.

## Mobile Compatibility

The app is fully responsive and works on:
- Desktop computers
- Tablets (iPad, Android tablets)
- Mobile phones (iPhone, Android)

## Technologies Used

- HTML5, CSS3, JavaScript
- Bootstrap 5
- DataTables
- Chart.js
- Firebase Authentication
- Supabase Postgres and row-level security
- SheetJS for Excel parsing</content>
<parameter name="filePath">c:\Users\2360692\Desktop\Fuel Analysis\README.md
