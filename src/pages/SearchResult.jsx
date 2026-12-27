import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { get, typed, rank } from "../services/catalog";
import { Grid, Status } from "../components/UI";
export default function SearchResult({ app }) {
  const [params] = useSearchParams();
  const q = params.get("q"),
    type = params.get("type") || "movie",
    person = params.get("person");
  const result = useQuery({
    queryKey: ["search", q, type, person],
    enabled: !!q,
    queryFn: () =>
      person
        ? get("person/" + person + "/combined_credits")
        : get("search/" + type, { query: q }),
  });
  if (!q) return <main>Enter a title or actor above.</main>;
  const rows = result.data?.results;
  return (
    <main>
      <h1>{q}</h1>
      <Status query={result} />
      {person && result.data && (
        <Grid
          rows={rank(
            result.data.cast.filter((m) => !m.adult),
            "popularity.desc",
          )}
          app={app}
        />
      )}
      {rows &&
        (type === "person" ? (
          <div className="grid">
            {!rows.length && "No people found."}
            {rows.map((a) => (
              <Link
                key={a.id}
                to={
                  "/search?" + new URLSearchParams({ person: a.id, q: a.name })
                }
              >
                {a.profile_path && (
                  <img
                    alt=""
                    src={"https://image.tmdb.org/t/p/w342" + a.profile_path}
                  />
                )}
                {a.name} · {a.known_for_department}
              </Link>
            ))}
          </div>
        ) : (
          <Grid rows={typed(rows, type)} app={app} />
        ))}
    </main>
  );
}
