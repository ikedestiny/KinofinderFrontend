export const genres = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};
export const tvIds = [
  10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10763, 10764, 10765, 10766,
  10767, 10768, 37,
];
export const movieIds = Object.keys(genres)
  .map(Number)
  .filter((x) => x <= 10752 || x === 10770);
export const defaults = {
  movieGenres: [],
  tvGenres: [],
  languages: [],
  rating: 5,
  year: "",
  actorId: "",
  actor: "",
  sortBy: "popularity.desc",
  region: "US",
  services: [],
  format: "both",
};
export const id = (m) => m.media_type + "-" + m.id;
export const title = (m) => m.title || m.name;
export const date = (m) => m.release_date || m.first_air_date || "";
export const typed = (rows, type) =>
  rows.map((m) => ({ ...m, media_type: type }));
export async function get(path, params = {}) {
  const r = await fetch(
    "/api/catalog?" + new URLSearchParams({ path, ...params }),
  );
  if (!r.ok) throw Error("Catalog request failed");
  return r.json();
}
export function rank(rows, sort) {
  const field = sort.split(".")[0];
  const score = (m) =>
    field === "release_date" ? Date.parse(date(m)) : m[field];
  return [...new Map(rows.map((m) => [id(m), m])).values()].sort((a, b) => {
    const x = score(a),
      y = score(b);
    if (!Number.isFinite(x)) return Number.isFinite(y) ? 1 : 0;
    if (!Number.isFinite(y)) return -1;
    return (x - y) * (sort.endsWith("asc") ? 1 : -1);
  });
}
export async function discover(p, request = get) {
  const types = p.format === "both" ? ["movie", "tv"] : [p.format];
  const credits = p.actorId
    ? await request("person/" + p.actorId + "/combined_credits")
    : null;
  const cast = credits && new Set(credits.cast.map(id));
  const jobs = types.flatMap((type) =>
    (p.languages.length ? p.languages : [""]).map(async (lang) => {
      const movie = type === "movie";
      const ids = p[type + "Genres"];
      const q = {
        "vote_average.gte": p.rating,
        sort_by: p.sortBy.replace(
          "release_date",
          movie ? "primary_release_date" : "first_air_date",
        ),
      };
      if (ids.length) q.with_genres = ids.join("|");
      if (lang) q.with_original_language = lang;
      if (p.year)
        q[movie ? "primary_release_year" : "first_air_date_year"] = p.year;
      if (p.actorId && movie) q.with_cast = p.actorId;
      if (p.services.length)
        Object.assign(q, {
          watch_region: p.region,
          with_watch_providers: p.services.join("|"),
        });
      if (p.minutes) q["with_runtime.lte"] = p.minutes;
      if (p.hidden)
        Object.assign(q, { "vote_count.gte": 100, "vote_count.lte": 1500 });
      if (!movie && cast && !p.minutes && !p.services.length) {
        return credits.cast.filter(
          (m) =>
            m.media_type === "tv" &&
            !m.adult &&
            m.vote_average >= p.rating &&
            (!lang || m.original_language === lang) &&
            (!p.year || date(m).startsWith(String(p.year))) &&
            (!ids.length || ids.some((i) => m.genre_ids?.includes(i))),
        );
      }
      const data = await request("discover/" + type, q);
      return typed(data.results, type).filter((m) => !cast || cast.has(id(m)));
    }),
  );
  return rank((await Promise.all(jobs)).flat(), p.sortBy);
}
