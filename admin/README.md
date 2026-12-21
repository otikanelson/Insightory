# Rotara admin dashboard

The shop owner's dashboard on the web: sales and stock analytics, the team, and everything staff do in the app.
Only owner (admin) accounts can sign in. Staff keep using the Rotara app.

It talks to the same backend as the app. Nothing is stored here except the owner's session in the browser.

## Pages

| Page | What the sidebar becomes |
| --- | --- |
| Overview `/` | The shop's areas, with counts for things that need attention |
| Analytics `/analytics` | The page's sections (Sales, Products, Categories, Next 7 days, Expiry risk), highlighted as you scroll |
| Stock `/stock` | Filters: all, expiring, running low, out of stock, and each category |
| Team `/team` | The page's sections, plus a link to each person |
| A staff member `/team/:id` | Their overview, activity and permissions, plus the other staff |
| Activity `/activity` | Filters by kind (sales, stock, sign-ins, team) and by person |

The stock rules match the app: running low is fewer than 10, expiring is within 30 days, out of stock is 0.

## Run it locally

```bash
cd admin
npm install
npm run dev          # http://localhost:3001
```

By default it uses the live backend. To use your local backend instead, create `admin/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

## Deploy on Vercel

1. Deploy the backend first. The activity page and the staff activity need the new `/api/activity` endpoint and the activity log.
2. In Vercel: **Add New → Project**, pick the Insightory repository.
3. Set **Root Directory** to `admin`. Vercel detects Next.js; leave the build settings as they are.
4. Environment variable (optional): `NEXT_PUBLIC_API_URL` = `https://insightory-backend.vercel.app/api`. Leave it out to use that address anyway.
5. Deploy. To use your own address, add a domain under **Settings → Domains** (for example `admin.yourdomain.com`).

The backend already accepts requests from any origin, so no CORS change is needed.

## Activity

Activity comes from the backend's activity log, which starts recording once the new backend is deployed. It keeps six months.
What it records: sign-ins, sales, stock added, products registered, edited or deleted, batches removed, discounts, price changes, and team changes (staff added, approved, removed, permissions changed).
