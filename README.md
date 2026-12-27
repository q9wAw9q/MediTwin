# MediTwin

An interactive digital laboratory for the human body: explore a 3D figure layer by layer, take organs apart, watch how
they work, simulate how habits line up with general guidance, and ask Medi AI questions.

**MediTwin is for education.** It doesn't diagnose, treat or predict anything about anyone's health.

## What's inside

| Area | What it does |
| --- | --- |
| Explore Body | Rotate, zoom, pan, search, label and click ten organs and hundreds of named structures. Seven systems toggle on and off. External, muscular, skeletal and internal views, plus "Look beneath" to peel the skin away. |
| Organ pages | Take-apart model, narrated step-by-step animation with flow arrows, functions, conditions, habits and a quiz for each organ |
| Body Systems | Seven systems, each with a 3D process animation |
| Health Simulator | Before and after scenarios scored by simple, documented teaching rules |
| Medi AI | Claude with the MediTwin library as context, or the library alone when no key is set |
| Learning Centre | 24 lessons, eight interactive diagrams, quizzes, learning paths, XP, streaks, achievements and a timed 3D challenge |
| My Progress | Stats, charts, favourites and history |

## Technology

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide, Three.js, React Three Fiber, Drei,
Recharts, Zustand, Zod, Supabase and the Anthropic SDK.

## Run it locally

You need Node.js 20.9 or later.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Nothing else is required: progress is saved in the browser and Medi AI answers from the
curated library.

| Command | Purpose |
| --- | --- |
| `npm run build`, `npm start` | Production build and server |
| `npm test` | Unit, content and database tests (Postgres runs in memory) |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm run models:build -- <dir1> <dir2>` | Rebuild the 3D models from source data |
| `npm run db:seed-file` | Regenerate `supabase/seed.sql` from `src/data` |

## Environment variables

Copy the example file, fill in what you want and restart the server.

```bash
cp .env.example .env.local
```

| Variable | Needed for | Where it's used |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Live Medi AI and personalised path ordering | Server only |
| `ANTHROPIC_MODEL` | Using a different Claude model | Server only |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Accounts and sync | Browser |

Settings > Services in the app shows which services are configured.

## Configure Medi AI

1. Create an API key in the [Claude Console](https://platform.claude.com/) and set `ANTHROPIC_API_KEY`.
2. Restart the server. The Medi AI header changes from "Library mode".

- Calls are made only from `src/app/api`. The key never reaches the browser.
- The default model needs an organisation with 30-day data retention. If yours has zero retention, set `ANTHROPIC_MODEL`
  to a model your organisation can use.
- `src/lib/safety.ts` handles emergencies, self-harm, dosage and diagnosis requests **before** any model call, with fixed
  answers. It's a keyword filter and won't catch every phrasing, so the system prompt repeats the same rules.
- If the service fails or refuses, the app answers from the library and says so.
- The rate limiter is held in memory per server instance. For a public launch, add a shared limit (for example Vercel
  Firewall rules) and a spend limit in the Console.

## Configure Supabase

1. Create a project and run `supabase/migrations/0001_init.sql`, then `supabase/seed.sql`, in the SQL editor.
2. Set the two `NEXT_PUBLIC_SUPABASE_*` variables and restart.
3. Under Authentication > URL Configuration, set the site URL to your own domain so confirmation emails link back.

Sign-in appears under Settings. Every personal table has row level security, so people can only reach their own rows.
Lessons, organ views, quiz results, simulations, favourites and daily totals sync. Conversations with Medi AI stay in
the browser. The simulator's lifestyle settings are saved to the account, so mention this in your privacy notice.

## 3D anatomy models

Models live in `public/models` as Meshopt-compressed GLB files (about 8.6 MB in total, loaded only when needed). They're
adapted from BodyParts3D, © The Database Center for Life Science, CC BY 4.0. See
[ATTRIBUTION.md](public/models/ATTRIBUTION.md) for changes and limits. Keep the credit if you reuse them.

The spinal cord, body nerves and flow arrows are schematic. The app labels them that way.

### Add or replace a model

1. Check the licence allows redistribution, and record it in `ATTRIBUTION.md`.
2. Model in metres, Y up, facing +Z, in the same body space as the other files. Each mesh node needs
   `extras.layer` (a layer name) and `extras.parts` (rows of `[name, firstTriangle, triangleCount]`), which is what makes
   structures nameable.
3. The simplest route is to add a `write('systems/...', { ... })` block to `scripts/anatomy/build.mjs`. It simplifies,
   compresses and updates `src/data/anatomy-manifest.json`. The script's header says where to get the source data.
4. Add the file to `SYSTEM_FILES` and give its layers colours in `src/lib/anatomy.ts`.
5. Run `npm test`. It checks that every file, layer and path exists.

## Project layout

```
src/app            Routes, plus /api/chat, /api/path and /api/status
src/components     Interface, grouped by feature. All 3D code is in components/three
src/data           Organs, systems, lessons, facts, questions and sources
src/lib            Simulation rules, safety, retrieval, progress, storage
src/lib/ai         Claude integration (server only)
scripts/anatomy    3D model pipeline
supabase           Schema, security policies and seed data
tests              Vitest suites
```

The simulator's rules and weights are in `src/lib/simulation.ts` and are shown to users under "How the rules work".

## Deploy to Vercel

1. Push the project to a Git repository and import it in Vercel. No build settings are needed.
2. Add the environment variables you use, then deploy.
3. Check Settings > Services on the live site.

Any host that runs Node.js also works with `npm run build` and `npm start`.

## Limits to know about

- Health content was written for this project from the public sources it cites. Have a qualified reviewer check it before
  using it in teaching.
- The simulator's numbers show how closely habits match general guidance. They aren't validated health measures.
- Voice explanations use the browser's own voices, which vary by device.
- The 3D views need WebGL 2. Without it, the written content still works.
