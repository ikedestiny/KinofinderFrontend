import { it, expect } from "vitest";
import { discover, defaults, rank } from "../src/services/catalog";
const film = {
  media_type: "movie",
  id: 1,
  release_date: "2000-01-01",
  vote_average: 9,
  popularity: 1,
};
const series = {
  media_type: "tv",
  id: 1,
  first_air_date: "2020-01-01",
  vote_average: 7,
  popularity: 2,
};
it("keeps distinct media and respects sort", () => {
  for (const [sort, first] of Object.entries({
    "vote_average.desc": film,
    "release_date.asc": film,
    "release_date.desc": series,
    "popularity.desc": series,
  })) {
    const rows = rank([film, series, film], sort);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toBe(first);
  }
});
it("queries languages separately and preserves zero rating", async () => {
  const calls = [];
  await discover(
    { ...defaults, languages: ["en", "ja"], rating: 0, year: 2020 },
    async (path, q) => {
      calls.push(q);
      return { results: [] };
    },
  );
  expect(calls).toHaveLength(4);
  expect(calls[3]).toMatchObject({
    first_air_date_year: 2020,
    with_original_language: "ja",
    "vote_average.gte": 0,
  });
});
it("does not silently drop actor constraints", async () => {
  expect(
    await discover({ ...defaults, actorId: 123 }, async (path) =>
      path.startsWith("person") ? { cast: [series] } : { results: [film] },
    ),
  ).toEqual([series]);
});
