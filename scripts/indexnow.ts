/**
 * Tells Bing (and other IndexNow engines) about all pages in the sitemap.
 *   npx tsx scripts/indexnow.ts
 * Run after deploying new or changed pages.
 */
import { readFileSync } from "fs";

const host = "nicelistfromsanta.com";
const key = readFileSync(".indexnow-key", "utf8").trim();

(async () => {
  const xml = await (await fetch(`https://${host}/sitemap.xml`)).text();
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }),
  });
  console.log(`IndexNow: ${res.status} for ${urlList.length} URLs`);
})();
