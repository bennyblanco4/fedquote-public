import { signedInUser } from "../../../../lib/auth";
import { hasPro, isComplimentary, proPrice, stripe, TRIAL_DAYS } from "../../../../lib/billing";
import { loadBilling, saveCustomer } from "../../../../lib/store";

export const runtime = "nodejs";

// Starts Stripe Checkout for Pro. The card is always collected, and once the
// trial ends Stripe charges it automatically unless the user cancelled.
export async function POST(request: Request) {
  const user = await signedInUser(request);
  if (!user) return Response.json({ message: "Sign in first." }, { status: 401 });
  const site = process.env.SITE_URL || new URL(request.url).origin;
  try {
    const billing = await loadBilling(user.uid);
    if (isComplimentary(user) || hasPro(billing?.status)) return Response.json({ url: `${site}/account` });

    let customerId = billing?.customerId;
    if (!customerId) {
      const customer = await stripe().customers.create({
        email: user.email || undefined,
        metadata: { uid: user.uid },
      });
      customerId = customer.id;
      await saveCustomer(user.uid, customerId);
    }

    // One free trial per account: anyone who has had a subscription pays
    // from day one.
    const trial = !billing?.subscriptionId;
    const price = await proPrice();
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.uid,
      integration_identifier: "fedquote_pro_trial_qkvmzrta",
      line_items: [{ price: price.id, quantity: 1 }],
      payment_method_collection: "always",
      subscription_data: {
        metadata: { uid: user.uid },
        ...(trial && {
          trial_period_days: TRIAL_DAYS,
          trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
        }),
      },
      success_url: `${site}/account?checkout=done`,
      cancel_url: `${site}/pricing`,
    });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("checkout", error);
    return Response.json({ message: "Could not start checkout. Try again." }, { status: 500 });
  }
}
