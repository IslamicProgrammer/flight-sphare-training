# Demo Credentials

You can now log in to the app with any of these:

| Email                       | Password       | Role             |
| --------------------------- | -------------- | ---------------- |
| admin@competence.local      | Admin123!      | admin            |
| training@competence.local   | Training123!   | training_manager |
| instructor@competence.local | Instructor123! | instructor       |
| cadet@competence.local      | Cadet123!      | cadet            |

All four accounts are real Supabase auth users, provisioned by the `seed-demo-users` edge function. Re-invoking the function is idempotent — already-existing users are skipped.
