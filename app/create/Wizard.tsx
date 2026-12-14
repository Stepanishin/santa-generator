"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CHARACTERS,
  ENABLED_LANGS,
  LANG_NAMES,
  MAX_SCRIPT_CHARS,
  MIN_SCRIPT_CHARS,
  OCCASIONS,
  PHOTO_KINDS,
  PRICE_CENTS,
  RECIPIENT_KINDS,
  TONES,
  VOICES,
  type CharacterId,
  type Lang,
  type Occasion,
  type RecipientKind,
  type Tone,
} from "@/lib/config";
import { CharacterImage } from "@/components/CharacterImage";
import { useLang } from "@/components/LangProvider";
import { track } from "@/lib/track";
import { availableDeliveries, type DeliverOn } from "@/lib/christmas";

interface Draft {
  lang: Lang;
  name: string;
  kind: RecipientKind;
  age: string;
  details: string;
  fromName: string;
  occasion: Occasion;
  characterId: CharacterId;
  voiceId: string;
  tone: Tone;
  script: string;
  giftOn: boolean;
  giftEmail: string;
  giftDeliverOn: DeliverOn;
}

const STORAGE_KEY = "sv_draft_v1";

function usd(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function loadDraft(fallbackLang: Lang): Draft {
  const base: Draft = {
    lang: fallbackLang,
    name: "",
    kind: "child",
    age: "",
    details: "",
    fromName: "",
    occasion: "general",
    characterId: "classic",
    voiceId: "Bill",
    tone: "magical",
    script: "",
    giftOn: false,
    giftEmail: "",
    giftDeliverOn: "now",
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {
    // storage blocked: start fresh
  }
  return base;
}

export function Wizard() {
  const { t, lang } = useLang();
  const w = t.wizard;
  const router = useRouter();
  const params = useSearchParams();

  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [variants, setVariants] = useState<{ title: string; script: string }[]>([]);
  const [busy, setBusy] = useState<null | "script" | "audio" | "buy">(null);
  /** Set when paying from the Instagram/Facebook in-app browser: offer Apple/Google Pay in the real browser. */
  const [payChoice, setPayChoice] = useState<null | { url: string; wallet: string; walletHref: string }>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  // Photo: a picked file waits in the browser until the project exists, then uploads.
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [serverPhoto, setServerPhoto] = useState<string | null>(null);

  // Load draft (or the project the visitor came back to from a cancelled checkout).
  useEffect(() => {
    const draft = loadDraft(lang);
    const qName = params.get("name")?.trim().slice(0, 40);
    if (qName) draft.name = qName;
    const qKind = params.get("kind");
    const qOccasion = params.get("occasion");
    if (qKind && (RECIPIENT_KINDS as readonly string[]).includes(qKind)) draft.kind = qKind as RecipientKind;
    if (qOccasion && (OCCASIONS as readonly string[]).includes(qOccasion)) draft.occasion = qOccasion as Occasion;
    const resumeId = params.get("project");
    if (!resumeId) {
      setD(draft);
      return;
    }
    fetch(`/api/projects/${resumeId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => {
        if (p?.recipient) {
          setProjectId(p.id);
          setAudioUrl(p.audioUrl);
          setServerPhoto(p.photoUrl);
          setPhotoPreview(p.photoUrl);
          setD({
            lang: p.lang,
            name: p.recipient.name,
            kind: p.recipient.kind,
            age: p.recipient.age ? String(p.recipient.age) : "",
            details: p.recipient.details,
            fromName: p.recipient.fromName,
            occasion: p.recipient.occasion ?? "general",
            characterId: p.characterId,
            voiceId: p.voiceId,
            tone: p.tone,
            script: p.script,
            giftOn: Boolean(p.gift),
            giftEmail: p.gift?.email ?? "",
            giftDeliverOn: p.gift?.deliverOn ?? "now",
          });
          setStep(4);
        } else setD(draft);
      })
      .catch(() => setD(draft));
  }, [params, lang]);

  useEffect(() => {
    if (!d) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
    } catch {
      // ignore
    }
  }, [d]);

  const STEP_NAMES = ["who", "santa", "voice", "message", "create"];
  useEffect(() => {
    track("wizard_step", { step: step + 1, name: STEP_NAMES[step] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const character = useMemo(() => CHARACTERS.find((c) => c.id === d?.characterId) ?? CHARACTERS[0], [d]);
  const voices = VOICES.filter((v) => v.persona === character.persona);

  if (!d) return <div className="p-10 text-center text-ink/60">…</div>;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((prev) => (prev ? { ...prev, [k]: v } : prev));
    if (k === "script" || k === "voiceId" || k === "lang") setAudioUrl(null);
  };

  const recipient = {
    name: d.name.trim(),
    kind: d.kind,
    age: d.age ? Number(d.age) : undefined,
    details: d.details.trim(),
    fromName: d.fromName.trim(),
    occasion: d.occasion,
  };
  const photoAllowed = PHOTO_KINDS.includes(d.kind);
  const hasPhoto = photoAllowed && Boolean(photoPreview);

  function pickPhoto(file: File | undefined) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !/^image\//.test(file.type || "image/")) {
      setError(w.who.photoBad);
      return;
    }
    setError(null);
    track("photo_add");
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
  }

  function showError(status: number) {
    setError(status === 429 ? t.errors.limit : status === 422 ? t.errors.content : t.errors.generic);
  }

  async function generate() {
    setBusy("script");
    setError(null);
    try {
      const res = await fetch("/api/script", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang: d!.lang, characterId: d!.characterId, tone: d!.tone, recipient, hasPhoto }),
      });
      if (!res.ok) return showError(res.status);
      const { variants } = await res.json();
      track("script_generate", { tone: d!.tone, occasion: d!.occasion, kind: d!.kind });
      setVariants(variants);
      if (!d!.script && variants[0]) set("script", variants[0].script);
    } catch {
      setError(t.errors.generic);
    } finally {
      setBusy(null);
    }
  }

  /** Creates or updates the server-side project, then syncs the photo. */
  async function save(): Promise<string | null> {
    const id = await saveProject();
    if (!id) return null;
    if (photoFile && hasPhoto) {
      const form = new FormData();
      form.append("photo", photoFile);
      const res = await fetch(`/api/projects/${id}/photo`, { method: "POST", body: form });
      if (!res.ok) return (setError(res.status === 400 ? w.who.photoBad : t.errors.generic), null);
      const { photoUrl } = await res.json();
      setServerPhoto(photoUrl);
      setPhotoFile(null);
    } else if (!hasPhoto && serverPhoto) {
      await fetch(`/api/projects/${id}/photo`, { method: "DELETE" });
      setServerPhoto(null);
    }
    return id;
  }

  async function saveProject(): Promise<string | null> {
    const body = JSON.stringify({
      lang: d!.lang,
      characterId: d!.characterId,
      voiceId: d!.voiceId,
      tone: d!.tone,
      script: d!.script.trim(),
      recipient,
      gift: d!.giftOn ? { email: d!.giftEmail.trim(), deliverOn: d!.giftDeliverOn } : null,
    });
    const res = await fetch(projectId ? `/api/projects/${projectId}` : "/api/projects", {
      method: projectId ? "PUT" : "POST",
      headers: { "content-type": "application/json" },
      body,
    });
    if (res.status === 404 || res.status === 409) {
      // project was already rendered or belongs to another browser: start a new one
      setProjectId(null);
      setServerPhoto(null);
      const retry = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body });
      if (!retry.ok) return (showError(retry.status), null);
      const p = await retry.json();
      setProjectId(p.id);
      return p.id;
    }
    if (!res.ok) return (showError(res.status), null);
    const p = await res.json();
    setProjectId(p.id);
    return p.id;
  }

  async function listen() {
    setBusy("audio");
    setError(null);
    try {
      const id = await save();
      if (!id) return;
      const res = await fetch(`/api/projects/${id}/audio`, { method: "POST" });
      if (!res.ok) return showError(res.status);
      setAudioUrl((await res.json()).audioUrl);
      track("audio_preview", { voice: d!.voiceId, character: d!.characterId });
    } catch {
      setError(t.errors.generic);
    } finally {
      setBusy(null);
    }
  }

  async function checkout() {
    track("checkout_click", { character: d!.characterId, photo: hasPhoto, kind: d!.kind, occasion: d!.occasion, scriptLen: d!.script.trim().length, gift: d!.giftOn ? d!.giftDeliverOn : "no" });
    setBusy("buy");
    setError(null);
    try {
      const id = await save();
      if (!id) return;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projectId: id }),
      });
      if (res.status === 409) return router.push(`/v/${id}`); // already paid
      if (!res.ok) return showError(res.status);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      const { url, id: sessionId } = (await res.json()) as { url: string; id: string };
      const ua = navigator.userAgent;
      if (/Instagram|FBAN|FBAV|FB_IAB/i.test(ua) && sessionId) {
        const host = window.location.host;
        const ios = /iPhone|iPad|iPod/i.test(ua);
        const walletHref = ios
          ? `x-safari-https://${host}/pay/${sessionId}`
          : `intent://${host}/pay/${sessionId}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
        track("inapp_pay_choice", { ios });
        setPayChoice({ url, wallet: ios ? "Apple Pay" : "Google Pay", walletHref });
        return;
      }
      window.location.href = url;
    } catch {
      setError(t.errors.generic);
    } finally {
      setBusy(null);
    }
  }

  const scriptLen = d.script.trim().length;
  const canNext = [
    recipient.name.length > 0,
    true,
    Boolean(d.voiceId),
    scriptLen >= MIN_SCRIPT_CHARS && scriptLen <= MAX_SCRIPT_CHARS,
    true,
  ][step];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <ol className="mb-8 flex items-center gap-2 text-xs sm:text-sm">
        {w.steps.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <button
              type="button"
              disabled={i > step}
              onClick={() => setStep(i)}
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-semibold ${
                i <= step ? "bg-berry text-cream" : "bg-line text-ink/50"
              }`}
            >
              {i + 1}
            </button>
            <span className={`hidden sm:inline ${i === step ? "font-semibold" : "text-ink/60"}`}>{label}</span>
          </li>
        ))}
      </ol>

      <section className="rounded-3xl border border-line bg-snow p-5 shadow-sm sm:p-8">
        {step === 0 && (
          <div className="space-y-5">
            <h1 className="font-display text-2xl font-semibold text-pine">{w.who.title}</h1>
            <Field label={w.who.name}>
              <input
                value={d.name}
                maxLength={40}
                onChange={(e) => set("name", e.target.value)}
                placeholder={w.who.namePh}
                className="input"
                autoFocus
              />
            </Field>
            <Field label={w.who.kind}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RECIPIENT_KINDS.map((k) => (
                  <Chip key={k} active={d.kind === k} onClick={() => set("kind", k)}>
                    {w.who.kinds[k]}
                  </Chip>
                ))}
              </div>
            </Field>
            {(d.kind === "child" || d.kind === "adult") && (
              <Field label={w.who.age}>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={d.age}
                  onChange={(e) => set("age", e.target.value)}
                  className="input w-32"
                />
              </Field>
            )}
            <Field label={w.who.details}>
              <textarea
                value={d.details}
                maxLength={600}
                rows={4}
                onChange={(e) => set("details", e.target.value)}
                placeholder={w.who.detailsPh}
                className="input"
              />
            </Field>
            <Field label={w.who.occasion}>
              <div className="flex flex-wrap gap-2">
                {OCCASIONS.map((o) => (
                  <Chip key={o} active={d.occasion === o} onClick={() => set("occasion", o)}>
                    {w.who.occasions[o]}
                  </Chip>
                ))}
              </div>
            </Field>
            {photoAllowed && (
              <div>
                <span className="mb-1.5 block text-sm font-medium">{w.who.photo}</span>
                <div className="flex items-center gap-4">
                  {photoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                    <img src={photoPreview} alt="" className="h-20 w-20 rounded-full border-4 border-gold object-cover" />
                  ) : (
                    <div className="grid h-20 w-20 place-items-center rounded-full border-2 border-dashed border-line text-2xl text-ink/30">
                      +
                    </div>
                  )}
                  <div className="flex gap-2">
                    <label className="btn-ghost cursor-pointer">
                      {w.who.photoAdd}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                        className="sr-only"
                        onChange={(e) => pickPhoto(e.target.files?.[0])}
                      />
                    </label>
                    {photoPreview && (
                      <button type="button" onClick={removePhoto} className="btn-ghost">
                        {w.who.photoRemove}
                      </button>
                    )}
                  </div>
                </div>
                <span className="mt-1 block text-xs text-ink/50">{w.who.photoHint}</span>
              </div>
            )}
            <Field label={w.who.from}>
              <input
                value={d.fromName}
                maxLength={40}
                onChange={(e) => set("fromName", e.target.value)}
                placeholder={w.who.fromPh}
                className="input"
              />
            </Field>
            {ENABLED_LANGS.length > 1 && (
              <Field label={w.who.language} hint={w.who.languageHint}>
                <select value={d.lang} onChange={(e) => set("lang", e.target.value as Lang)} className="input">
                  {ENABLED_LANGS.map((l) => (
                    <option key={l} value={l}>
                      {LANG_NAMES[l]}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        )}

        {step === 1 && (
          <div>
            <h1 className="font-display text-2xl font-semibold text-pine">{w.look.title}</h1>
            <p className="mt-1 text-ink/60">{w.look.subtitle}</p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {CHARACTERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    set("characterId", c.id);
                    if (c.persona !== character.persona) set("voiceId", c.defaultVoice);
                  }}
                  className={`overflow-hidden rounded-2xl border-2 text-left transition ${
                    d.characterId === c.id ? "border-berry shadow-lg" : "border-line hover:border-ink/30"
                  }`}
                >
                  <CharacterImage character={c} className="aspect-[3/4] w-full" />
                  <div className="px-3 py-2 text-sm font-medium">{c.name}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h1 className="font-display text-2xl font-semibold text-pine">{w.voice.title}</h1>
            <p className="mt-1 text-ink/60">{w.voice.subtitle}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {voices.map((v) => (
                <VoiceCard
                  key={v.id}
                  id={v.id}
                  label={v.label}
                  description={v.description}
                  active={d.voiceId === v.id}
                  onSelect={() => set("voiceId", v.id)}
                  playLabel={w.voice.play}
                  stopLabel={w.voice.stop}
                  noSampleLabel={w.voice.noSample}
                />
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h1 className="font-display text-2xl font-semibold text-pine">{w.message.title}</h1>
            <Field label={w.message.tone}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TONES.map((tone) => (
                  <Chip key={tone} active={d.tone === tone} onClick={() => set("tone", tone)}>
                    {w.message.tones[tone]}
                  </Chip>
                ))}
              </div>
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={generate} disabled={busy !== null} className="btn-primary">
                {busy === "script" ? w.message.generating : variants.length ? w.message.regenerate : w.message.generate}
              </button>
              <span className="text-sm text-ink/60">{w.message.writeOwn}</span>
            </div>
            {variants.length > 0 && (
              <div className="grid gap-3">
                {variants.map((v, i) => (
                  <div
                    key={i}
                    className={`rounded-2xl border p-4 ${
                      d.script.trim() === v.script ? "border-berry bg-berry/5" : "border-line"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{v.title}</span>
                      <button type="button" onClick={() => { set("script", v.script); track("script_pick", { index: i }); }} className="btn-ghost">
                        {w.message.pick}
                      </button>
                    </div>
                    <p className="mt-2 text-sm whitespace-pre-line text-ink/80">{v.script}</p>
                  </div>
                ))}
              </div>
            )}
            <Field label={w.message.editor}>
              <textarea
                value={d.script}
                maxLength={MAX_SCRIPT_CHARS}
                rows={7}
                onChange={(e) => set("script", e.target.value)}
                placeholder={w.message.editorPh}
                className="input"
              />
              <div className="mt-1 flex justify-between text-xs text-ink/60">
                <span>{scriptLen > 0 && scriptLen < MIN_SCRIPT_CHARS ? w.message.tooShort : ""}</span>
                <span>{w.message.chars(scriptLen, MAX_SCRIPT_CHARS)}</span>
              </div>
            </Field>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-semibold text-pine">{w.preview.title}</h1>
            <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
              <CharacterImage character={character} className="aspect-[3/4] w-full rounded-2xl" />
              <div>
                <div className="text-sm text-ink/60">{w.preview.summary}</div>
                <div className="flex items-center gap-2 font-semibold">
                  {character.name} → {recipient.name}
                  {hasPhoto && photoPreview && (
                    // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                    <img src={photoPreview} alt="" className="h-8 w-8 rounded-full border-2 border-gold object-cover" />
                  )}
                </div>
                <p className="mt-2 line-clamp-6 text-sm whitespace-pre-line text-ink/80">{d.script}</p>
                <div className="mt-4">
                  {audioUrl ? (
                    <audio src={audioUrl} controls autoPlay className="w-full" />
                  ) : (
                    <button type="button" onClick={listen} disabled={busy !== null} className="btn-ghost">
                      {busy === "audio" ? w.preview.listening : `▶ ${w.preview.listen}`}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-line p-5">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={d.giftOn}
                  onChange={(e) => set("giftOn", e.target.checked)}
                  className="mt-1 h-5 w-5 accent-berry"
                />
                <span>
                  <span className="font-semibold">🎁 It&apos;s a gift</span>
                  <span className="block text-sm text-ink/60">
                    We&apos;ll also email the video to them, now or on a magical morning. Perfect for grandkids, nieces and nephews.
                  </span>
                </span>
              </label>
              {d.giftOn && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    type="email"
                    value={d.giftEmail}
                    onChange={(e) => set("giftEmail", e.target.value)}
                    placeholder="Their parent's email"
                    className="input"
                  />
                  <select
                    value={d.giftDeliverOn}
                    onChange={(e) => set("giftDeliverOn", e.target.value as DeliverOn)}
                    className="input"
                  >
                    {availableDeliveries().map((o) => (
                      <option key={o} value={o}>
                        {o === "now" ? "As soon as it's ready" : o === "dec24" ? "Christmas Eve morning (Dec 24)" : "Christmas morning (Dec 25)"}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-ink/50 sm:col-span-2">You get the video first by email, either way.</p>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-pine/5 p-5">
              <div className="text-sm font-medium">{w.preview.includes}</div>
              <ul className="mt-2 space-y-1 text-sm">
                {t.pricing.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-berry" aria-hidden>
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={checkout}
                disabled={busy !== null || (d.giftOn && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.giftEmail.trim()))}
                className="btn-primary mt-5 w-full py-4 text-lg"
              >
                {w.preview.buy(usd(PRICE_CENTS))}
              </button>
              {payChoice && (
                <div className="mt-4 rounded-2xl border-2 border-gold/60 bg-cream p-4 text-center">
                  <a
                    href={payChoice.walletHref}
                    onClick={() => track("cta_click", { name: "inapp_pay_wallet" })}
                    className="btn-primary block w-full py-4 text-lg"
                  >
                    Pay with {payChoice.wallet} →
                  </a>
                  <p className="mt-1 text-xs text-ink/60">Opens {payChoice.wallet === "Apple Pay" ? "Safari" : "Chrome"} · one tap, no typing</p>
                  <a
                    href={payChoice.url}
                    onClick={() => track("cta_click", { name: "inapp_pay_card" })}
                    className="mt-3 block w-full rounded-full border-2 border-ink/20 py-3 font-semibold text-ink"
                  >
                    Pay with card here
                  </a>
                  <p className="mt-2 text-xs text-ink/50">If nothing opens: tap ⋯ at the top → Open in external browser.</p>
                </div>
              )}
              <p className="mt-2 text-center text-xs text-ink/50">{w.preview.secure}</p>
              <p className="mt-1 text-center text-xs text-ink/50">
                {t.legal.consentPrefix}{" "}
                <a href="/terms" target="_blank" className="underline">{t.legal.terms}</a> {t.legal.consentAnd}{" "}
                <a href="/refunds" target="_blank" className="underline">{t.legal.refunds}</a>.
              </p>
            </div>
          </div>
        )}

        {error && <p className="mt-5 rounded-xl bg-berry/10 px-4 py-3 text-sm text-berry-dark">{error}</p>}

        <div className="mt-8 flex justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className={`btn-ghost ${step === 0 ? "invisible" : ""}`}
          >
            ← {w.back}
          </button>
          {step < 4 && (
            <button
              type="button"
              disabled={!canNext}
              onClick={() => {
                setError(null);
                setStep((s) => s + 1);
              }}
              className="btn-primary"
            >
              {w.next} →
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/50">{hint}</span>}
    </label>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border-2 px-3 py-2 text-sm font-medium ${
        active ? "border-berry bg-berry/5 text-berry-dark" : "border-line hover:border-ink/30"
      }`}
    >
      {children}
    </button>
  );
}

function VoiceCard(props: {
  id: string;
  label: string;
  description: string;
  active: boolean;
  onSelect: () => void;
  playLabel: string;
  stopLabel: string;
  noSampleLabel: string;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(false);

  function toggle(e: React.MouseEvent) {
    e.stopPropagation();
    if (!audio.current) {
      audio.current = new Audio(`/voices/${props.id}.mp3`);
      audio.current.onended = () => setPlaying(false);
      audio.current.onerror = () => {
        setMissing(true);
        setPlaying(false);
      };
    }
    if (playing) {
      audio.current.pause();
      audio.current.currentTime = 0;
      setPlaying(false);
    } else {
      track("voice_sample_play", { voice: props.id });
      audio.current.play().then(() => setPlaying(true)).catch(() => setMissing(true));
    }
  }

  useEffect(() => () => audio.current?.pause(), []);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={props.onSelect}
      onKeyDown={(e) => e.key === "Enter" && props.onSelect()}
      className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
        props.active ? "border-berry bg-berry/5" : "border-line hover:border-ink/30"
      }`}
    >
      <div>
        <div className="font-semibold">{props.label}</div>
        <div className="text-sm text-ink/60">{props.description}</div>
      </div>
      <button type="button" onClick={toggle} disabled={missing} className="btn-ghost shrink-0 text-sm">
        {missing ? props.noSampleLabel : playing ? `■ ${props.stopLabel}` : `▶ ${props.playLabel}`}
      </button>
    </div>
  );
}
