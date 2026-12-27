import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { defaults } from "../services/catalog";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const db = url && key ? createClient(url, key) : null;
export default function Account({ app }) {
  const [user, set] = useState(null),
    [msg, say] = useState("");
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, session) =>
      set(session?.user),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  if (!db) return <p>Local profile · Saved on this browser</p>;
  async function run(action) {
    try {
      const { error } = await action();
      say(error ? error.message : "Done");
    } catch {
      say("Couldn’t connect. Try again.");
    }
  }
  async function restore() {
    const { data, error } = await db
      .from("profiles")
      .select("snapshot")
      .eq("id", user.id)
      .single();
    if (
      !error &&
      data?.snapshot?.list &&
      confirm(
        "Replace this browser’s list and preferences with your cloud copy?",
      )
    )
      app.update({
        list: data.snapshot.list,
        prefs: { ...defaults, ...data.snapshot.prefs },
      });
    return { error };
  }
  return (
    <section>
      <h2>Cloud backup</h2>
      {user ? (
        <>
          <p>
            {user.email} · Signing out leaves this browser’s local copy in
            place.
          </p>
          <button
            onClick={() =>
              confirm("Replace your cloud copy with this profile?") &&
              run(() =>
                db.from("profiles").upsert({ id: user.id, snapshot: app.user }),
              )
            }
          >
            Save to cloud
          </button>
          <button onClick={() => run(restore)}>Load from cloud</button>
          <button onClick={() => run(() => db.auth.signOut())}>Sign out</button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const email = e.target.elements.email.value;
            run(() =>
              db.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: location.origin + "/profile" },
              }),
            );
          }}
        >
          <input
            required
            name="email"
            type="email"
            placeholder="Email address"
          />
          <button>Email sign-in link</button>
        </form>
      )}
      <p role="status">{msg}</p>
    </section>
  );
}
