import { Suspense } from "react";
import { Wizard } from "./Wizard";

export const metadata = { title: "Create your Santa video" };

export default function CreatePage() {
  return (
    <main>
      <Suspense>
        <Wizard />
      </Suspense>
    </main>
  );
}
