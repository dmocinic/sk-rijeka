// DEV-only Cloudflare Pages Function: functions/api/ai/news-draft.js
// Pregledna verzija. Ne poziva Gemini i ne objavljuje vijesti.
import { json, slugify, toArticle, validate } from "../../_shared.js";
import { secureTextEqual } from "../_admin-auth.js";

const MAX_BYTES = 64 * 1024;
const ALLOWED_FIELDS = new Set([
  "naslov", "sazetak", "tekst", "kategorija", "nazivSlike",
  "slikaAlt", "istaknuto", "objavljeno", "datum"
]);

function isPreviewHost(hostname) {
  // Samo jedinstveni Cloudflare Pages preview hostname, ne glavni pages.dev ni produkcija.
  return /^[a-z0-9-]+\.sk-rijeka\.pages\.dev$/i.test(hostname) &&
    hostname !== "sk-rijeka.pages.dev";
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  if (!isPreviewHost(url.hostname)) {
    return json({ ok: false, message: "Endpoint je dopušten samo na DEV preview adresi." }, 403);
  }
  if (!env.NEWS_DRAFT_TOKEN || !env.NEWS_DB) {
    return json({ ok: false, message: "DEV token ili NEWS_DB nisu konfigurirani." }, 503);
  }

  const auth = request.headers.get("Authorization") || "";
  const match = /^Bearer ([^\s]+)$/.exec(auth);
  if (!match || !(await secureTextEqual(match[1], env.NEWS_DRAFT_TOKEN))) {
    return json({ ok: false, message: "Neovlašten pristup." }, 401);
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type") || "")) {
    return json({ ok: false, message: "Očekuje se application/json." }, 415);
  }
  const declaredSize = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declaredSize) && declaredSize > MAX_BYTES) {
    return json({ ok: false, message: "JSON je prevelik." }, 413);
  }

  let input;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BYTES) {
      return json({ ok: false, message: "JSON je prevelik." }, 413);
    }
    input = JSON.parse(raw);
  } catch {
    return json({ ok: false, message: "Neispravan JSON." }, 400);
  }
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(k => !ALLOWED_FIELDS.has(k))) {
    return json({ ok: false, message: "JSON sadrži nedopuštena polja ili strukturu." }, 400);
  }
  if (typeof input.naslov !== "string" || typeof input.sazetak !== "string" ||
      !Array.isArray(input.tekst) || !input.tekst.length ||
      input.tekst.some(x => typeof x !== "string") ||
      typeof input.datum !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.datum)) {
    return json({ ok: false, message: "Nedostaje naslov, sažetak, niz odlomaka ili datum YYYY-MM-DD." }, 400);
  }
  const day = new Date(`${input.datum}T00:00:00.000Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== input.datum) {
    return json({ ok: false, message: "Datum turnira nije valjan." }, 400);
  }

  // Vrijednosti poslane od klijenta ne mogu uključiti objavu ili isticanje.
  const draft = { ...input, istaknuto: false, objavljeno: false };
  const checked = validate(draft);
  if (checked.error) return json({ ok: false, message: checked.error }, 400);
  const v = checked.value;
  const slug = slugify(v.title);
  if (!slug) return json({ ok: false, message: "Naslov ne može stvoriti slug." }, 400);

  try {
    const existing = await env.NEWS_DB.prepare("SELECT id FROM news WHERE slug=?1 LIMIT 1")
      .bind(slug).first();
    if (existing) {
      return json({ ok: false, message: "Vijest već postoji.", id: existing.id, slug }, 409);
    }
    // Za zaštitu od istodobnih zahtjeva slug treba imati UNIQUE ograničenje u D1.
    const row = await env.NEWS_DB.prepare(
      "INSERT INTO news(slug,title,summary,body,category,image_path,image_alt,featured,published,published_at,updated_at) " +
      "VALUES(?1,?2,?3,?4,?5,?6,?7,0,0,?8,CURRENT_TIMESTAMP) RETURNING *"
    ).bind(slug, v.title, v.summary, v.body, v.category, v.imagePath, v.alt, v.publishedAt).first();
    return json({ ok: true, article: toArticle(row) }, 201);
  } catch (error) {
    // Ne izlagati interne detalje baze u API odgovoru.
    console.error("news-draft DB error", error);
    return json({ ok: false, message: "Spremanje nacrta nije uspjelo." }, 500);
  }
}
