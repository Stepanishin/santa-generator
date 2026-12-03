"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CHARACTERS } from "@/lib/config";
import { CharacterImage } from "@/components/CharacterImage";
import { useLang } from "@/components/LangProvider";
import { track } from "@/lib/track";

interface ProjectView {
  id: string;
  status: "draft" | "queued" | "rendering" | "done" | "failed";
  characterId: string;
  recipientName: string;
  videoUrl: string | null;
  recipient?: unknown; // present only for the owner
}

export function Result({ id }: { id: string }) {
  const { t } = useLang();
  const r = t.result;
  const params = useSearchParams();
  const sessionId = params.get("session_id");

  const [confirming, setConfirming] = useState(Boolean(sessionId));
  const [project, setProject] = useState<ProjectView | null>(null);
  const [missing, setMissing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // After Stripe redirects back: fulfil the order (idempotent with the webhook).
  useEffect(() => {
    if (!sessionId) return;
    fetch("/api/checkout/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId }),
    })
      .catch(() => {})
      .finally(() => {
        setConfirming(false);
        window.history.replaceState(null, "", `/v/${id}`);
      });
  }, [sessionId, id]);

  useEffect(() => {
    if (confirming) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const res = await fetch(`/api/projects/${id}`).catch(() => null);
      if (stop) return;
      if (res?.status === 404) return setMissing(true);
      if (res?.ok) {
        const p: ProjectView = await res.json();
        setProject(p);
        if (p.status === "done" || p.status === "failed" || p.status === "draft") return;
      }
      timer = setTimeout(poll, 5000);
    };
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id, confirming, retrying]);

  const character = CHARACTERS.find((c) => c.id === project?.characterId) ?? CHARACTERS[0];
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/v/${id}` : "";

  async function retry() {
    setRetrying(true);
    const res = await fetch(`/api/projects/${id}/render`, { method: "POST" });
    if (res.status === 402) window.location.href = `/create?project=${id}`;
    setRetrying(false);
  }

  async function share() {
    track("video_share");
    const text = r.shareText(project?.recipientName ?? "");
    if (navigator.share) {
      await navigator.share({ title: text, text, url: shareUrl }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    }
  }

  if (missing) {
    return <Shell><p className="text-center text-ink/70">{r.notFound}</p></Shell>;
  }

  if (confirming || !project) {
    return (
      <Shell>
        <Spinner />
        <p className="mt-4 text-center text-ink/70">{confirming ? r.confirming : r.queued}</p>
      </Shell>
    );
  }

  if (project.status === "done" && project.videoUrl) {
    return (
      <Shell>
        <h1 className="text-center font-display text-2xl font-semibold text-pine">{r.done(project.recipientName)}</h1>
        <video
          src={project.videoUrl}
          controls
          playsInline
          onPlay={() => track("video_play", { owner: project.recipient !== undefined })}
          className="mx-auto mt-6 aspect-[9/16] max-h-[70vh] rounded-2xl bg-ink shadow-xl"
        />
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <a href={project.videoUrl} download={`santa-${project.recipientName}.mp4`} onClick={() => track("video_download")} className="btn-primary text-center">
            {r.download}
          </a>
          <button type="button" onClick={share} className="btn-ghost">
            {r.share}
          </button>
          <button
            type="button"
            onClick={async () => {
              track("video_copy_link");
              await navigator.clipboard.writeText(shareUrl);
              setCopied(true);
            }}
            className="btn-ghost"
          >
            {copied ? r.copied : r.copyLink}
          </button>
        </div>
        {project.recipient !== undefined && (
          <Link href="/create" className="mt-6 block text-center text-sm text-berry underline">
            {r.another}
          </Link>
        )}
      </Shell>
    );
  }

  if (project.status === "failed") {
    return (
      <Shell>
        <p className="text-center text-ink/80">{r.failed}</p>
        {project.recipient !== undefined && (
          <button type="button" onClick={retry} disabled={retrying} className="btn-primary mx-auto mt-6 block">
            {r.retry}
          </button>
        )}
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="relative mx-auto w-48 overflow-hidden rounded-2xl">
        <CharacterImage character={character} className="aspect-[3/4] w-full animate-pulse" />
      </div>
      <h1 className="mt-6 text-center font-display text-2xl font-semibold text-pine">
        {project.status === "draft" ? r.queued : r.rendering}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-center text-sm text-ink/60">{r.renderingHint}</p>
      <Spinner />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-3xl border border-line bg-snow p-6 shadow-sm sm:p-10">{children}</div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="mx-auto mt-6 h-8 w-8 animate-spin rounded-full border-4 border-line border-t-berry" aria-hidden />
  );
}
