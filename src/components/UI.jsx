import { createElement } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Check, ThumbsDown, ThumbsUp } from "lucide-react";
import { id, title, date } from "../services/catalog";
export function Status({ query }) {
  if (query.isError)
    return (
      <p role="alert">
        Couldn’t load this section.{" "}
        <button onClick={() => query.refetch()}>Retry</button>
      </p>
    );
  if (query.isPending)
    return (
      <div className="loading" role="status">
        Loading…
      </div>
    );
}
export function Watch({ m }) {
  const query = [
    title(m),
    date(m).slice(0, 4),
    m.media_type === "tv" ? "TV series" : "movie",
    "watch online free english",
  ].join(" ");
  return (
    <a
      className="watch"
      href={
        "https://yandex.com/search/?" + new URLSearchParams({ text: query })
      }
      target="_blank"
      rel="noopener noreferrer"
      title="Search Yandex in a new tab"
    >
      Watch ↗
    </a>
  );
}
export function Actions({ m, user, update }) {
  const key = id(m),
    entry = user.list[key] || {};
  return (
    <div className="actions">
      {[
        ["saved", "My List", Bookmark],
        ["like", "Interested", ThumbsUp],
        ["skip", "Pass", ThumbsDown],
        ["watched", "Watched", Check],
      ].map(([k, label, icon]) => (
        <button
          key={k}
          aria-pressed={!!entry[k]}
          title={label}
          aria-label={label}
          onClick={() => {
            const next = { ...entry, m, [k]: !entry[k] };
            if (k === "watched") next.time = Date.now();
            if (k === "like") next.skip = false;
            if (k === "skip") next.like = false;
            update({ list: { ...user.list, [key]: next } });
          }}
        >
          {createElement(icon, { size: 18 })}
          {k === "saved" && " My List"}
        </button>
      ))}
    </div>
  );
}
export function Grid({ rows, app, rail = false }) {
  if (!rows.length)
    return (
      <p>
        No matches. <Link to="/preferences">Adjust preferences</Link> or try
        another search.
      </p>
    );
  return (
    <div className={rail ? "grid rail" : "grid"}>
      {rows.map((m) => (
        <article key={id(m)}>
          <Link to={"/" + m.media_type + "/" + m.id}>
            {m.poster_path ? (
              <img
                loading="lazy"
                src={"https://image.tmdb.org/t/p/w342" + m.poster_path}
                alt=""
              />
            ) : (
              <div className="poster">KinoFinder</div>
            )}
            <strong>{title(m)}</strong>
            <small>
              {date(m).slice(0, 4)} · {m.media_type === "tv" ? "TV" : "Film"} ·
              ★ {m.vote_average?.toFixed(1)}
            </small>
          </Link>
          <Watch m={m} />
          <Actions m={m} {...app} />
        </article>
      ))}
    </div>
  );
}
