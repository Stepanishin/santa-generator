import { H2, LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Refund Policy" };

export default function Refunds() {
  return (
    <LegalPage title="Refund Policy">
      <p>We want every Santa video to be magical. Here is what happens if something goes wrong.</p>

      <H2>The video didn&apos;t generate</H2>
      <p>
        Open your video page and tap &ldquo;Re-render for free&rdquo;. If it still fails, email us and we will fix it or
        give you a full refund.
      </p>

      <H2>The video has a technical problem</H2>
      <p>
        If the video has no sound, is cut off, the wrong name is spoken because of our error, or the photo is badly
        distorted, email us within 14 days with your video link. We will re-make it or refund you in full.
      </p>

      <H2>Changed your mind</H2>
      <p>
        Each video is made to order and costs us money to generate, so we can&apos;t refund a video that was delivered
        as ordered. If you notice a typo you entered yourself, contact us: we are happy to help where we can.
      </p>

      <H2>How refunds work</H2>
      <p>
        Refunds go back to your original payment method through Stripe and usually appear within 5 to 10 business days.
        Contact:{" "}
        <a href={`mailto:${LEGAL.contactEmail}`} className="underline">
          {LEGAL.contactEmail}
        </a>
        .
      </p>
    </LegalPage>
  );
}
