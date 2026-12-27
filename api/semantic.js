import { env } from "node:process";
let model;
async function embed(texts) {
  const { pipeline } = await import("@huggingface/transformers");
  model ??= pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
    dtype: "q8",
    cache_dir: env.VERCEL ? "/tmp/kino-model" : undefined,
  }).catch((e) => {
    model = null;
    throw e;
  });
  return (
    await (
      await model
    )(texts, { pooling: "mean", normalize: true })
  ).tolist();
}
export default async function semantic(req, res) {
  res.setHeader("content-type", "application/json");
  try {
    if (req.method !== "POST" || req.headers["x-kino"] !== "1") throw Error();
    let body = req.body;
    if (!body) {
      let s = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        s += part;
        if (s.length > 40000) throw Error();
      }
      body = JSON.parse(s);
    }
    const { text, items } = body;
    if (typeof text !== "string" || !Array.isArray(items) || items.length > 40)
      throw Error();
    const [vector] = await embed([text.slice(0, 300)]);
    const scores = [];
    for (let i = 0; i < items.length; i += 5) {
      const batch = await embed(
        items.slice(i, i + 5).map((x) => String(x).slice(0, 420)),
      );
      for (const v of batch)
        scores.push(v.reduce((sum, n, j) => sum + n * vector[j], 0));
    }
    res.end(JSON.stringify(scores));
  } catch {
    res.statusCode = 503;
    res.end("[]");
  }
}
