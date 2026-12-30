// Creates the FedQuote Pro product, its $49/month price and the customer
// portal settings in the Stripe account that STRIPE_SECRET_KEY belongs to.
// Safe to run again: it reuses what already exists.
//
//   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs
import Stripe from "stripe";

const LOOKUP_KEY = "fedquote_pro_monthly";
// Software as a service, business use. Stripe needs a tax code on the product
// when Managed Payments handles sales tax.
const TAX_CODE = "txcd_10103001";
const key = process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("Set STRIPE_SECRET_KEY.");
const stripe = new Stripe(key);

let [price] = (await stripe.prices.list({ lookup_keys: [LOOKUP_KEY], active: true })).data;
if (!price) {
  const product = await stripe.products.create({
    name: "FedQuote Pro",
    description: "Unlimited DIBBS navigation.",
    tax_code: TAX_CODE,
  });
  price = await stripe.prices.create({
    product: product.id,
    currency: "usd",
    unit_amount: 4900,
    recurring: { interval: "month" },
    lookup_key: LOOKUP_KEY,
  });
}
const productId = typeof price.product === "string" ? price.product : price.product.id;
await stripe.products.update(productId, { tax_code: TAX_CODE });
console.log(`Price ${price.id}: $${price.unit_amount / 100}/${price.recurring.interval}`);

// The portal is where people cancel. Cancelling keeps Pro until the end of
// the period already paid for, or until the trial ends, with no charge.
const settings = {
  business_profile: {
    headline: "Manage your FedQuote Pro subscription",
    privacy_policy_url: "https://fedquote.com/privacy",
  },
  features: {
    subscription_cancel: {
      enabled: true,
      mode: "at_period_end",
      cancellation_reason: {
        enabled: true,
        options: ["too_expensive", "missing_features", "unused", "switched_service", "other"],
      },
    },
    payment_method_update: { enabled: true },
    invoice_history: { enabled: true },
    customer_update: { enabled: true, allowed_updates: ["email", "address"] },
  },
};
const [portal] = (await stripe.billingPortal.configurations.list({ is_default: true })).data;
const saved = portal
  ? await stripe.billingPortal.configurations.update(portal.id, settings)
  : await stripe.billingPortal.configurations.create(settings);
console.log(`Portal ${saved.id} ready (${saved.livemode ? "live" : "test"} mode)`);
