# Deploying Tic Tac Toe Arcade

The app is a static single-page PWA plus a Supabase backend. Any static host works;
below uses **Cloudflare Pages / Netlify / Vercel** style settings.

## 1. Build

```bash
npm ci
npm run build      # outputs static assets to dist/
```

## 2. Host the static build

Point your host at this repo with:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **SPA fallback:** rewrite all unknown paths to `/index.html` (needed for
  `/about`, `/play`, and `/online/:id` deep links).

Rewrite config is included for common hosts:

- Netlify / Cloudflare Pages → [`public/_redirects`](../public/_redirects)
- Vercel → [`vercel.json`](../vercel.json)

## 3. Environment variables

Set these in the host's dashboard (they are public, browser-safe values):

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | the project's **publishable** key (`sb_publishable_…`) |

## 4. Custom domain — tictactoe.kristinn.eu

1. In the host, add the custom domain `tictactoe.kristinn.eu`.
2. At your DNS provider for `kristinn.eu`, add the record the host asks for —
   typically a `CNAME` from `tictactoe` to the host's target
   (e.g. `tictactoe.pages.dev`), or an `A`/`ALIAS` record for apex-style hosts.
3. Wait for DNS to propagate and the host to issue an HTTPS certificate.

## 5. Database

The schema is already applied to the Supabase project. To reproduce it elsewhere,
run the files in [`supabase/migrations`](../supabase/migrations) in order, then
confirm `tictactoe.games` is in the `supabase_realtime` publication.

## Notes

- The service worker uses `autoUpdate`; a new deploy refreshes clients on next load.
- No secrets ship to the browser — writes are guarded by `SECURITY DEFINER` RPCs
  and row-level security, so only the publishable key is needed client-side.
```
