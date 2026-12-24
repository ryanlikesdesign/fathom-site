import { cache } from "react";
import { findBySlug, type CodeDetail } from "@/lib/promoDb";
import { expiryState } from "@/lib/promoExpiry";

/**
 * A redeem link's code, as the page (app/promo/r/[id]/page.tsx), its
 * metadata and its preview card's alt (app/promo/r/[id]/opengraph-image.tsx)
 * all need it.
 *
 * Never let a database hiccup turn into a 500 for someone holding a code,
 * but distinguish the two failures. "Missing" means the link really is
 * dead; an error on our side must not be reported to the recipient as a
 * dead code, or a misconfiguration reads to them as a canceled trial.
 *
 * "Expired" is a real code past its last day. Apple refuses it, so nothing
 * may offer it as a trial any more.
 */
export type Lookup =
  | { state: "found"; code: CodeDetail }
  | { state: "expired"; code: CodeDetail }
  | { state: "missing" }
  | { state: "unavailable" };

/** One lookup per request: React's cache shares it between the page, its metadata and the card's alt. */
export const lookupCode = cache(async (slug: string): Promise<Lookup> => {
  try {
    const found = await findBySlug(slug);
    if (!found) return { state: "missing" };
    return { state: expiryState(found.expiresOn).expired ? "expired" : "found", code: found };
  } catch (err) {
    console.error("[promo] redeem lookup failed:", err);
    return { state: "unavailable" };
  }
});
