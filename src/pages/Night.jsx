import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { get, typed, title } from "../services/catalog";
import { Grid, Status } from "../components/UI";
export default function Night({ app }) {
  const params = new URLSearchParams(location.hash.slice(1));
  const ids = params
    .get("films")
    ?.split(",")
    .map(Number)
    .filter((n) => Number.isSafeInteger(n) && n > 0)
    .slice(0, 12);
  const partner = params.get("votes");
  const [votes, vote] = useState(""),
    start = useRef(null);
  const q = useQuery({
    queryKey: ["night", ids],
    queryFn: async () =>
      typed(
        ids
          ? await Promise.all(ids.map((i) => get("movie/" + i)))
          : (await get("trending/movie/week")).results.slice(0, 10),
        "movie",
      ),
  });
  if (!q.data)
    return (
      <main>
        <Status query={q} />
      </main>
    );
  const m = q.data[votes.length];
  const link =
    location.origin +
    "/night#films=" +
    q.data.map((x) => x.id).join(",") +
    "&votes=" +
    votes;
  const matches = q.data.filter(
    (_, i) => votes[i] === "1" && partner?.[i] === "1",
  );
  return (
    <main className="form">
      <h1>Movie Night</h1>
      {m ? (
        <>
          <p>
            {votes.length + 1} / {q.data.length} · Swipe right to pick or left
            to pass.{" "}
            {partner
              ? "Your matches appear after you finish."
              : "Send a link to your partner after voting."}
          </p>
          <section
            className="hero"
            style={{
              backgroundImage:
                "linear-gradient(0deg,#090b10,transparent),url(https://image.tmdb.org/t/p/w780" +
                m.backdrop_path +
                ")",
              touchAction: "pan-y",
            }}
            onPointerDown={(e) => {
              start.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={(e) => {
              const d = e.clientX - start.current;
              if (Math.abs(d) > 65) vote(votes + (d > 0 ? "1" : "0"));
            }}
          >
            <h2>{title(m)}</h2>
            <p>{m.overview}</p>
          </section>
          <button onClick={() => vote(votes + "0")}>← Pass</button>{" "}
          <button className="primary" onClick={() => vote(votes + "1")}>
            Watch →
          </button>
        </>
      ) : partner ? (
        <>
          <h2>
            {matches.length ? "You both picked" : "No matches this round"}
          </h2>
          {!!matches.length && <Grid rows={matches} app={app} />}
          <a href="/night">New round</a>
        </>
      ) : (
        <>
          <p>
            {["localhost", "127.0.0.1"].includes(location.hostname)
              ? "Local preview — open this link on this computer."
              : "Share this link with your partner."}{" "}
            It contains your votes. Matches appear on their screen.
          </p>
          <input
            aria-label="Invitation"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
          <button onClick={() => navigator.clipboard.writeText(link)}>
            Copy invite
          </button>
        </>
      )}
    </main>
  );
}
