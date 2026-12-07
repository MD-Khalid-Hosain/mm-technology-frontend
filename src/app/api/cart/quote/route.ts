import { getCurrentSession, getSessionToken } from "@/lib/api/account";
import { getCartQuote, sanitizeItems } from "@/lib/api/cart";

/** Priced cart for the mini cart, cart page and checkout: POST { items, promoCode, rewardPoints, shippingMethod }. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return Response.json({ message: "Invalid request." }, { status: 400 });
  }

  const [session, token] = await Promise.all([getCurrentSession(), getSessionToken()]);
  try {
    const quote = await getCartQuote(
      {
        items: sanitizeItems(body.items),
        promoCode: typeof body.promoCode === "string" ? body.promoCode.slice(0, 40) : null,
        rewardPoints: Math.max(0, Math.floor(Number(body.rewardPoints) || 0)),
        shippingMethod: typeof body.shippingMethod === "string" ? body.shippingMethod.slice(0, 40) : null,
      },
      session,
      session ? token : undefined,
    );
    return Response.json(quote, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(error);
    return Response.json({ message: "We couldn't price your cart. Please try again." }, { status: 502 });
  }
}
