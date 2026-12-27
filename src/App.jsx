import { useState } from "react";
import {
  BrowserRouter,
  Link,
  Routes,
  Route,
  NavLink,
  useNavigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Search, Clapperboard } from "lucide-react";
import Account from "./components/Account";
import Night from "./pages/Night";
import Home from "./pages/HomePage";
import Details from "./pages/Details";
import SearchResult from "./pages/SearchResult";
import Preferences from "./pages/Preferences";
import { Grid } from "./components/UI";
import { defaults, genres } from "./services/catalog";
import "./App.css";
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 300000 } },
});
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
function Header() {
  const nav = useNavigate();
  return (
    <header>
      <Link className="brand" to="/">
        <Clapperboard /> KinoFinder
      </Link>
      <nav>
        {[
          ["/", "Discover"],
          ["/list", "My List"],
          ["/night", "Movie Night"],
          ["/preferences", "Preferences"],
          ["/profile", "Profile"],
        ].map(([to, l]) => (
          <NavLink key={to} to={to}>
            {l}
          </NavLink>
        ))}
      </nav>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const p = new URLSearchParams(new FormData(e.target));
          if (p.get("q").trim()) nav("/search?" + p);
        }}
      >
        <select aria-label="Search type" name="type">
          <option value="movie">Movies</option>
          <option value="tv">TV</option>
          <option value="person">People</option>
        </select>
        <input name="q" placeholder="Search…" aria-label="Search" />
        <button aria-label="Submit search">
          <Search size={18} />
        </button>
      </form>
    </header>
  );
}
function Profile({ app }) {
  const entries = Object.values(app.user.list);
  const watched = entries.filter((e) => e.watched),
    year = new Date().getFullYear();
  const counts = {};
  for (const e of entries.filter((e) => e.like || e.watched))
    for (const i of e.m.genre_ids || []) counts[i] = (counts[i] || 0) + 1;
  return (
    <main>
      <Account app={app} />
      <h1>Your year in movies · {year}</h1>
      <p>
        {watched.filter((e) => new Date(e.time).getFullYear() === year).length}{" "}
        watched this year · {entries.filter((e) => e.like).length} likes
      </p>
      <h2>Taste profile</h2>
      {Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([i, n]) => (
          <p key={i}>
            {genres[i]} <meter min="0" max={entries.length} value={n} /> {n}
          </p>
        ))}
      <h2>Watch history</h2>
      {watched.length ? (
        <Grid app={app} rows={watched.map((e) => e.m)} />
      ) : (
        <p>Mark a title as watched to start your history.</p>
      )}
      {entries.some((e) => e.skip) && (
        <>
          <h2>Passed titles</h2>
          <Grid
            app={app}
            rows={entries.filter((e) => e.skip).map((e) => e.m)}
          />
        </>
      )}
    </main>
  );
}
export default function App() {
  const [user, set] = useState(() => ({
    prefs: { ...defaults, ...read("Kinofinder_preferences") },
    list: read("kino-list"),
  }));
  const [error, warn] = useState(false);
  function update(patch) {
    const next = { ...user, ...patch };
    set(next);
    try {
      localStorage.setItem(
        "Kinofinder_preferences",
        JSON.stringify(next.prefs),
      );
      localStorage.setItem("kino-list", JSON.stringify(next.list));
      warn(false);
    } catch {
      warn(true);
    }
  }
  const app = { user, update };
  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <Header />
        {error && <p role="alert">Storage full. Changes are temporary.</p>}
        <Routes>
          <Route path="/" element={<Home app={app} />} />
          <Route path="/night" element={<Night app={app} />} />
          <Route path="/profile" element={<Profile app={app} />} />
          <Route
            path="/list"
            element={
              <main>
                <h1>My List</h1>
                {Object.values(user.list).some((e) => e.saved) ? (
                  <Grid
                    app={app}
                    rows={Object.values(user.list)
                      .filter((e) => e.saved)
                      .map((e) => e.m)}
                  />
                ) : (
                  <p>
                    Save a title with its bookmark button.{" "}
                    <Link to="/">Explore titles</Link>
                  </p>
                )}
              </main>
            }
          />
          <Route path="/preferences" element={<Preferences app={app} />} />
          <Route path="/search" element={<SearchResult app={app} />} />
          {["movie", "tv"].map((type) => (
            <Route
              key={type}
              path={"/" + type + "/:id"}
              element={<Details type={type} app={app} />}
            />
          ))}
          <Route
            path="*"
            element={
              <main>
                <Link to="/">Back to discovery</Link>
              </main>
            }
          />
        </Routes>
        <footer>
          KinoFinder · This product uses the TMDB API but is not endorsed or
          certified by TMDB.
        </footer>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
