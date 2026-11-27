# School Portal (React + Supabase)

## 1. Create the backend
1. Make a free project at supabase.com.
2. SQL Editor > New query > paste `supabase/schema.sql` > Run. This creates every table and the security rules.
3. Project Settings > API: copy the Project URL and the anon public key.

## 2. Run the app
```
npm install
cp .env.example .env     # paste the URL and anon key into .env
npm run dev
```

## 3. Create the first admin
1. Supabase > Authentication > Users > Add user (email + password, tick "Auto confirm").
2. SQL Editor, run (use that email):
   `update profiles set role='admin', full_name='Your Name' where id = (select id from auth.users where email='you@school.com');`
3. Sign in as Admin. Create teachers and students the same way in Authentication > Users, then use the "Students and teachers" page to set their role and class.
4. Assign a teacher to a class:
   `insert into teacher_classes values ((select id from auth.users where email='teacher@school.com'), (select id from classes where name='Grade 5'));`

## 4. Put it online
Push to GitHub, import the repo in Vercel or Netlify, add the two VITE_ variables in the host's settings. Build command `npm run build`, output `dist`.

## Security notes
- Security is enforced by the database rules (row level security), not by the buttons you see. A student cannot read another student's data even by calling the API directly.
- The anon key is safe to ship in the browser. Never put the service_role key in this app.
- Creating logins from inside the app (an "Add student" button) needs a Supabase Edge Function that uses the service_role key. That is the next step.
