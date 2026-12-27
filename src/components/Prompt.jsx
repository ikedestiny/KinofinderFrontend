import { useState } from "react";
import { discover, genres, movieIds, defaults } from "../services/catalog";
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
      if (!label) {
        set({ label: "Try “funny English movies under 90 minutes”." });
        return;
      }
      const { region, services, rating } = app.user.prefs;
      const rows = await discover({
        ...defaults,
        region,
        services,
        rating,
        format: "movie",
        movieGenres: ids,
        languages: language ? [language] : [],
        minutes,
      });
      set({
        label: (ai ? "On-device AI" : "Keyword filters") + " · " + label,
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
