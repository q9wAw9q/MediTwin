import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
/** Runs the real migration and seed in Postgres (WASM) with stand-ins for the parts Supabase provides. */
const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b"; let db: PGlite;
const as = async <T>(role: string, uid: string | null, f: () => Promise<T>) => { await db.exec(`set role ${role}; select set_config('test.uid', '${uid ?? ""}', false);`); try { return await f(); } finally { await db.exec("reset role"); } };
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  await db.exec(fs.readFileSync("supabase/migrations/0001_init.sql", "utf8")); const seed = fs.readFileSync("supabase/seed.sql", "utf8"); await db.exec(seed); await db.exec(seed);
  await db.exec(`insert into auth.users values ('${A}', 'a@example.com', '{"name":"Ada"}'), ('${B}', 'b@example.com', null)`);
});
const put = (uid: string) => db.query(`insert into public.user_progress (user_id, lesson_id, completed_at) values ('${uid}', 'heart-pump', now()) on conflict (user_id, lesson_id) do update set completed_at = excluded.completed_at`);
describe("database", () => {
  it("seeds the library and creates profiles", async () => { expect((await db.query<{ n: number }>("select count(*)::int n from public.lessons")).rows[0].n).toBe(24); expect((await db.query("select name from public.profiles order by email")).rows).toEqual([{ name: "Ada" }, { name: "" }]); });
  it("lets people write and read only their own rows", async () => {
    await as("authenticated", A, () => put(A)); await expect(as("authenticated", B, () => put(A))).rejects.toThrow(/row-level security/);
    expect((await as("authenticated", A, () => db.query("select * from public.user_progress"))).rows).toHaveLength(1); expect((await as("authenticated", B, () => db.query("select * from public.user_progress"))).rows).toHaveLength(0);
    expect((await as("authenticated", B, () => db.query("select * from public.profiles"))).rows).toHaveLength(1);
  });
  it("lets signed-out visitors read the library and nothing else", async () => { expect((await as("anon", null, () => db.query("select id from public.organs"))).rows).toHaveLength(10); for (const t of ["profiles", "user_progress", "quiz_results", "simulations", "favourites"]) await expect(as("anon", null, () => db.query(`select * from public.${t}`))).rejects.toThrow(/permission denied/); });
  it("blocks edits to the library and to profile emails", async () => { await expect(as("authenticated", A, () => db.query("update public.organs set name = 'x'"))).rejects.toThrow(/permission denied/); await expect(as("authenticated", A, () => db.query("update public.profiles set email = 'x'"))).rejects.toThrow(/permission denied/); await as("authenticated", A, () => db.query(`update public.profiles set name = 'New' where id = '${A}'`)); });
  it("rejects invalid data", async () => { const bad = (q: string) => expect(as("authenticated", A, () => db.query(q))).rejects.toThrow(/check constraint/); await bad(`insert into public.quiz_results (user_id, quiz_id, score, total) values ('${A}', 'x', 4, 3)`); await bad(`insert into public.favourites (user_id) values ('${A}')`); await bad(`insert into public.activity_days values ('${A}', current_date, -1, 0)`); });
});
