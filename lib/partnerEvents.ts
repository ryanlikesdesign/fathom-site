import { after } from "next/server";
import { POSTHOG_HOST } from "@/lib/promo";

/* ================================================================
   Partner link counts. SERVER ONLY.

   A partner code is one shared code with its own link. Each open and
   each redeem tap is also sent to the app's PostHog project, so the
   roadmap dashboard can show them beside what the app reports.

   Counts only: which partner's link, and nothing about who opened it.
   No browser id, no internet address, no person. Without
   PARTNER_POSTHOG_KEY (set in Production only) nothing is sent.
   ================================================================ */

export type PartnerEvent = "partner_link_opened" | "partner_redeem_tapped";

/**
 * Apps fetch a link to draw its preview card, which isn't a person opening
 * it. iMessage names Facebook's and Twitter's bots when it does this.
 */
export function isLinkPreview(userAgent: string | null): boolean {
  return /bot\b|facebookexternalhit|facebot|crawler|spider|preview|^whatsapp|skypeuripreview/i.test(userAgent ?? "");
}

/** Sent after the response, so it can't slow down or break the redeem page. */
export function countPartner(event: PartnerEvent, partner: string | null, userAgent: string | null) {
  const key = process.env.PARTNER_POSTHOG_KEY;
  if (!key || !partner || isLinkPreview(userAgent)) return;
  after(async () => {
    try {
      const res = await fetch(`${POSTHOG_HOST}/i/v0/e/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: key,
          event,
          distinct_id: "fathom-site",
          properties: { partner, $process_person_profile: false, $geoip_disable: true, $ip: null },
        }),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) console.error(`[promo] ${event} count failed: ${res.status}`);
    } catch (err) {
      console.error(`[promo] ${event} count failed:`, err);
    }
  });
}
