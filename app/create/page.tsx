import { Suspense } from "react";
import { Urgency } from "@/components/Urgency";
import { Wizard } from "./Wizard";

export const metadata = {
  title: "Create Your Personalized Santa Video",
  description: "Enter their name and a few details, add a photo, pick Santa and his voice. AI writes the message, you approve it. $4.99, delivered by email.",
  alternates: { canonical: "/create" },
};

export default function CreatePage() {
  return (
    <main>
      <Urgency />
      <Suspense>
        <Wizard />
      </Suspense>
    </main>
  );
}
