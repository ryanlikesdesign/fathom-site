import { redirect } from "next/navigation";
import { countPartner } from "@/lib/partnerEvents";
import { APP_STORE_URL, redeemUrl } from "@/lib/promo";
import { findBySlug, markRedeemClicked, trackQuietly } from "@/lib/promoDb";
import { expiryState } from "@/lib/promoExpiry";

export const dynamic = "force-dynamic";

/**
 * The Redeem button points here rather than straight at Apple, so the tap is
 * recorded server-side: it works with JavaScript off, and it's the closest
 * thing to a redemption signal that exists. Apple exposes no per-code
 * redemption status, so "tapped through to the redeem sheet" is as far as
 * automatic tracking can go; actual redemption is confirmed by a human.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let destination = APP_STORE_URL;
  try {
    const found = await findBySlug(id);
    // Apple refuses an expired code, so that tap goes to the product page
    // instead, and isn't counted as a redemption attempt.
    if (found && !expiryState(found.expiresOn).expired) {
      destination = redeemUrl(found.code);
      await trackQuietly(markRedeemClicked(id), "redeem_clicked");
      countPartner("partner_redeem_tapped", found.partner, request.headers.get("user-agent"));
    }
  } catch (err) {
    // A tracking outage must never strand someone holding a valid code.
    console.error("[promo] redeem lookup failed:", err);
  }

  redirect(destination);
}
