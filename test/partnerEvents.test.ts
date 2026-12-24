// @vitest-environment node
//
// Partner links are counted in the app's PostHog project: which link, never
// who. Nothing is sent for one-time codes, link previews, or without a key.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pending = vi.hoisted(() => [] as Array<() => Promise<void>>);
vi.mock("next/server", () => ({ after: (work: () => Promise<void>) => void pending.push(work) }));

import { countPartner, isLinkPreview } from "@/lib/partnerEvents";

const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const IMESSAGE =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0";
const fetchMock = vi.fn();
const flush = async () => {
  for (const work of pending.splice(0)) await work();
};

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock.mockReset().mockResolvedValue({ ok: true }));
  vi.stubEnv("PARTNER_POSTHOG_KEY", "phc_test");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("partner link counts", () => {
  it("sends the partner and nothing about the visitor", async () => {
    countPartner("partner_link_opened", "sample", SAFARI);
    expect(fetchMock).not.toHaveBeenCalled(); // only after the response
    await flush();
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toEqual({
      api_key: "phc_test",
      event: "partner_link_opened",
      distinct_id: "fathom-site",
      properties: { partner: "sample", $process_person_profile: false, $geoip_disable: true, $ip: null },
    });
  });

  it("sends nothing for a one-time code, a link preview, or without a key", async () => {
    countPartner("partner_link_opened", null, SAFARI);
    countPartner("partner_link_opened", "sample", IMESSAGE);
    vi.stubEnv("PARTNER_POSTHOG_KEY", "");
    countPartner("partner_redeem_tapped", "sample", SAFARI);
    await flush();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never throws when PostHog can't be reached", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error("offline"));
    countPartner("partner_redeem_tapped", "sample", SAFARI);
    await expect(flush()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("tells a preview from a browser", () => {
    expect(isLinkPreview(IMESSAGE)).toBe(true);
    expect(isLinkPreview("WhatsApp/2.23.20.0")).toBe(true);
    expect(isLinkPreview(SAFARI)).toBe(false);
    expect(isLinkPreview(null)).toBe(false);
  });
});
