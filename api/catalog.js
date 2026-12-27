import { env } from "node:process";
const allowed =
  /^(trending\/movie\/week|discover\/(movie|tv)|search\/(person|movie|tv)|person\/\d+\/combined_credits|(movie|tv)\/\d+|watch\/providers\/(regions|movie|tv))$/;
export default async function catalog(req, res) {
  const q = new URL(req.url, "http://localhost").searchParams;
  const path = q.get("path");
  res.setHeader("Content-Type", "application/json");
  if (!allowed.test(path) || !env.TMDB_KEY) {
    res.statusCode = env.TMDB_KEY ? 400 : 503;
    return res.end(
      JSON.stringify({ error: "Invalid request or missing TMDB_KEY" }),
    );
  }
  const fields = new Set([
    "query",
    "append_to_response",
    "vote_average.gte",
    "sort_by",
    "with_genres",
    "with_original_language",
    "primary_release_year",
    "first_air_date_year",
    "with_cast",
    "watch_region",
    "with_watch_providers",
    "with_runtime.lte",
    "vote_count.gte",
    "vote_count.lte",
  ]);
  for (const name of [...q.keys()]) if (!fields.has(name)) q.delete(name);
  if (q.has("append_to_response"))
    q.set("append_to_response", "videos,credits,similar,watch/providers");
  const bearer = env.TMDB_KEY.split(".").length === 3;
  if (!bearer) q.set("api_key", env.TMDB_KEY);
  q.set("include_adult", "false");
  try {
    const r = await fetch("https://api.themoviedb.org/3/" + path + "?" + q, {
      headers: bearer ? { Authorization: "Bearer " + env.TMDB_KEY } : {},
      signal: AbortSignal.timeout(9000),
    });
    res.statusCode = r.status;
    if (r.ok) res.setHeader("Cache-Control", "public, s-maxage=300");
    res.end(
      JSON.stringify(r.ok ? await r.json() : { error: "Catalog unavailable" }),
    );
  } catch {
    res.statusCode = 502;
    res.end("{}");
  }
}

