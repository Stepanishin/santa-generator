import { MongoClient, type Db } from "mongodb";
import type { CharacterId, Lang, Occasion, RecipientKind, Tone } from "./config";
import type { DeliverOn } from "./christmas";

declare global {
  var __mongoClient: Promise<MongoClient> | undefined;
}

function client(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (!global.__mongoClient) {
    global.__mongoClient = new MongoClient(uri).connect();
  }
  return global.__mongoClient;
}

export async function db(): Promise<Db> {
  return (await client()).db(process.env.MONGODB_DB || "santa_video");
}

export type ProjectStatus = "draft" | "queued" | "rendering" | "finishing" | "done" | "failed";

export interface Recipient {
  name: string;
  kind: RecipientKind;
  age?: number;
  details: string;
  fromName: string;
  occasion: Occasion;
}

export interface Project {
  _id: string;
  anonId: string;
  /** Buyer email from Stripe, for support. */
  email?: string;
  /** Set once Stripe confirms payment; a failed render can be retried without paying again. */
  paidAt?: Date;
  lang: Lang;
  recipient: Recipient;
  tone: Tone;
  characterId: CharacterId;
  voiceId: string;
  script: string;
  /** Gift mode: the video is also emailed to someone else, now or on a chosen morning. */
  gift?: { email: string; deliverOn: DeliverOn; deliverAt?: Date; sentAt?: Date };
  /** Uploaded photo of the recipient (fal storage URL). */
  photoUrl?: string;
  /** Santa holding the photo; cached per photo+character. */
  composedImage?: { url: string; key: string };
  /** TTS cache: audio is reused while script+voice+lang are unchanged. */
  audio?: { url: string; key: string };
  status: ProjectStatus;
  falRequestId?: string;
  /** Raw talking-head video from the avatar model, before the outro pass. */
  rawVideoUrl?: string;
  videoUrl?: string;
  error?: string;
  /** How many times the finishing pass was started (guards against crash loops). */
  finishAttempts?: number;
  readyEmailAt?: Date;
  failedEmailAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  _id: string; // Stripe Checkout Session id (idempotency key)
  email: string;
  amountCents: number;
  projectId: string;
  createdAt: Date;
}

export interface Usage {
  _id: string; // `${subject}:${kind}:${yyyy-mm-dd}`
  count: number;
  expiresAt: Date;
}

export interface Asset {
  _id: string; // e.g. character id
  url: string;
  createdAt: Date;
}

let indexesReady: Promise<unknown> | null = null;

export async function collections() {
  const d = await db();
  indexesReady ??= Promise.all([
    d.collection("usage").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    d.collection("projects").createIndex({ anonId: 1 }),
    d.collection("events").createIndex({ ts: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 }),
    d.collection("events").createIndex({ type: 1, ts: -1 }),
    d.collection("projects").createIndex({ "gift.deliverAt": 1 }, { sparse: true }),
  ]).catch((e) => {
    indexesReady = null;
    console.error("Index creation failed", e);
  });
  await indexesReady;
  return {
    projects: d.collection<Project>("projects"),
    payments: d.collection<Payment>("payments"),
    usage: d.collection<Usage>("usage"),
    assets: d.collection<Asset>("assets"),
  };
}
