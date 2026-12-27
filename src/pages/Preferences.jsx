import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { movieIds, tvIds, genres, get, defaults } from "../services/catalog";
import { Status } from "../components/UI";
export default function Preferences({ app }) {
  const [p, set] = useState(app.user.prefs),
    [term, search] = useState("");
  const nav = useNavigate();
  const change = (patch) => set({ ...p, ...patch });
  const people = useQuery({
    queryKey: ["people", term],
    enabled: !!term,
    queryFn: () => get("search/person", { query: term }),
  });
  const regions = useQuery({
    queryKey: ["regions"],
    queryFn: () => get("watch/providers/regions"),
  });
  const providers = useQuery({
    queryKey: ["providers", p.region],
    queryFn: () => get("watch/providers/movie", { watch_region: p.region }),
  });
  function chips(field, items) {
    return (
      <div className="chips">
        {items.map(([i, name]) => {
          const selected = p[field].includes(i);
          return (
            <button
              type="button"
              key={i}
              aria-pressed={selected}
              onClick={() =>
                change({
                  [field]: selected
                    ? p[field].filter((x) => x !== i)
                    : [...p[field], i],
                })
              }
            >
              {name}
            </button>
          );
        })}
      </div>
    );
  }
  function select(field, label, items) {
    return (
      <label>
        {label}
        <select
          value={p[field]}
          onChange={(e) =>
            change({
              [field]: e.target.value,
              ...(field === "region" ? { services: [] } : {}),
            })
          }
        >
          {items.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <main className="form">
      <h1>My preferences</h1>
      {select("format", "Show", [
        ["both", "Movies & TV"],
        ["movie", "Movies"],
        ["tv", "TV"],
      ])}
      {["movie", "tv"].map(
        (t) =>
          (p.format === "both" || p.format === t) && (
            <section key={t}>
              <h2>{t === "movie" ? "Movie" : "TV"} genres</h2>
              {chips(
                t + "Genres",
                (t === "movie" ? movieIds : tvIds).map((i) => [i, genres[i]]),
              )}
            </section>
          ),
      )}
      <h2>Original languages</h2>
      {chips(
        "languages",
        Object.entries({
          en: "English",
          fr: "French",
          hi: "Hindi",
          es: "Spanish",
          ja: "Japanese",
          ko: "Korean",
          ru: "Russian",
          de: "German",
          it: "Italian",
          pt: "Portuguese",
          zh: "Chinese",
        }),
      )}
      <h2>Cast</h2>
      {p.actorId && (
        <button onClick={() => change({ actorId: "", actor: "" })}>
          {p.actor || "Actor #" + p.actorId} ×
        </button>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(e.target.elements.actor.value.trim());
        }}
      >
        <input name="actor" placeholder="Actor name" aria-label="Actor name" />
        <button>Find actor</button>
      </form>
      {term && (
        <>
          <Status query={people} />
          {people.data?.results.length === 0 && "No actors found"}
          {people.data?.results.slice(0, 6).map((a) => (
            <button
              key={a.id}
              onClick={() => {
                change({ actorId: a.id, actor: a.name });
                search("");
              }}
            >
              {a.name} · {a.known_for?.[0]?.title || a.known_for_department}
            </button>
          ))}
        </>
      )}
      <label>
        Release year
        <input
          type="number"
          placeholder="Any"
          value={p.year}
          onChange={(e) => change({ year: e.target.value })}
        />
      </label>
      <label>
        Minimum rating · {p.rating}
        <input
          type="range"
          min="0"
          max="10"
          step=".5"
          value={p.rating}
          onChange={(e) => change({ rating: +e.target.value })}
        />
      </label>
      {select(
        "sortBy",
        "Sort by",
        Object.entries({
          "popularity.desc": "Popularity",
          "vote_average.desc": "Rating",
          "release_date.desc": "Newest",
          "release_date.asc": "Oldest",
        }),
      )}
      <Status query={regions} />
      {regions.data &&
        select(
          "region",
          "Streaming country",
          regions.data.results.map((r) => [r.iso_3166_1, r.english_name]),
        )}
      <details>
        <summary>Streaming services ({p.services.length || "any"})</summary>
        <Status query={providers} />
        {providers.data &&
          chips(
            "services",
            providers.data.results.map((r) => [r.provider_id, r.provider_name]),
          )}
      </details>
      <button
        className="primary"
        onClick={() => {
          app.update({ prefs: p });
          nav("/");
        }}
      >
        Save preferences
      </button>{" "}
      <button onClick={() => set(defaults)}>Reset</button>
    </main>
  );
}
