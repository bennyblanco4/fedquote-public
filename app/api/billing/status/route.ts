import { signedInUser } from "../../../../lib/auth";
import { hasPro, isComplimentary, recordSubscription, stripe } from "../../../../lib/billing";
import { loadBilling } from "../../../../lib/store";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await signedInUser(request);
  if (!user) return Response.json({ message: "Sign in first." }, { status: 401 });
  if (isComplimentary(user))
    return Response.json(
      { pro: true, status: "complimentary", trialEnd: null, periodEnd: null, cancelAtPeriodEnd: false, hadTrial: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  let billing = await loadBilling(user.uid);
  // Straight after checkout the webhook may not have landed yet, so ask
  // Stripe directly once.
  if (billing && !billing.subscriptionId && new URL(request.url).searchParams.has("refresh")) {
    const { data } = await stripe().subscriptions.list({
      customer: billing.customerId,
      status: "all",
      limit: 1,
    });
    if (data[0]) {
      await recordSubscription(data[0]);
      billing = await loadBilling(user.uid);
    }
  }
  return Response.json(
    {
      pro: hasPro(billing?.status),
      status: billing?.status ?? null,
      trialEnd: billing?.trialEnd ?? null,
      periodEnd: billing?.periodEnd ?? null,
      cancelAtPeriodEnd: billing?.cancelAtPeriodEnd ?? false,
      hadTrial: Boolean(billing?.subscriptionId),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
