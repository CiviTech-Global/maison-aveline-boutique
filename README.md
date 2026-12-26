# NOIRÉ

An online shop for avant-garde and streetwear: 68 pieces by four in-house studios, a rendered walk through the shop's own name, drops with opening times, side-by-side comparison, pieces you can turn in 3D and, once the API is hosted, checkout, accounts and returns.

Live site: <https://civitech-global.github.io/maison-aveline-boutique/>

The live site is a **browse-only copy**. GitHub Pages can only serve files, so it has no checkout, accounts, messages or stock levels, and it says so. The same code runs as a full shop when the API is hosted (see [Going live](#going-live)).

## Run it

You need Node 22.18 or newer.

```sh
npm install
npm run dev                                   # storefront only, http://localhost:3000
```

The full shop, with a database built in:

```sh
npm run build:full
WEB_DIR=apps/web/dist-full SEED_STOCK=10 PAY_ON_DELIVERY=true node apps/api/src/server.ts     # http://localhost:8787
```

Data is kept in `.data`. With Docker and real Postgres:

```sh
cp .env.example .env                          # then set POSTGRES_PASSWORD
docker compose up --build
```

To open the admin pages at `/admin`, register on the site, then give that account access. Without Docker, stop the server first, because the built-in database allows one program at a time:

```sh
node apps/api/src/make-admin.ts you@example.com                              # built-in database
docker compose exec shop node apps/api/src/make-admin.ts you@example.com     # Docker
```

## Check it

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Types in all three packages |
| `npm test` | Prices, API, search and filters. The API tests use a real Postgres engine |
| `npm run build:e2e && npm run e2e` | Real browser: buying, drops, comparison, accounts, returns, 3D, the Pages copy, accessibility, layout and speed |

To use an installed Chrome, set `PW_CHANNEL=chrome`. Otherwise run `npx playwright install chromium` first.

## Going live

Every push to `main` runs all the tests, publishes the browse-only copy to GitHub Pages, then checks the live address. If a test fails, the live site stays as it was.

To sell, the API needs a host that runs Docker or Node, and a Postgres database.

1. Go through [docs/before-selling.md](docs/before-selling.md). Prices, materials and terms are drafts.
2. Set the variables in [.env.example](.env.example) on the host. Never commit them.
3. Deploy the `Dockerfile`. It serves the shop and the API from one address, which is the simplest setup.
4. In Stripe, add a webhook to `<SITE_URL>/api/webhooks/stripe` for the `checkout.session.*` events.
5. Give yourself admin access, enter real stock, and place a test order.

To keep the storefront on GitHub Pages instead, set the repository variable `API_URL` to the API's address and add the Pages origin to `WEB_ORIGINS`. Both must sit under the same parent domain, or browsers will not send the sign-in cookie.

## Where things are

| Path | What it holds |
| --- | --- |
| `packages/shared` | Catalogue, prices, shop terms and validation, used by both the site and the API |
| `apps/web` | The storefront (Next.js, exported as static files) |
| `apps/api` | Orders, returns, payment, stock, drops, accounts, messages and admin (Hono and Postgres) |
| `studio` | Blender scripts for the building, the walk and the five modelled pieces, plus the crop and grade of every photograph |
| `e2e` | Browser tests |
| `legacy` | The original Maison Aveline page, kept unchanged for reference |

More detail: [architecture](docs/architecture.md), [design](docs/design.md), [what to confirm before selling](docs/before-selling.md).
