# Architecture

## The shape of it

```
packages/shared   catalogue, prices, terms, validation     no I/O, used by both sides
apps/web          static files                             works with or without the API
apps/api          one Node process and Postgres            can also serve the static files
studio            Blender and sharp                        run by hand; output is committed
```

The storefront is always a static export. One build setting, `API_URL`, decides whether it is a browse-only copy or a full shop. When it is empty, the pages leave out everything that needs a server: checkout, sign-in, messages, stock, opening times and reviews.

## Decisions worth knowing

**One place computes totals.** `packages/shared/src/pricing.ts` works in whole cents and is the only code that does. The browser uses it to show a total. The API runs it again with database prices and refuses the order if the two differ, so nobody is charged a price they did not see.

**Stock cannot go below zero.** An order takes stock with one conditional update per item, always in the same item order, inside one transaction. If any item is short, everything is released. The database also has a check constraint.

**One submission, one order.** Each checkout sends an `Idempotency-Key`. A retry or double click gets the first order back.

**The server opens a drop, not the clock on the page.** Staff set an opening time in `/admin`. The site counts down to it, and the API refuses orders for that piece until then, whatever the browser says.

**Payment is confirmed only by Stripe.** Card details are entered on Stripe's page and never reach this code. An order stays "waiting for payment" until a signed webhook, or a direct lookup with Stripe, says it is paid. Unpaid orders give their stock back when the session expires. A sweep every five minutes picks up missed webhooks. To use another gateway, implement the `Payments` interface in `apps/api/src/payments.ts`.

**A return is asked for, approved, then refunded.** The amount is what the customer paid for those pieces after discounts. Delivery is refunded too if everything comes back. Staff choose at the refund whether the pieces go back into stock.

**The visitor's own things live in the browser.** The bag, wishlist, comparison and recently viewed list are in `localStorage`. The bag and wishlist are copied to the account after sign-in.

## Security

- Passwords use scrypt with a random salt. Session tokens are stored only as hashes, in `HttpOnly`, `SameSite=Lax`, `__Host-` cookies.
- State-changing requests from other origins are refused. Request bodies are limited in size and checked with zod.
- Sign-in, registration, password reset, checkout, messages and order lookup are rate limited. The limits are kept in memory, so use a shared store before running more than one API process.
- Guest orders open only with a random key in the link. Admin routes check the role on the server.
- Every page carries a Content-Security-Policy that lists a hash for each inline script (`apps/web/scripts/postbuild.mjs`).
- Production refuses to start without a Postgres address, or with half of the Stripe settings.

## Rendering

| Where | How | Why |
| --- | --- | --- |
| The walk (`flight.tsx`) | CSS alone zooms and fades through ten of its frames, sent as one small picture, from the first scroll. 96 path-traced frames (64 upright ones for phones) fade in over them once one in four has arrived. The frames stream in one file, light ones first, sharp ones after | Answers at once on any line, then gains global illumination, motion blur and real depth of field for under 2 MB. One file, because a frame per request cost a round trip each |
| The vitrine (`vitrine-scene.tsx`) | React Three Fiber, instanced rods moved in the vertex shader, particles, image-based light | Reacts to the pointer; one draw call for all rods |
| Product 3D (`viewer-scene.ts`) | three.js, the same models as the rendered pictures | Clearcoat, brushed metal and red glass that change with the chosen colour |
| Campaigns (`campaigns.tsx`) | One WebGL2 quad with a displacement wipe along the accent's angle | A transition CSS can't do |
| Everything else | CSS scroll timelines and View Transitions | Off the main thread, and at work before any script arrives |

There is no post-processing bloom: the glow in the walk is rendered, and a full-screen pass in the live scenes would cost phones more than it shows. GSAP and Framer Motion are not used: a script that lays out or moves the page arrives late on a slow line, and the page then jumps. The stylesheet does that work instead, with a few lines of script for browsers without scroll timelines.

**Fallbacks.** Every canvas sits over an ordinary picture and only replaces it when it has drawn something. With reduced motion, the walk is its first frame, the slider cuts, and nothing waits to appear. With data saving on, no film is downloaded and the ten frames do the walk. The browser's guess at the line's speed is ignored, because it is often wrong. Without WebGL, stills stay. 3D code loads only when it comes near the screen, renders only while visible, and lowers its resolution on slow hardware.

## Rebuilding the pictures

`studio/photos.json` lists every photograph with its source page and photographer. `photos.mjs` says how each is cropped. `house.py` builds the towers, the room and the veiled figures. `pieces.py` builds the five modelled pieces.

```sh
cd studio
blender -b --factory-startup -P pieces.py -- stills        # also: scenes, glb, and --preview for quick ones
node media.mjs                                             # writes apps/web/public
```

`house.py` starts with a note on its own options. Rendered files go to `studio/out`, which is not committed; what the site uses is in `apps/web/public`.

## Adding a piece

1. Add it to `packages/shared/src/catalog.ts`.
2. Add its photographs to `studio/photos.json` and `photos.mjs`, then run `media.mjs`.
3. The API adds the new sizes at its next start, with zero stock.

After the first start, the database holds the live prices and stock. Changing a price in the catalogue does not change it there; use `/admin`.
