import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { get, title, date, typed } from "../services/catalog";
import { Actions, Grid, Status, Watch } from "../components/UI";
export default function Details({ app, type }) {
  const { id } = useParams();
  const query = useQuery({
    queryKey: [type, id],
    queryFn: () =>
      get(type + "/" + id, {
        append_to_response: "videos,credits,similar,watch/providers",
      }),
  });
  const m = query.data;
  if (!m)
    return (
      <main>
        <Status query={query} />
      </main>
    );
  const trailer = m.videos?.results.find(
    (v) => v.site === "YouTube" && v.type === "Trailer",
  );
  const region = app.user.prefs.region,
    providers = m["watch/providers"]?.results[region];
  const runtime = m.runtime || m.episode_run_time?.[0];
  const card = { ...m, media_type: type, genre_ids: m.genres.map((g) => g.id) };
  for (const k of ["credits", "similar", "videos", "watch/providers"])
    delete card[k];
  return (
    <main>
      <section
        className="hero"
        style={{
          backgroundImage:
            "linear-gradient(90deg,#090b10 5%,#090b1099),url(https://image.tmdb.org/t/p/w1280" +
            m.backdrop_path +
            ")",
        }}
      >
        {m.poster_path && (
          <img
            className="detailPoster"
            alt={title(m)}
            src={"https://image.tmdb.org/t/p/w342" + m.poster_path}
          />
        )}
        <h1>{title(m)}</h1>
        <b>
          ★ {m.vote_average.toFixed(1)} ({m.vote_count}) · {date(m)}{" "}
          {runtime && " · " + runtime + " min"} ·{" "}
          {m.genres.map((g) => g.name).join(", ")}
        </b>
        <p>{m.overview}</p>
        <p>
          {m.credits.crew.find((c) => c.job === "Director")?.name ||
            m.created_by?.[0]?.name}{" "}
          ·{" "}
          {m.credits.cast
            .slice(0, 5)
            .map((c) => c.name)
            .join(", ")}
        </p>
        <Watch m={card} />{" "}
        {trailer && (
          <a
            className="primary"
            href={"https://youtube.com/watch?v=" + trailer.key}
            target="_blank"
            rel="noreferrer"
          >
            Watch trailer ↗
          </a>
        )}
        <Actions m={card} {...app} />
      </section>
      <h2>Where to watch · {region}</h2>
      {providers ? (
        <>
          {Object.entries({
            flatrate: "Subscription",
            free: "Free",
            ads: "With ads",
            rent: "Rent",
            buy: "Buy",
          }).map(
            ([k, l]) =>
              providers[k] && (
                <p key={k}>
                  {l} · {providers[k].map((p) => p.provider_name).join(", ")}
                </p>
              ),
          )}
          <a href={providers.link}>See viewing options ↗</a>
        </>
      ) : (
        <p>No listings for this country.</p>
      )}
      <small>Availability provided by JustWatch</small>
      <h2>More like this</h2>
      <Grid rail rows={typed(m.similar.results, type)} app={app} />
    </main>
  );
}
