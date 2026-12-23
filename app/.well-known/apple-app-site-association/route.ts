import { GLASSES_PATH } from "@/lib/glasses";

/**
 * Apple's association file: it lets /glasses open the fathom glasses test
 * app when the Meta AI app sends someone back to it. Apple reads it from
 * www only (the bare domain redirects, and Apple doesn't follow redirects).
 * Every other page stays in the browser. The App Store app isn't listed.
 */
export const dynamic = "force-static";

const GLASSES_APP_ID = "GKXRY7KT8D.com.ryanhiggins.Fathom.glasses";

export function GET() {
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [GLASSES_APP_ID],
          components: [{ "/": GLASSES_PATH }, { "/": `${GLASSES_PATH}/*` }],
        },
      ],
    },
  });
}
