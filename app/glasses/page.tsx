import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { Section } from "@/components/Section";
import { SUPPORT_EMAIL } from "@/lib/faq";
import { GLASSES_PATH } from "@/lib/glasses";
import { pageMeta } from "@/lib/pageMeta";

export const metadata: Metadata = {
  ...pageMeta("fathom glasses", "The way back to the fathom glasses test app from the Meta AI app.", GLASSES_PATH),
  // Only invited testers need this page.
  robots: { index: false, follow: false },
};

// iOS opens the app instead of this page (app/.well-known). Someone reads it
// only when the app isn't installed or iOS didn't hand the link over.
export default function GlassesPage() {
  return (
    <Section labelledBy="glasses-h">
      <p className="eyebrow">Private test</p>
      <h1 id="glasses-h" className="font-display text-5xl">Go back to fathom glasses</h1>
      <p className="mt-4 max-w-2xl text-lg text-text-secondary">
        This link should have opened the fathom glasses app. Open the app yourself, then try connecting your glasses
        again.
      </p>
      <p className="mt-4 max-w-2xl text-lg text-text-secondary">
        fathom glasses is a test app for people we’ve invited. If you don’t have it, or it still won’t connect, email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <div className="mt-8">
        <Button href="/support" variant="secondary" size="xl">Support</Button>
      </div>
    </Section>
  );
}
