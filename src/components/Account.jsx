import { useState } from "react";
import { call } from "../services/sync";
export default function Account({ app }) {
  const [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function run(op, body) {
    wait(true);
    try {
      await call(op, body);
      location.reload();
    } catch (err) {
      say(err.message);
      wait(false);
    }
  }
  return (
    <section className="account">
      <h2>{app.name ? "@" + app.name : "Your KinoFinder account"}</h2>
      {app.name ? (
        <>
          <p>
            {app.error ||
              (app.saving
                ? "Saving…"
                : "Preferences, watchlist and history sync across browsers.")}
          </p>
          <button disabled={busy || app.saving} onClick={() => run("logout")}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <p>
            Guest activity stays in this browser. Sign in for a separate synced
            profile.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              run(e.nativeEvent.submitter?.value || "login", {
                name: f.get("name").toLowerCase(),
                password: f.get("password"),
              });
            }}
          >
            <input
              aria-label="Username"
              autoComplete="username"
              name="name"
              required
              pattern="[a-zA-Z0-9_\-]{3,30}"
              placeholder="Username"
            />
            <input
              aria-label="Password"
              name="password"
              autoComplete="current-password"
              required
              type="password"
              minLength={12}
              maxLength={128}
              placeholder="Password (12+ characters)"
            />
            <button disabled={busy} className="primary" value="login">
              Sign in
            </button>
            <button disabled={busy} value="register">
              Create account
            </button>
          </form>
        </>
      )}
      {msg && <p role="alert">{msg}</p>}
    </section>
  );
}
