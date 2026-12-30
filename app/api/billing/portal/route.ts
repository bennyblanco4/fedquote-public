import { signedInUser } from "../../../../lib/auth";
import { stripe } from "../../../../lib/billing";
import { loadBilling } from "../../../../lib/store";

export const runtime = "nodejs";

// Stripe's customer portal: cancel, change card, download invoices.
// ?flow=cancel or ?flow=card opens it straight on that screen.
export async function POST(request: Request) {
  const user = await signedInUser(request);
  if (!user) return Response.json({ message: "Sign in first." }, { status: 401 });
  const billing = await loadBilling(user.uid);
  if (!billing) return Response.json({ message: "No billing account yet." }, { status: 404 });
  const site = process.env.SITE_URL || new URL(request.url).origin;
  try {
    const flow = new URL(request.url).searchParams.get("flow");
    const returnUrl = `${site}/account`;
    const after = { type: "redirect" as const, redirect: { return_url: returnUrl } };
    const session = await stripe().billingPortal.sessions.create({
      customer: billing.customerId,
      return_url: returnUrl,
      ...(flow === "cancel" && billing.subscriptionId
        ? {
            flow_data: {
              type: "subscription_cancel" as const,
              subscription_cancel: { subscription: billing.subscriptionId },
              after_completion: after,
            },
          }
        : flow === "card"
          ? { flow_data: { type: "payment_method_update" as const, after_completion: after } }
          : {}),
    });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("portal", error);
    return Response.json({ message: "Could not open billing. Try again." }, { status: 500 });
  }
}
