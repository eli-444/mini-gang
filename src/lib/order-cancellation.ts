import { env } from "@/lib/env";

function getCancellationSecret() {
  const secret = env.stripeWebhookSecret ?? env.supabaseServiceRoleKey ?? env.stripeSecretKey;
  if (!secret) throw new Error("Order cancellation is not configured.");
  return secret;
}

async function signOrderId(orderId: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getCancellationSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(orderId));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function createOrderCancellationToken(orderId: string) {
  return signOrderId(orderId);
}

export async function verifyOrderCancellationToken(orderId: string, token: string) {
  const expected = await signOrderId(orderId);
  if (expected.length !== token.length) return false;

  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ token.charCodeAt(index);
  }
  return difference === 0;
}
