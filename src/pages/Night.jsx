import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { get, typed, title } from "../services/catalog";
import { call } from "../services/sync";
import { Grid, Status } from "../components/UI";
export default function Night({ app }) {
  const [params, change] = useSearchParams();
  const room = params.get("room");
  return (
    <main className="form">
      <h1>Movie Night</h1>
      <Room key={room || "new"} app={app} room={room} change={change} />
    </main>
  );
}
function Room({ app, room, change }) {
  const [seat, enter] = useState(
    () => room && localStorage.getItem("seat:" + room),
  );
  const [busy, wait] = useState(false),
    [error, say] = useState(""),
    start = useRef(null);
  const live = useQuery({
    queryKey: ["room", room, seat],
    enabled: !!seat,
    queryFn: () => call("room", { room, seat }),
    refetchInterval: 1500,
    staleTime: 0,
    retry: false,
  });
  const data = live.data;
  const deck = useQuery({
    queryKey: ["deck", room],
    enabled: !!data,
    queryFn: async () =>
      typed(
        await Promise.all(data.films.map((i) => get("movie/" + i))),
        "movie",
      ),
  });
  async function run(fn) {
    if (busy) return;
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  async function join() {
    const result = room
      ? await call("join", { room })
      : await call("create", {
          films: (await get("trending/movie/week")).results
            .slice(0, 10)
            .map((m) => m.id),
        });
    const code = room || result.room;
    localStorage.setItem("seat:" + code, result.seat);
    if (!room) change({ room: code });
    else enter(result.seat);
  }
  if (!seat)
    return (
      <section className="account">
        <h2>{room ? "You’re invited" : "Pick something together"}</h2>
        <p>
          Two people, ten films. Vote privately and see your shared picks as you
          go. Rooms last 24 hours.
        </p>
        <button disabled={busy} className="primary" onClick={() => run(join)}>
          {room ? "Join room" : "Create room"}
        </button>
        <p role="status">{error}</p>
      </section>
    );
  const link = location.origin + "/night?room=" + room;
  const m = deck.data?.[data?.count];
  const matches = deck.data?.filter((x) => data.matches.includes(x.id)) || [];
  const vote = (choice) =>
    run(async () => {
      await call("vote", { room, seat, index: data.count, choice });
      await live.refetch();
    });
  return (
    <>
      <Status query={live} />
      {data && !data.joined && (
        <section className="account">
          <h2>Invite your partner</h2>
          <p>
            Waiting for a second player.{" "}
            {["localhost", "127.0.0.1"].includes(location.hostname) &&
              "For this local preview, open the link in another browser profile on this computer."}
          </p>
          <input
            className="invite"
            aria-label="Invitation"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
          <button
            onClick={() =>
              run(async () => {
                await navigator.clipboard.writeText(link);
                say("Invite copied");
              })
            }
          >
            Copy invite
          </button>
        </section>
      )}
      <p role="status">{error}</p>
      {data && (
        <>
          <Status query={deck} />
          <p>
            You · {data.count}/{data.films.length} · Partner · {data.other}/
            {data.films.length}
          </p>
          {m ? (
            <>
              <section
                className="hero"
                style={{
                  backgroundImage:
                    "linear-gradient(0deg,#090b10, #090b1055),url(https://image.tmdb.org/t/p/w780" +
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
                  if (Math.abs(d) > 65) vote(d > 0 ? "1" : "0");
                }}
              >
                <h2>{title(m)}</h2>
                <p>{m.overview}</p>
              </section>
              <button disabled={busy} onClick={() => vote("0")}>
                ← Pass
              </button>{" "}
              <button
                disabled={busy}
                className="primary"
                onClick={() => vote("1")}
              >
                Pick →
              </button>
            </>
          ) : (
            deck.data && (
              <p>
                {data.other < data.films.length
                  ? "Waiting for your partner’s picks…"
                  : matches.length
                    ? "Round complete"
                    : "No matches this round"}
              </p>
            )
          )}
          {!!matches.length && (
            <>
              <h2>You both picked</h2>
              <Grid rows={matches} app={app} />
            </>
          )}
        </>
      )}
      <button onClick={() => change({})}>New round</button>
    </>
  );
}
