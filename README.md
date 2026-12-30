# FedQuote

**A clearer view of DIBBS, the Defense Logistics Agency's bid board.** Find the military parts you can supply, see what the government paid last time, and spot the RFQs worth quoting.

**[Try it live](https://fedquote.com/)**

![FedQuote demo: filtering by award method, searching, and opening past award prices](docs/demo.gif)

## Why

DLA posts around 2,000 requests for quotes (RFQs) on [DIBBS](https://www.dibbs.bsm.dla.mil/) every business day. The data is public, but the site is hard to read: raw government codes, no useful filters, and the details that decide whether a bid is worth it (past prices, approved suppliers, units) are buried in a PDF.

Paid tools fix this for hundreds to thousands of dollars a year. FedQuote does the core of that work.

## Features

- **Plain English everywhere.** Supply class codes become categories like *Hardware* or *Medical*, set-asides get readable badges, unit codes become *Each* or *Kit*, and the solicitation number is translated into how the winner is picked (*Automated, lowest price wins* or *Reviewed by a buyer*).
- **Past award prices.** Every RFQ shows what DLA paid before: unit price, quantity, date and winning CAGE code, read straight from the solicitation's procurement history.
- **Approved sources.** The suppliers and part numbers DLA will accept, pulled from the solicitation PDF.
- **One-click tech docs.** The green icon opens the drawings and specs on DLA's technical data site.
- **Real filters.** Category, supply class, set-aside, award method, deadline, minimum quantity, open only, and tech docs available. Search by item name, NSN (with or without dashes), or solicitation number.
- **Watchlist and CSV export.** Save RFQs in your browser and export any filtered view.
- **Works on phones.** The full table scrolls sideways; the details open as a bottom sheet.

| Details popup | On a phone |
|---|---|
| ![Details popup with past awards and approved sources](docs/screenshot-details.png) | <img src="docs/screenshot-mobile.png" alt="FedQuote on a phone" width="300"> |

![The full RFQ table on desktop](docs/screenshot-table.png)

## How it works

```
DIBBS daily listing ──► Cheerio parser ──► database ──► Next.js API ──► React table
DIBBS solicitation PDF ──► unpdf ──► approved sources, unit, award history (cached per NSN)
```

- The server opens DIBBS's public notice page, keeps the session cookies, accepts the notice the same way a browser does, and reads the daily RFQ grid page by page. No logins or verification challenges are bypassed.
- Requests to DIBBS are rate limited to one per second, and each issue date is stored once it's complete, so repeat visitors never hit DIBBS again for the same day.
- The first time anyone opens an item, its solicitation PDF is read for approved sources, unit of issue and past awards. The result is cached by NSN.
- Nothing is invented. Fields DIBBS doesn't provide stay blank, and every popup links back to the original PDF and DIBBS page.

Built with Next.js, React, TypeScript, Cheerio, unpdf and plain CSS. Storage is Postgres when `DATABASE_URL` is set, otherwise a local SQLite file.

## Run it yourself

Requires Node.js 22.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3000. For production: `npm run build`, then `npm start`.

### Environment variables

The public pages run without any of these. Sign-in needs the Firebase variables, and Pro needs the Stripe ones.

| Variable | What it does |
|---|---|
| `DATABASE_URL` | Postgres connection string. Without it, data is stored in `data/rfqs.sqlite`. |
| `RFQ_DB_PATH` | Custom path for the SQLite file. |
| `MOUSER_API_KEY` | Enables product photos for approved part numbers via the Mouser API. |
| `SYNC_SECRET` | Long random string that protects the import and PDF endpoints. Set it on any deployed site; uploads are refused in production without it. |
| `NEXT_PUBLIC_FIREBASE_*` | Your own Firebase project (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `APP_ID`), needed for sign-in and the dashboard. |
| `NEXT_PUBLIC_GA_ID` | Google Analytics measurement ID. Without it no analytics load. |
| `STRIPE_SECRET_KEY` | Stripe key for Pro billing. A restricted key (`rk_`) with write access to Customers, Checkout Sessions, Products, Prices, Customer portal and Webhook Endpoints, and read access to Subscriptions. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the webhook pointed at `/api/stripe/webhook`. |
| `PRO_EMAILS` | Comma-separated emails that get Pro without a subscription. Only counts when the sign-in's email is verified (Google sign-ins always are). |
| `SITE_URL` | Public address used for Stripe return links, e.g. `https://fedquote.com`. |

### Billing

Pro is $49 a month with a 7-day free trial. Checkout always collects a card, and Stripe charges it when the trial ends unless the subscriber cancelled from `/account`. Run `STRIPE_SECRET_KEY=... node scripts/stripe-setup.mjs` once per Stripe account to create the price and the customer portal settings. Locally, `stripe listen --forward-to http://127.0.0.1:3000/api/stripe/webhook` prints the webhook secret.

### Deploy

Any Node.js host works: it runs `npm run build`, then `npm start`, which listens on `$PORT`. Set `DATABASE_URL` to a Postgres database so stored listings survive restarts.

## Tests

```sh
npm test               # parser, filters, storage and API route tests
npm run typecheck
npm run build
npx tsx tests/live-check.ts   # optional: checks paging against live DIBBS
```

The parser tests run against a real DIBBS page captured as a fixture in `tests/`.

## Disclaimer

FedQuote is an independent project and is not affiliated with the Defense Logistics Agency or the U.S. government. Always confirm requirements, eligibility and deadlines in the original solicitation before you quote.

## License

[AGPL-3.0](LICENSE). If you run a modified version as a public site, you have to share your changes under the same license.
