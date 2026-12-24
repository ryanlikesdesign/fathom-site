// @vitest-environment node
//
// The Redeem button's route: a live code goes to Apple's redeem sheet and is
// counted; an expired one goes to the product page and isn't.
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ findBySlug: vi.fn(), markRedeemClicked: vi.fn() }));
vi.mock("@/lib/promoDb", () => ({ ...db, trackQuietly: async (work: Promise<unknown>) => void (await work) }));
// The real redirect() throws to end the request; the target is what matters.
const countPartner = vi.hoisted(() => vi.fn());
vi.mock("@/lib/partnerEvents", () => ({ countPartner }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

import { GET } from "@/app/promo/r/[id]/redeem/route";
import { APP_STORE_URL, redeemUrl } from "@/lib/promo";

const tap = () =>
  GET(new Request("https://www.fathomvision.app/promo/r/abc/redeem"), { params: Promise.resolve({ id: "abc" }) });
const code = (expiresOn: string | null) => ({ code: "A1B2C3", slug: "abc", expiresOn, partner: "abc" });

beforeEach(() => vi.clearAllMocks());

describe("the redeem route", () => {
  it.each(["2999-01-01", null])("sends a live code (expires %s) to Apple and counts the tap", async (expiresOn) => {
    db.findBySlug.mockResolvedValue(code(expiresOn));
    await expect(tap()).rejects.toThrow(`redirect:${redeemUrl("A1B2C3")}`);
    expect(db.markRedeemClicked).toHaveBeenCalledWith("abc");
    expect(countPartner).toHaveBeenCalledWith("partner_redeem_tapped", "abc", null);
  });

  it("sends an expired code to the App Store page without counting it", async () => {
    db.findBySlug.mockResolvedValue(code("2020-01-01"));
    await expect(tap()).rejects.toThrow(`redirect:${APP_STORE_URL}`);
    expect(db.markRedeemClicked).not.toHaveBeenCalled();
    expect(countPartner).not.toHaveBeenCalled();
  });
});
