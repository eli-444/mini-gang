import { NextResponse } from "next/server";
import { markOrderCancelled } from "@/lib/checkout";
import { verifyOrderCancellationToken } from "@/lib/order-cancellation";
import { retrieveStripeCheckoutSession } from "@/lib/payments/stripe";
import { checkoutCancelSchema } from "@/lib/validation";

export const runtime = "edge";

export async function POST(request: Request) {
  const parsed = checkoutCancelSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Demande d'annulation invalide." }, { status: 400 });
  }

  const { orderId, cancellationToken, providerSessionId } = parsed.data;
  if (!(await verifyOrderCancellationToken(orderId, cancellationToken))) {
    return NextResponse.json({ error: "Lien d'annulation invalide." }, { status: 403 });
  }

  if (providerSessionId?.startsWith("cs_")) {
    const session = await retrieveStripeCheckoutSession(providerSessionId);
    const sessionOrderId = session.client_reference_id ?? session.metadata?.orderId ?? session.metadata?.order_id;
    if (sessionOrderId !== orderId) {
      return NextResponse.json({ error: "Session de paiement invalide." }, { status: 403 });
    }
    if (session.payment_status === "paid") {
      return NextResponse.json({ error: "Ce paiement est déjà confirmé." }, { status: 409 });
    }
  }

  await markOrderCancelled(orderId);
  return NextResponse.json({ ok: true });
}
