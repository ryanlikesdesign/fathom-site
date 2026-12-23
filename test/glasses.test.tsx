import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/.well-known/apple-app-site-association/route";
import GlassesPage, { metadata } from "@/app/glasses/page";
import { axe } from "./helpers/axe";
import { marketingViolations } from "./helpers/copy-rules";

describe("the way back to fathom glasses", () => {
  it("serves Apple's association file as JSON, for /glasses and the glasses app only", async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({
      applinks: {
        details: [
          {
            appIDs: ["GKXRY7KT8D.com.ryanhiggins.Fathom.glasses"],
            components: [{ "/": "/glasses" }, { "/": "/glasses/*" }],
          },
        ],
      },
    });
  });

  it("stays out of search", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("is accessible and follows the copy rules", async () => {
    const { container } = render(<GlassesPage />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
    for (const el of container.querySelectorAll("h1, p")) {
      expect(marketingViolations(el.textContent ?? "")).toEqual([]);
    }
  });
});
