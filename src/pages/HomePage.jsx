import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Prompt from "../components/Prompt";
import { Shuffle } from "lucide-react";
import { get, discover, id, title, typed, genres } from "../services/catalog";
import { Actions, Grid, Status, Watch } from "../components/UI";
const moods = {
  Funny: [35, 35],
  Emotional: [18, 18],
  "Mind-bending": [9648, 9648],
  Scary: [27, 9648],
  Romantic: [10749, 18],
  "Easy watching": [10751, 10751],
  Intense: [28, 10759],
};
export default function Home({ app }) {
  const { prefs, list } = app.user;
  const [mood, choose] = useState(""),
    [short, toggle] = useState(false),
    [index, pick] = useState(0);
  const p = {
    ...prefs,
    ...(mood
      ? { movieGenres: [moods[mood][0]], tvGenres: [moods[mood][1]] }
      : {}),
    minutes: short ? 90 : undefined,
  };
  const rec = useQuery({
    queryKey: ["discover", p],
    queryFn: () => discover(p),
  });
  const trend = useQuery({
    queryKey: ["trend"],
    queryFn: async () =>
      typed((await get("trending/movie/week")).results, "movie"),
  });
  const gems = useQuery({
    queryKey: ["gems", prefs],
    queryFn: () =>
      discover({
        ...prefs,
        format: "movie",
        hidden: true,
        minutes: 120,
        rating: Math.max(prefs.rating, 7),
      }),
  });
  const available = (m) => !list[id(m)]?.watched && !list[id(m)]?.skip;
  const rows = (rec.data || []).filter(available);
  const likes = Object.values(list).filter((e) => e.like);
  const match = (m) =>
    likes.find(
      (e) =>
        id(e.m) !== id(m) &&
        e.m.genre_ids?.some((i) => m.genre_ids?.includes(i)),
    );
  const similar = rows.filter(match);
  const picks =
    p.sortBy === "popularity.desc" && similar.length
      ? [...similar, ...rows.filter((m) => !match(m))]
      : rows;
  const m = picks[index % picks.length];
  const common = m && match(m);
  return (
    <main>
      <div className="intro">
        <h1>What should we watch tonight?</h1>
        <Prompt app={app} />
        <div className="chips">
          {Object.keys(moods).map((k) => (
            <button
              key={k}
              aria-pressed={k === mood}
              onClick={() => choose(k === mood ? "" : k)}
            >
              {k}
            </button>
          ))}
          <button aria-pressed={short} onClick={() => toggle(!short)}>
            ≤ 90 min
          </button>
          <button
            className="primary"
            disabled={rows.length < 2}
            onClick={() =>
              pick(index + 1 + Math.floor(Math.random() * (rows.length - 1)))
            }
          >
            <Shuffle size={16} /> Surprise me
          </button>
        </div>
      </div>
      <Status query={rec} />
      {m ? (
        <section
          className="hero"
          style={{
            backgroundImage:
              "linear-gradient(90deg,#090b10f5,#090b1099 45%,transparent),linear-gradient(0deg,#090b1088,transparent),url(https://image.tmdb.org/t/p/w1280" +
              m.backdrop_path +
              ")",
          }}
        >
          <small>TONIGHT’S PICK / ★ {m.vote_average.toFixed(1)}</small>
          <h1>{title(m)}</h1>
          <b>
            {common
              ? "Shares a genre with " + title(common.m)
              : m.genre_ids
                  .map((i) => genres[i])
                  .filter(Boolean)
                  .join(" · ")}
          </b>
          <p>{m.overview}</p>
          <Watch m={m} />{" "}
          <Link className="primary" to={"/" + m.media_type + "/" + m.id}>
            Where to watch →
          </Link>
          <Actions {...app} m={m} />
        </section>
      ) : (
        rec.data && (
          <p>
            No remaining matches.{" "}
            <Link to="/preferences">Edit your filters</Link>
          </p>
        )
      )}
      {[
        [
          prefs.services.length ? "On your services" : "Picked for you",
          rows,
          rec,
        ],
        ["Based on your likes", similar],
        ["Hidden gems · up to two hours", gems.data?.filter(available), gems],
        ["Trending this week", trend.data?.filter(available), trend],
        [
          "My List",
          Object.values(list)
            .filter((e) => e.saved)
            .map((e) => e.m),
        ],
      ].map(([label, items, q]) =>
        items?.length ? (
          <section key={label}>
            <h2>{label}</h2>
            <Grid app={app} rows={items} rail />
          </section>
        ) : (
          q && q !== rec && <Status key={label} query={q} />
        ),
      )}
    </main>
  );
}
