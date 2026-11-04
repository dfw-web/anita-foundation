# Anita Puzenyui Foundation website

Next.js 16 (App Router) + TypeScript + Tailwind CSS 4, with Supabase for the
database, staff login and photo storage. Deployed from GitHub to Vercel.

```
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

- Public wording lives in `src/lib/content.ts` and `src/lib/site.ts`.
- Database tables, security rules and the storage bucket: `supabase/schema.sql`.
- Staff dashboard: `/admin`.

## 1. Supabase setup

1. Go to https://supabase.com, sign in and click **New project**. Choose a
   name, a strong database password and a region close to Nigeria
   (e.g. *West EU (Ireland)* or *Central EU (Frankfurt)*).
2. When it is ready, open **SQL Editor > New query**, paste the whole of
   `supabase/schema.sql` and click **Run**. This creates the `staff`, `posts`
   and `post_images` tables, turns on Row Level Security with the policies,
   and creates the public `post-images` storage bucket.
3. Turn off public sign-up: **Authentication > Sign In / Providers**, then
   turn off **Allow new users to sign up**. Keep **Email** enabled.
4. Create the first staff login: **Authentication > Users > Add user >
   Create new user**. Enter the staff member's email and a password, and
   tick **Auto Confirm User**.
5. Put that person on the staff list. In the **SQL Editor** run:
   ```sql
   insert into public.staff (user_id)
   select id from auth.users where email = 'staff.member@example.com';
   ```
   Repeat steps 4 and 5 for each staff member. To remove someone, delete them
   under **Authentication > Users**.
6. Copy the keys from **Project Settings > API** (or **Connect**) into
   `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`: the Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the `anon` / publishable key (never the
     `service_role` / secret key)
   - `NEXT_PUBLIC_SITE_URL`: the site address, e.g. `https://www.yourdomain.org`

## 2. Deploy on Vercel and connect a domain

1. Put the project on GitHub:
   ```
   git init && git add . && git commit -m "First version"
   git branch -M main
   git remote add origin https://github.com/<you>/anita-foundation.git
   git push -u origin main
   ```
   `.env.local` is ignored by git, so no keys are uploaded.
2. On https://vercel.com click **Add New > Project**, import the GitHub repo
   and keep the detected *Next.js* settings.
3. Under **Environment Variables**, add the same three variables as in
   `.env.local`, then click **Deploy**.
4. Custom domain: **Project > Settings > Domains > Add**, type the domain
   (e.g. `www.yourdomain.org`) and add the DNS records Vercel shows at your
   domain registrar (usually an `A` record for the bare domain and a `CNAME`
   for `www`). HTTPS is set up automatically.
5. Set `NEXT_PUBLIC_SITE_URL` to the final domain in Vercel and click
   **Redeploy**, so the sitemap uses the right address.
6. In Supabase, open **Authentication > URL Configuration** and set the
   **Site URL** to the same domain.
7. Every push to `main` now deploys automatically.

## 3. How to post an update (for staff)

1. Open **yourdomain/admin** on your phone or computer.
2. Type your **email** and **password**, then press **Log in**.
3. Press **Add Post**.
4. Write a **Title**, e.g. "Medical outreach in Makurdi".
5. Press **Add pictures** and choose one or more photos. They are made
   smaller automatically, so they upload quickly on mobile data.
6. Under each picture, write a few **words** about it. Use **Move up** or
   **Move down** to change the order, or **Remove picture** to take one out.
7. Press **Publish**, and keep the page open until you see that the post is
   on the website.

To change, hide or remove a post, press **My Posts**:

- **Edit**: change the title, the words or the pictures, then press **Save changes**.
- **Unpublish**: hides the post from the website. Press **Publish again** to bring it back.
- **Delete**: removes the post and its pictures for ever.

Press **Log out** when you have finished, especially on a shared computer.
