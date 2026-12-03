import type { Metadata } from "next";
import { Suspense } from "react";
import { Result } from "./Result";

export const metadata: Metadata = {
  title: "A video message from Santa",
  description: "Santa recorded a special Christmas message. Tap to watch!",
  // Customer videos are private: never index them.
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main>
      <Suspense>
        <Result id={id} />
      </Suspense>
    </main>
  );
}
