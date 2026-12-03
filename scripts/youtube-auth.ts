/**
 * One-time: authorize the "Nice List from Santa" YouTube channel and save a refresh token.
 *   npx tsx scripts/youtube-auth.ts
 * Open the printed URL, pick the Nice List from Santa channel, allow access.
 * Uses the redirect URI already registered for shorts-generator (localhost:3000).
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import http from "http";
import { readFileSync, writeFileSync } from "fs";
import { google } from "googleapis";

const REDIRECT = "http://localhost:3000/api/youtube/callback";
const oauth = new google.auth.OAuth2(process.env.YOUTUBE_CLIENT_ID, process.env.YOUTUBE_CLIENT_SECRET, REDIRECT);

const url = oauth.generateAuthUrl({
  access_type: "offline",
  prompt: "consent select_account",
  scope: ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl"],
});

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", REDIRECT);
  if (u.pathname !== "/api/youtube/callback") return res.end();
  const code = u.searchParams.get("code");
  if (!code) {
    res.end("No code. Close this tab and run the script again.");
    return;
  }
  try {
    const { tokens } = await oauth.getToken(code);
    if (!tokens.refresh_token) throw new Error("No refresh token returned");
    oauth.setCredentials(tokens);
    const me = await google.youtube({ version: "v3", auth: oauth }).channels.list({ part: ["snippet"], mine: true });
    const ch = me.data.items?.[0];
    const env = readFileSync(".env.local", "utf8").replace(/^YOUTUBE_REFRESH_TOKEN=.*$/m, `YOUTUBE_REFRESH_TOKEN=${tokens.refresh_token}`);
    writeFileSync(".env.local", env);
    res.end(`Connected: ${ch?.snippet?.title} (${ch?.snippet?.customUrl}). You can close this tab.`);
    console.log(`Connected channel: ${ch?.snippet?.title} ${ch?.snippet?.customUrl} (${ch?.id})`);
  } catch (e) {
    res.end("Authorization failed, see terminal.");
    console.error("FAIL", (e as Error).message);
  }
  server.close();
});

server.listen(3000, () => {
  console.log("Open this URL and choose the Nice List from Santa channel:\n");
  console.log(url);
});
