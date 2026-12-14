# Goodday — your neighborhood, made easy

A responsive neighborhood marketplace starter for discovering food and drink, wellness, home services, experiences, and appointments. The frontend is built with plain HTML, CSS, and JavaScript, so it runs without a build step.

## Run locally

Open `index.html` in a browser, or serve this directory with any static file server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Included

- Search and category filters across local listings
- Food basket with quantity controls and subtotal
- Date and time booking dialog for services and experiences
- Save/favorite controls and responsive layouts

## Orders and bookings

With Supabase configured, visitors can submit food order requests and request a listing time using their email address. Requests are saved with a pending status; only one non-cancelled booking can reserve a listing's date and time, and past times are unavailable in Calasiao time (Asia/Manila). The business must follow up manually. The app does not send email notifications, collect payments, or confirm requests automatically.

## Production integrations

Before launch, add business-side order and booking management, customer notifications, stronger admin authorization, and a payment provider if needed. The browser configuration is public by design; Supabase RLS controls database access.

## Live admin setup

The app includes an optional Supabase-backed admin at `admin.html`.

1. Create a Supabase project.
2. In the Supabase SQL editor, run `supabase/schema.sql`, then `supabase/seed.sql`. If the project already has the earlier schema, re-run `supabase/schema.sql` to install the order and booking request functions.
3. Open **Authentication -> Providers -> Email** and enable email/password sign-in.
4. Create an authorized admin account under **Authentication -> Users -> Add user**.
5. Copy the project URL and publishable/anon key from **Project Settings -> API**.
6. Add them to `supabase-config.js`.
7. Deploy the repository to a static host such as GitHub Pages or Netlify.
8. Open `/admin.html`, sign in, and manage listings. Public visitors see active listings immediately.
9. To enable admin image uploads, create a public Storage bucket named `listing-images`, then run `supabase/storage-policies.sql`. In the listing editor, choose an image file up to 5 MB; saving uploads it and updates the listing URL.

Supabase RLS policies control writes: only signed-in users can manage listings, while visitors can read active listings and create requests through validated database functions. Cancel a booking in Supabase by setting its status to `cancelled` to release its time slot.
