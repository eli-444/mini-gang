import Link from "next/link";
import { markOrderCancelled } from "@/lib/checkout";
import { verifyOrderCancellationToken } from "@/lib/order-cancellation";

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const orderId = Array.isArray(params.order_id) ? params.order_id[0] : params.order_id;
  const cancellationToken = Array.isArray(params.cancel_token) ? params.cancel_token[0] : params.cancel_token;
  let cancellationConfirmed = false;

  if (orderId && cancellationToken && (await verifyOrderCancellationToken(orderId, cancellationToken))) {
    await markOrderCancelled(orderId);
    cancellationConfirmed = true;
  }

  return (
    <section className="mx-auto max-w-xl space-y-4 rounded-3xl border border-black/10 bg-white p-8 text-center">
      <h1 className="font-display text-3xl font-black">
        Paiement <span className="text-[var(--mg-pop-rose)]">annule</span>
      </h1>
      <p className="text-sm font-bold text-[var(--mg-ink)]/70">
        {cancellationConfirmed ? "La commande a été annulée et les articles ont été libérés. " : "Le paiement n'a pas été finalisé. "}
        Votre panier est <span className="text-[var(--mg-pop-sun)]">conservé</span>, vous pouvez réessayer quand vous voulez.
      </p>
      <Link href="/panier" className="inline-flex rounded-full border border-black/20 px-5 py-2 text-sm font-semibold">
        Retour au panier
      </Link>
    </section>
  );
}
