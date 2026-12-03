import { H2, LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This policy explains what {LEGAL.businessName} collects when you use {LEGAL.brand}, why, and who we share it
        with. We do not sell or rent personal information, and we do not use it for advertising profiles.
      </p>

      <H2>What we collect</H2>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          <strong>What you type:</strong> the recipient&apos;s first name, age, personal details, the occasion, the
          sender name and the message.
        </li>
        <li>
          <strong>Photos you upload (optional):</strong> used to place the photo in Santa&apos;s hands and on the
          closing card. We strip photo metadata such as location before processing.
        </li>
        <li>
          <strong>Payment and email:</strong> payments are handled by Stripe. We never see or store your card number.
          Stripe shares your email address with us so we can send your video.
        </li>
        <li>
          <strong>Technical data:</strong> a random cookie identifying your browser (so you can return to your draft),
          your IP address for rate limiting and fraud prevention, and basic server logs. We also record anonymous
          usage events (pages viewed, buttons clicked, the website that referred you, phone or desktop) in our own
          database to improve the site. We don&apos;t use third-party ad trackers.
        </li>
      </ul>

      <H2>How we use it</H2>
      <p>
        Only to write the message, generate the voice and video, deliver the video and emails about your order, prevent
        abuse, provide support, and meet legal and tax obligations.
      </p>

      <H2>Service providers</H2>
      <p>We share data only with providers that process it on our behalf to run the Service:</p>
      <ul className="list-disc space-y-2 pl-6">
        <li>OpenAI: writing message suggestions and screening text for safety.</li>
        <li>fal.ai and the models it hosts (ElevenLabs voice, Kling video, Google image editing): voice, photo and video generation.</li>
        <li>Stripe: payments and sales tax.</li>
        <li>MongoDB Atlas: our database.</li>
        <li>DigitalOcean: hosting and video storage.</li>
        <li>Resend: sending emails.</li>
      </ul>

      <H2>Children</H2>
      <p>
        The Service is meant for adults buying videos for others, often for children. It is not directed to children
        and we do not knowingly collect information from children. When a parent or guardian enters a child&apos;s
        first name, details or photo, they do so on the child&apos;s behalf, and the information is used only to make
        their video. A parent or guardian can ask us to delete it at any time.
      </p>

      <H2>Sharing your video</H2>
      <p>
        Your video is available at an unlisted link. It is not published or indexed by us, but anyone who has the link
        can watch it.
      </p>

      <H2>Retention and deletion</H2>
      <p>
        We keep order records as long as needed for the purposes above and for tax and accounting. Email{" "}
        <a href={`mailto:${LEGAL.contactEmail}`} className="underline">
          {LEGAL.contactEmail}
        </a>{" "}
        with your video link to have your video, photo and details deleted. Residents of California and other states
        with privacy laws may also request access to or correction of their information; we will respond as those laws
        require.
      </p>

      <H2>Contact</H2>
      <p>
        {LEGAL.businessName}, {LEGAL.address}. Email:{" "}
        <a href={`mailto:${LEGAL.contactEmail}`} className="underline">
          {LEGAL.contactEmail}
        </a>
      </p>
    </LegalPage>
  );
}
