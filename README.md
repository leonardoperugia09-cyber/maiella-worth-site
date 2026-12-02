# Maiella Worth website

Restaurant website with an online shop: arrosticini, Abruzzese wine and gift vouchers.

- Static pages are built from `content/*.json` by `build.mjs`.
- The owner edits everything at `/admin` (Decap CMS): the menu PDF, photos, prices, descriptions, allergens, events and voucher values.
- Payments use Stripe Checkout. Orders are fulfilled only by the Stripe webhook, never by the thank-you page.
- Gift vouchers get unique codes (`MW-XXXX-XXXX`), are emailed to the buyer, and are checked and redeemed by staff at `/staff.html`. A code can only be redeemed once.

## Ordering rules (`js/rules.mjs`, checked in the browser and again on the server)

- Arrosticini: minimum 100 in London, 500 elsewhere in England, Scotland and Wales, in steps of 50. The zone comes from the postcode (postcodes.io, region = London).
- Wine: at least 6 bottles, mixed.
- Vouchers need no delivery.

Run the tests with `npm test`.

## Going live (Netlify)

1. Create a Netlify site from this repository. The build command and functions are set in `netlify.toml`.
2. Stripe: create a **restricted key** (`rk_…`) with write access to Checkout Sessions and Customers and read access to Checkout Session line items. Add a webhook endpoint `https://YOUR-SITE/api/stripe-webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
3. Email: create a Resend account and verify the restaurant’s domain.
4. In Netlify, under Site settings → Environment variables, set:

| Variable | Value |
| --- | --- |
| `STRIPE_SECRET_KEY` | the restricted key |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` from the webhook |
| `RESEND_API_KEY` | Resend key |
| `EMAIL_FROM` | e.g. `Maiella Worth <orders@yourdomain>` |
| `ORDERS_EMAIL` | where new orders are sent |
| `STAFF_PIN` | the PIN staff type at `/staff.html` |

5. Enable Netlify Forms (event enquiries and contact messages appear in the Netlify dashboard).
6. Editor: the CMS logs in with GitHub. Give the owner access to the repository, or switch the backend in `admin/config.yml`.
7. Test with Stripe test keys first: buy a voucher, check that the email arrives, and redeem the code at `/staff.html`.

Until the keys are set, checkout shows “Online payments are not connected yet” and takes no payment.

## Still to be provided by the owner

Everything shown on the site in a dashed highlight. The details:

- Arrosticini delivery price, how they are supplied (raw or cooked), shelf life
- Delivery fees, days and lead time
- Wine prices
- Voucher terms
- Family story: founders, home town in Abruzzo, opening year
- Events: capacity, private hire, set menus, minimum spend; business lunch days and price
- Allergens per dish, vegan and gluten-free options
- Legal company name, ICO number, refund policy (privacy and terms pages)
