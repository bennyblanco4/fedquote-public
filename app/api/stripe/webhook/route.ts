import type Stripe from "stripe";
import { recordSubscription, stripe } from "../../../../lib/billing";

export const runtime = "nodejs";

// Keeps the billing table in step with Stripe. Register this URL in the
// Stripe dashboard with the events below and put its signing secret in
// STRIPE_WEBHOOK_SECRET.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Missing signature.", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Bad signature.", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const sub = event.data.object.subscription;
      if (sub) await recordSubscription(await stripe().subscriptions.retrieve(typeof sub === "string" ? sub : sub.id));
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      // Events can arrive out of order, so re-read the current state.
      await recordSubscription(await stripe().subscriptions.retrieve(event.data.object.id));
      break;
  }
  return Response.json({ received: true });
}
