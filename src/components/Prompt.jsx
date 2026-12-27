import { useState } from "react";
import {
  discover,
  genres,
  movieIds,
  defaults,
  get,
  title,
  id,
} from "../services/catalog";
import { Grid } from "./UI";
export default function Prompt({ app }) {
  const [result, set] = useState(null),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const text = e.target.elements.prompt.value.trim().toLowerCase();
    if (!text) return;
    wait(true);
    let session;
    try {
      const ids = movieIds.filter(
        (i) =>
          text.includes(genres[i].toLowerCase()) ||
          {
            35: /funny|laugh/,
            878: /sci-fi|space/,
            27: /scary/,
            10749: /romantic/,
          }[i]?.test(text),
      );
      const duration = text.match(/(\d+|two|one)\s*(min|hour|hr)/);
      let minutes =
        duration &&
        Number({ one: 1, two: 2 }[duration[1]] || duration[1]) *
          (duration[2] === "min" ? 1 : 60);
      let language = Object.entries({
        ko: "korean",
        ja: "japanese",
        en: "english",
        fr: "french",
        es: "spanish",
        hi: "hindi",
      }).find(([, name]) => text.includes(name))?.[0];
      let ai = false;
      if (window.LanguageModel) {
        try {
          const model = window.LanguageModel;
          if ((await model.availability()) === "available") {
            session = await model.create();
            const reply = JSON.parse(
              await session.prompt(
                "Return JSON only with genreIds (array from " +
                  JSON.stringify(movieIds.map((i) => [i, genres[i]])) +
                  "), minutes (maximum runtime or null), language (ISO 639-1 or null). Interpret this film request: " +
                  text,
              ),
            );
            if (Array.isArray(reply.genreIds)) {
              ids.splice(
                0,
                ids.length,
                ...reply.genreIds.filter((i) => movieIds.includes(i)),
              );
              ai = true;
            }
            if (Number.isInteger(reply.minutes)) minutes = reply.minutes;
            if (/^[a-z]{2}$/.test(reply.language)) language = reply.language;
          }
        } catch {
          /* Fall back to keyword extraction. */
        }
      }
      const label = [
        ...ids.map((i) => genres[i]),
        minutes && minutes + " min max",
        language,
      ]
        .filter(Boolean)
        .join(" · ");
      const { region, services, rating } = app.user.prefs;
      let rows = await discover({
        ...defaults,
        region,
        services,
        rating,
        format: "movie",
        movieGenres: ids,
        languages: language ? [language] : [],
        minutes,
      });
      let ranked = false;
      let seed;
      const reference = text.match(
        /(?:like|similar to) (.+?)(?:,| but | under |$)/,
      )?.[1];
      if (reference) {
        const source = (await get("search/movie", { query: reference }))
          .results[0];
        if (source) {
          const related = await discover({
            ...defaults,
            format: "movie",
            movieGenres: source.genre_ids,
            region,
            services,
            rating,
            minutes,
            languages: language ? [language] : [],
          });
          rows = [
            ...new Map(
              [...rows, ...related]
                .filter((m) => m.id !== source.id)
                .map((m) => [m.id, m]),
            ).values(),
          ];
          if (source.overview) seed = source.overview;
        }
      }

      rows = rows.filter((m) => {
        const e = app.user.list[id(m)];
        return !e?.watched && !e?.skip;
      });
      if (rows.length)
        try {
          const r = await fetch("/api/semantic", {
            method: "POST",
            headers: { "content-type": "application/json", "x-kino": "1" },
            signal: AbortSignal.timeout(45000),
            body: JSON.stringify({
              text: seed ? text.slice(0, 120) + " " + seed : text,
              items: rows.map((m) => title(m) + " " + m.overview.slice(0, 400)),
            }),
          });
          const scores = await r.json();
          if (r.ok && scores.length === rows.length) {
            rows = rows
              .map((m, i) => ({ ...m, score: scores[i] }))
              .sort((a, b) => b.score - a.score);
            ranked = true;
          }
        } catch {
          /* Keep the catalog order if inference is offline. */
        }
      set({
        label: [
          ranked ? "AI story matches" : ai ? "On-device AI" : "Catalog filters",
          label || (!ranked ? "Story ranking unavailable" : ""),
        ]
          .filter(Boolean)
          .join(" · "),
        rows,
      });
    } catch {
      set({ label: "Couldn’t load movies. Try again." });
    } finally {
      session?.destroy();
      wait(false);
    }
  }
  return (
    <>
      <form style={{ marginBottom: 18 }} onSubmit={submit}>
        <input
          style={{ width: "min(440px,100%)" }}
          aria-label="Describe a movie"
          name="prompt"
          maxLength="300"
          placeholder="Try a Korean thriller under two hours"
        />
        <button disabled={busy}>{busy ? "Finding…" : "Find movies"}</button>
      </form>
      {result && (
        <section>
          <p>
            {result.label} <button onClick={() => set(null)}>Close</button>
          </p>
          {result.rows && <Grid rows={result.rows} app={app} rail />}
        </section>
      )}
    </>
  );
}
