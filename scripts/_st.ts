import { config } from "dotenv";
config({ path: ".env.local" });
(async () => {
  const { collections } = await import("../lib/db");
  const { projects, payments } = await collections();
  const p = await projects.findOne({ _id: process.argv[2] });
  if (!p) return console.log("not found"), process.exit(0);
  console.log({ status: p.status, paid: !!p.paidAt, email: p.email ? "set" : "none", photo: !!p.photoUrl, composed: !!p.composedImage,
    fal: !!p.falRequestId, raw: !!p.rawVideoUrl, video: p.videoUrl?.slice(0, 70), readyEmail: p.readyEmailAt ?? null, error: p.error ?? null,
    created: p.createdAt, updated: p.updatedAt, scriptLen: p.script.length });
  console.log("payment rows:", await payments.countDocuments({ projectId: p._id }));
  process.exit(0);
})();
