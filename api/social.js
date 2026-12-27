import { Buffer } from "node:buffer";
import { createClient } from "@libsql/client";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { homedir } from "node:os";
import { env } from "node:process";
const token = () => randomBytes(24).toString("hex");
const derive = (pw, salt) =>
  promisify(scrypt)(pw, salt, 64, { N: 32768, maxmem: 67108864 });
let db, ready;
async function init() {
  if (env.VERCEL && !env.TURSO_DATABASE_URL) throw Error("Missing database");
  db = createClient({
    url:
      env.TURSO_DATABASE_URL ||
      "file:" + homedir().replaceAll("\\", "/") + "/.kinofinder.db",
    authToken: env.TURSO_AUTH_TOKEN,
  });
  await db.batch(
    [
      "CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt TEXT,digest TEXT,profile TEXT,rev INTEGER DEFAULT 0)",
      "CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT,expires INTEGER)",
      'CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,films TEXT,host TEXT,guest TEXT,a TEXT DEFAULT "",b TEXT DEFAULT "",expires INTEGER)',
      "DELETE FROM rooms WHERE expires<unixepoch()",
      "DELETE FROM sessions WHERE expires<unixepoch()",
    ],
    "write",
  );
}
async function one(sql, ...args) {
  return (await db.execute({ sql, args })).rows[0];
}
const attempts = new Map();
export default async function social(req, res) {
  res.setHeader("content-type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const send = (data, status = 200) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  const fail = (msg = "Invalid request", code = 400) =>
    send({ error: msg }, code);
  try {
    if (
      req.method !== "POST" ||
      req.headers["x-kino"] !== "1" ||
      (req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host)
    )
      return fail("Invalid origin", 403);
    let body = req.body;
    if (!body) {
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 1000000) return fail("Profile too large", 413);
      }
      body = JSON.parse(raw);
    }
    const { op, name, password, room, seat, films, choice, index } = body;
    await (ready ??= init().catch((e) => {
      ready = null;
      throw e;
    }));
    const sid =
      req.headers.cookie?.match(/(?:^|; *)kino=([a-f0-9]{48})/)?.[1] || "";
    const cookie = (value, ttl) =>
      res.setHeader(
        "Set-Cookie",
        "kino=" +
          value +
          "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
          ttl +
          (env.VERCEL || req.socket?.encrypted ? "; Secure" : ""),
      );
    if (op === "logout") {
      await one("DELETE FROM sessions WHERE id=?", sid);
      cookie("", 0);
      return send({});
    }
    if (op === "register" || op === "login") {
      const ip = req.socket?.remoteAddress || "local";
      const recent = (attempts.get(ip) || []).filter(
        (t) => Date.now() - t < 60000,
      );
      if (recent.length >= 15) return fail("Try again in one minute", 429);
      attempts.set(ip, [...recent, Date.now()]);
      if (
        typeof name !== "string" ||
        !/^[-a-z0-9_]{3,30}$/.test(name) ||
        typeof password !== "string" ||
        password.length < 12 ||
        password.length > 128
      )
        return fail("Use a valid username and 12–128 character password");
      const old = await one("SELECT salt,digest FROM users WHERE name=?", name);
      const salt = old?.salt || token(),
        hash = await derive(password, salt);
      if (op === "register") {
        const created = await one(
          "INSERT OR IGNORE INTO users(name,salt,digest,profile) VALUES(?,?,?,'{}') RETURNING name",
          name,
          salt,
          hash.toString("hex"),
        );
        if (!created) return fail("Username unavailable", 409);
      } else if (!old || !timingSafeEqual(hash, Buffer.from(old.digest, "hex")))
        return fail("Incorrect username or password", 401);
      const id = token();
      await one(
        "INSERT INTO sessions VALUES(?,?,unixepoch()+2592000)",
        id,
        name,
      );
      cookie(id, 2592000);
      return send({ name });
    }
    if (op === "create") {
      if (
        !Array.isArray(films) ||
        !films.length ||
        films.length > 12 ||
        !films.every((i) => Number.isSafeInteger(i) && i > 0)
      )
        return fail();
      const id = token(),
        host = token();
      await one(
        "INSERT INTO rooms(id,films,host,expires) VALUES(?,?,?,unixepoch()+86400)",
        id,
        JSON.stringify(films),
        host,
      );
      return send({ room: id, seat: host });
    }
    if (op === "join") {
      const guest = token();
      const row = await one(
        "UPDATE rooms SET guest=? WHERE id=? AND guest IS NULL AND expires>unixepoch() RETURNING id",
        guest,
        room,
      );
      return row
        ? send({ seat: guest })
        : fail("This room is full or expired", 409);
    }
    if (op === "room" || op === "vote") {
      const r = await one(
        "SELECT * FROM rooms WHERE id=? AND expires>unixepoch()",
        room,
      );
      if (!r || !seat || (seat !== r.host && seat !== r.guest))
        return fail("Room unavailable", 403);
      const col = seat === r.host ? "a" : "b",
        deck = JSON.parse(r.films);
      if (
        op === "vote" &&
        ["0", "1"].includes(choice) &&
        index === r[col].length &&
        index < deck.length
      ) {
        await one(
          "UPDATE rooms SET " +
            col +
            "=" +
            col +
            "||? WHERE id=? AND length(" +
            col +
            ")=?",
          choice,
          room,
          index,
        );
        r[col] += choice;
      }
      return send({
        films: deck,
        count: r[col].length,
        other: r[col === "a" ? "b" : "a"].length,
        joined: !!r.guest,
        matches: deck.filter((_, i) => r.a[i] === "1" && r.b[i] === "1"),
      });
    }
    const session = await one(
      "SELECT name FROM sessions WHERE id=? AND expires>unixepoch()",
      sid,
    );
    if (!session) return op === "me" ? send({}) : fail("Sign in again", 401);
    if (op === "save") {
      if (
        body.name !== session.name ||
        !body.patch ||
        JSON.stringify(body.patch).length > 1000000
      )
        return fail();
      await one(
        "UPDATE users SET profile=json_patch(profile,?),rev=rev+1 WHERE name=?",
        JSON.stringify(body.patch),
        session.name,
      );
    }
    const u = await one(
      "SELECT name,profile,rev FROM users WHERE name=?",
      session.name,
    );
    send({ ...u, profile: JSON.parse(u.profile) });
  } catch {
    fail("Could not complete the request", 503);
  }
}
