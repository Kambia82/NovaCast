# NovaCast — Working Notes for Claude

**The app is being renamed to FishINtuition and shipped to the App Store and Google Play (Capacitor, one codebase).** The plan, decisions, never-port list, and the phase order with live status are in `FISHINTUITION_PORT.md`. Read it before any port or rename work. The prototype snapshot in `reference/fishintuition/` is read-only: never build, run, or edit it.

**Read `NOVACAST_BLUEPRINT.md` first.** It is the product source of truth (direction, architecture guardrails, feature roadmap, priority order). This file is the condensed version plus a live status snapshot — update the status section as work lands, but resolve any conflict in favor of the blueprint, not this summary.

## Non-negotiable guardrails

- Firebase/Firestore is the backend. **Never** reintroduce Supabase — no `@supabase/supabase-js`, no `supabase.from(...)` calls, no Supabase env vars, no Supabase tables as a fallback. (`lib/supabase.ts` is unused dead code left in place; do not build on it.)
- Don't redesign NovaCast into a new concept, collapse it back into a single-flow wizard, remove existing menus/flows, or migrate architecture — unless explicitly instructed.
- Don't force accounts, catch logging, or history on users. Every advanced capability (login, voice coach, catch log, tackle analytics) must stay optional; the "open app → find water → fish → leave" path must keep working with zero setup.
- Don't build a social/community feed. NovaCast answers "what should I do right now," not Fishbrain.
- Don't pre-decide monetization. No feature gating without real user data (see blueprint §21-23).

## Staying on focus (how to read the owner's messages)

The owner thinks out loud, often by speech-to-text, and layers ideas. **Not every message is a directive.** Before acting on a message, decide what kind it is:

| Kind | Typical signals | What to do |
|---|---|---|
| **Directive** | "do / build / fix / add / proceed / go ahead / yes / sure" in reply to an offer | Do it, within the current focus unless it explicitly names a new one. |
| **Question** | "how does…", "what would it take…", "in theory…", "why…" | Answer it. Don't change code. Offer an action in one line if one fits. |
| **Suggestion / idea** | "maybe…", "what if…", "it would be cool if…", "I want to eventually…" | Discuss briefly. If it isn't asked for now, add it to the Parking lot below. Don't start building it. |
| **Clarification / correction** | "I meant…", "no, …", "also, …" about the current task | Apply it to the current task. Not a new priority. |
| **Context** | background, how they use the app, experiences | Absorb it. Use it in the current work. No action on its own. |

Rules:
- **Don't switch priorities on your own.** Keep the Current focus below until the owner explicitly changes it. A new idea doesn't replace the current focus. Weave it in only when it's small and directly serves the current focus; otherwise park it.
- **When unsure whether something is a directive, treat it as a question or suggestion:** answer, then offer the action in one line. Ask a short question only if guessing wrong would waste real work.
- **Don't abandon work midway.** If the owner does redirect, finish the step in progress or state exactly where it stopped, and record it here.
- **Blueprint priority order stands** unless the owner reorders it explicitly.
- When work happens, end the reply by saying where the current focus stands.
- Update "Current focus" and "Parking lot" in this file when they change.
- **One phase per branch/PR** (phases in `FISHINTUITION_PORT.md`). Don't combine phases.
- **Wait for the owner's go-ahead** after the inspect/diagnose step before implementing a phase.
- **Never claim something works unless it was tested.** For anything a clean build can't prove (GPS, maps, voice, AI, native builds, live Firebase), tell the owner exactly what to check on their phone.
- Update the status section of this file and the phase table in `FISHINTUITION_PORT.md` as work lands.
- **Standing merge permission (owner, 2026-11-14): "Merge your own work when it's tested, and tell me after."** For work the owner already asked for: build it, test it, open the PR, merge it yourself, confirm the deploy actually ran (trigger the workflow manually if GitHub doesn't start it), then tell the owner in plain words that it's live and exactly what to check on the phone. Don't ask the owner to "merge". **Still ask first** for anything that costs money, deletes files/branches/data, changes direction (rename, cleanup, new phase, a feature not yet given a go-ahead), or that couldn't be tested.

### Current focus (set 2026-11-13)

**Phase 0 — get the server side live and field-tested** (Priorities 1, 5, 7). Next after it: Phase 1, the FishINtuition rename.
1. ✅ PR #3 merged to `main` (2026-11-13).
2. ✅ **`nearbyWater` deployed** in run #39 (2026-11-13): "Successful update operation", live at `https://us-central1-novacast-26e4c.cloudfunctions.net/nearbyWater`; cleanup policy configured. `coach` failed only because the `ANTHROPIC_API_KEY` secret doesn't exist yet (expected, non-blocking). Not yet confirmed working from a phone. (The Cloud Build failures CI printed are old, Oct 21–22, for an unrelated `weather` function; the log step should be narrowed to the current run's builds.)
3. ✅ Owner's first phone test (2026-11-13): Recon found 25 real waters at the real location with the new source/access labels. Owner feedback: too many "Unnamed", dead end after tapping a lake, too St. Louis-centric. **Fixed on PR #4 (Recon flow), awaiting phone re-test:** nearest-first search, better names, Directions + Fish Here, nationwide city search.
4. Owner decides the AI provider; for the current Claude build, adds the `ANTHROPIC_API_KEY` secret and grants Secret Accessor.
5. Phone field test: Recon (the Priority 5 checklist) and the AI coach with headphones.

### Open decisions (owner)

- **AI provider:** compare before choosing (Claude is what's built). See `FISHINTUITION_PORT.md` → Decisions.
- **Paid AI coach:** override blueprint §21–23 and plan a paid coach, or the middle path (switchable, not gated yet, plus a daily limit for cost).
- **Personal touches list** in `FISHINTUITION_PORT.md`: confirm or extend.

### Owner-approved feature list (2026-11-14) — build one at a time, in this order, each with its own go-ahead and PR

From the owner's June 2026 Gemini brainstorm (`attached_assets/`: a 12-page PDF of chat screenshots, one screenshot, one pasted text — all the same conversation). The owner wants all of them. Items 1–3 finish Recon (Phase 0). Whether 4–9 come before or after the rename (Phase 1) is the owner's call.

1. **Save a spot from Recon** to a private list (today a found pond can't be kept).
2. **Color-coded access on the Recon map:** green = inside a mapped public park/conservation area, yellow = unknown, red only where mapped as private. Builds on the "Can I fish here?" check. Never claim exact property lines.
3. **Satellite view toggle** on the Recon map (free imagery), to see shoreline, trees and where to stand.
4. **Seasonal home screen** ("It's December: bass are deep and slow, crappie are schooling").
5. **"Ask" bar on the home screen**, and the AI coach **links to the app's own tutorials**. Needs the AI key.
6. **Lure / live bait toggle** and "upgrade to artificial" tips.
7. **Trip Planner for multiple anglers and multiple target fish** (e.g. one baitcaster + one spinning reel, bass and bluegill → one plan with a section per angler). Add to the wizard; don't replace it.
8. **Auto-refresh when the angler travels** 20+ miles.
9. **"Rig It Right" mini-game** (drag hooks/weights/lures to build a rig) — the "Fun" in Learn & Fun.

10. **"Where to stand" (owner idea, 2026-11-14).** Two layers. (A) From data NovaCast already has: the lake outline + current wind + time of day → mark the windblown bank, points/coves, shaded bank, and mapped inlets/dam, each with a one-line reason. Free and deterministic; it can't see trees, docks or walkable bank, and must say so. (B) Optional "Ask the AI to look at this lake": send the satellite image to the vision model for docks, laydowns, open bank vs. brush, weed edges. Costs per use, imagery may be old; label it "from a satellite photo, check when you get there". Depends on #3 (satellite view) and the AI key. Build A before B.

**Dropped by the owner (2026-11-14): the fishing-pressure/crowd heat map and exact property lines.** Don't build them.

Once this list is in `main`, `attached_assets/` is no longer the only record of these ideas and can be archived in the cleanup.

### Parking lot (ideas raised, not scheduled — don't start without a go-ahead)

- Lake data from state agencies (e.g. Missouri Dept. of Conservation stocking, surveys, size/creel limits) feeding Lake Snapshot and the coach. This is the biggest differentiator vs. general chatbots.
- AI coach uses the angler's own catch history ("what worked for you here in similar conditions").
- Anonymized aggregate "what's working at this water" (not a social feed; needs users and privacy rules first).
- Consolidate Learn & Fun vs. Tacklebox Field Guide (knots/bait/reels duplicated).
- Firebase App Check on the `coach` endpoint (stronger abuse protection than the in-memory rate limit).
- Stream coach replies sentence by sentence to cut voice latency.
- Catch Log photos (needs Firebase Storage + auth).
- Easy sharing with passersby: a short, memorable web address (e.g. a FishINtuition domain) and a QR code, usable before the store listings exist.
- Side-by-side AI provider test: the same 10 real on-the-bank questions to Claude, Gemini, ChatGPT; compare quality, speed, cost, privacy terms.
- "Copy for Claude / Gemini" button: copies the current spot, weather, plan and gear so the owner can use the Claude or Gemini apps they already pay for.
- Real moon phase / sunrise / sunset (computed, never hardcoded), saved game plans, more species.
- **Known bug, fix waiting on the owner's "fix the moon":** the Game Plan wizard's moon phase is about two weeks off (its date math is missing the calendar correction; it showed "Full Moon" on 2026-11-13, a waxing crescent), and its "feeding windows" are fixed clock times, not calculated.
- Project cleanup (no app changes): delete stale branches (12 on GitHub, incl. the superseded `claude/fishintuition-port-setup`), move old duplicate top-level docs (`CURRENT_ARCHITECTURE (copy)*.md`, `DATABASE_MAP (copy).md`, `REFACTOR_RECOMMENDATIONS.md`, `DESIGN_PROPOSAL.md`, `replit.md`, …) into `archive/`, and keep three living files: the blueprint, the port plan, and a short plain-English `STATUS.md`. Waiting on the owner's "clean it up".
- Free "public land" layer from PAD-US (USGS protected areas) to complement the OpenStreetMap park check; state agency data (Missouri first) for species, stocking and regulations in the Lake Snapshot.
- Real water temperature from USGS stream/lake gauges (nationwide where gauges exist) to improve lure picks.
- Game Plan step 6 "Find Water Near Me" still searches only the curated list; it now offers the Recon map when nothing is found. Could use Recon results directly.

## Development workflow (blueprint §25)

For any non-trivial change: **(1) inspect** what already exists (implemented/partial/broken/missing, existing components/services/data) → **(2) diagnose** in plain language before touching code (what's broken, what already solves part of it, smallest fix, files involved) → **(3) implement only the approved scope** → **(4) verify** with typecheck/build/tests, and say plainly when something (GPS, maps, live Firebase, weather/GIS APIs) can only be confirmed on a real device/deployment, not from a clean build.

## Current status vs. blueprint priorities

- **Priority 1 (location/water discovery works)** — Code-complete, not yet device/live-verified. Fixed 2026-08-10 on `claude/novacast-location-diagnosis-qql77p`: `App.tsx` was still calling the legacy Supabase client for `waterBodies`/`adminLakes`/`customLakes` while the rest of the app had already moved to Firestore (`services/database/`) — that silent failure was the shared root cause behind Recon's "Couldn't reach map data," the Wizard Step 6 "No known spots in our database," and the missing St. Louis favorites list. Switched to the Firestore service layer; hardened Overpass/Nominatim calls in `NovaCastRecon.tsx` and `NovaCastWizard.jsx` with timeouts and real error surfacing instead of one generic message. 2026-08-11: replaced the browser-direct Overpass call as Recon's *primary* discovery source with a Firebase Cloud Function (`functions/`, endpoint `nearbyWater`) that queries USGS 3DHP server-side — see Priority 5 below for why and how. Overpass is now a silent fallback only. **Still needed:** confirm on the live deployment that GPS prompts, nearby-water results, and map rendering actually work end to end — see Priority 5 for the specific field-test checklist.
- **Priority 2 (selected waterbody feeds lake info/weather/Game Plan/On the Bank)** — 2026-11-13: fixed a fabricated pressure trend. The weather auto-fill (App.tsx and Wizard) used to label any single reading of 1009–1013 hPa as "falling". Now `lib/weather.ts` compares the current reading against OpenWeatherMap's ~3h forecast (same free key) and leaves pressure unset if no trend can be measured. "Rising" was added to the Conditions panel. On the Bank / Game Plan results now add Plan A→B→C with "switch when" triggers, "Start Simple" beginner guidance, retrieve speed, and a "Fish aren't biting?" panel (all in `data/recommendations.ts` / `data/troubleshooting.ts`). Live OpenWeatherMap forecast behavior is not verified from the sandbox. Otherwise not yet audited against the blueprint's fuller vision (lake snapshot, richer environmental model). Existing wiring (`getLocSpots`/`getLocSpecialRegs`/`getLocCoords`/`getLocSpecies` in `App.tsx`) predates this pass and should be re-checked, not assumed correct.
- **Priority 3 (Tackle Box / Catch Log / tutorial system actually work)** — Audited 2026-08-11. Findings:
  - Tackle Box save/persist (`App.tsx` + `NovaCastTacklebox.tsx`) — works correctly, no bug found. **2026-11-13:** manual gear entry added (`NovaCastGear.tsx`, Tacklebox → Saved Gear → My Gear). It covers add/edit/delete/favorite with type, size, color, brand, rod, reel, line type/lb, species and clarity. It's stored in localStorage `novacast_gear` and matched into recommendations via `matchOwnedGear()` ("From Your Tacklebox" card, "IN YOUR BOX" on Plan A/B/C).
  - Catch Log — **built 2026-11-13** (`NovaCastCatchLog.tsx`). It's optional, opened from a quiet "Caught one? Log it" link in Game Plan, the Voice Coach's "Fish on!", or Tacklebox → Catches. It pre-fills only what NovaCast actually has (water, species, set/fetched conditions, weather summary, coords), and is stored in localStorage `novacast_catches`. No photo yet (localStorage is unsuitable), and no Firestore sync until Priority 6.
  - Tutorial/reference system — two divergent implementations live side by side: `NovaCastReference.tsx` (via "Learn & Fun" tile) and a second, different Reels/Knots/Bait/Read-Water dataset inside `NovaCastTacklebox.tsx`'s own "Field Guide" tab (via "Tacklebox" tile). Both work, but give inconsistent instructions for the same topics (e.g. two different backlash write-ups). Not yet consolidated — worth doing before/alongside Priority 4's troubleshooting section, which should reuse the backlash content already in `NovaCastTacklebox.tsx` rather than writing a third version.
  - **Fixed:** the "Game Plan" home tile led to a dead-end pre-wizard screen (`renderLocationSearch` in `App.tsx`) whose "Find Near Me" button and city/zip input did nothing but discard input and jump to Wizard Step 0. Removed the stub; "Game Plan" now opens the wizard directly, where the real (already-working) location step lives at Step 6.
- **Priority 4 (Line Masterclass + troubleshooting)** — Line Masterclass **done** (`NovaCastReference.tsx`, `🧵 Line` tab). Troubleshooting section — **done 2026-11-13**: `🛠️ Fix It` tab in `NovaCastReference.tsx` covers backlash, snagged lure, bottom fouling, line problems, stuck in cover, and "fish aren't biting". All content lives in `data/troubleshooting.ts`; the Tacklebox baitcaster card now renders the same `BACKLASH_PREVENTION`/`BACKLASH_RECOVERY` data (one backlash source, not two). The broader Reference vs. Tacklebox Field Guide duplication (knots/bait/reels) is still not consolidated.
- **Priority 5 (USGS 3DHP investigation)** — Implemented 2026-08-11. `nationalmap.gov` is unreachable from this dev sandbox (proxy policy block, confirmed via explicit `403 Host not in allowlist` response) — CORS/browser-reachability of the raw 3DHP service could not be verified, so per explicit instruction the implementation does not call 3DHP from the browser at all. Instead: `functions/src/discovery.ts` runs on Firebase Cloud Functions (`nearbyWater` HTTP function, `us-central1`, Node 22, 1st-gen) and does runtime layer discovery against `https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer` — no hardcoded layer ID, no assumed field names; it reads the FeatureServer's own layer directory to find the polygon-geometry layer named "Waterbody", then reads that layer's field list to find name/type fields by pattern rather than assuming exact names. Area is always computed from returned polygon geometry (never trusts a possibly-wrong-unit area field). The discovery+query+normalize logic was verified against synthetic 3DHP-shaped mock responses (layer discovery correctly ignores decoy layers, area/distance math cross-checked by hand, unnamed features kept not discarded) — this proves the logic is correct, **not** that the live service behaves as expected. `NovaCastRecon.tsx` calls this function as the primary discovery source; Overpass remains as a silent fallback if the function errors or returns zero results (not removed, per instruction). Three-way error states implemented (offline / service unreachable / zero results) replacing the old blanket "network error" message.
  - **2026-09-14:** confirmed via CI logs that the `nearbyWater` Cloud Function had never successfully deployed — every "Deploy Cloud Functions" step since `c9941a0` failed with `iam.serviceAccounts.ActAs` denied on `novacast-26e4c@appspot.gserviceaccount.com`. Hosting deploys were unaffected throughout.
  - **2026-10-04:** multi-step IAM fix on the CI identity `firebase-adminsdk-fbsvc@novacast-26e4c.iam.gserviceaccount.com` across several deploy attempts: (1) granted Service Account User, but a first attempt mistakenly put it on the App Engine default account instead and briefly broke Hosting deploys; (2) corrected by adding Firebase Hosting Admin to `firebase-adminsdk-fbsvc` directly (run #36 confirmed Hosting fixed); (3) Cloud Functions deploy still failed, missing Service Usage/Cloud Build/Artifact Registry access, so the Owner granted the broader **Editor** basic role instead of chasing each one (run #37: deploy got past all API checks and source upload into the actual Cloud Build step — furthest yet); (4) that run then failed on a *different* account — the project's **default Compute Engine service account** (`835991444624-compute@developer.gserviceaccount.com`), which Cloud Build runs as to package a Gen 1 function and lacked **Storage Object Viewer** on the build source bucket (a known gap on newer GCP projects that no longer auto-grant Editor to this account). Owner granted that role; re-verifying on the next run.
  - **2026-11-13:** run #39 deployed `nearbyWater` successfully, the first confirmed deploy in CI logs since the IAM fixes.
  - **Field test still required** (the function is now deployed): Android phone → Recon → Enable Location → confirm polygons render on the Leaflet map and are selectable, tested against Pressler, subdivision/neighborhood ponds, a known larger lake, a previously-working spot, and a previously-failing spot.
- **Priority 6 (optional Firebase Auth)** — Not started.
- **Priority 7 (AI voice coach)** — **AI version built 2026-11-13.** `NovaCastVoiceCoach.tsx` (optional card on Game Plan / On the Bank) takes free-form questions by voice or typing and sends them, with the live context, to a new Cloud Function, `coach` (`functions/src/coach.ts` + `index.ts`). That function calls Claude (`claude-opus-5-5`, effort `low`, with server-side refusal fallback enabled). The context includes location (rounded to ~100 m), auto-pulled weather (the coach triggers the weather auto-fill on start), set conditions, curated lake species/regs, saved gear, and the on-screen plan. The system prompt keeps answers short and speakable, uses general angling knowledge freely, and refuses to invent lake-specific facts, regs, or weather numbers. Hands-free mode re-listens after each spoken answer. "Fish on" opens the catch log locally. If the function is unreachable, it falls back to the built-in offline answers. The API key lives only in Firebase Secret Manager (`ANTHROPIC_API_KEY`), never in the browser. The endpoint allows only NovaCast's origins and localhost, caps body/turn sizes, and rate-limits to 30 requests per IP per 10 min per instance (in-memory; App Check would be the stronger follow-up). Verified with a fake Claude client and a mocked endpoint in the browser; **not yet verified against the real API or on a phone.** **Blocked on:** the `ANTHROPIC_API_KEY` secret (Cloud Functions deploys work since run #39) — it must be created and the Gen 1 runtime account (`novacast-26e4c@appspot.gserviceaccount.com`) given Secret Manager Secret Accessor. CI now deploys `nearbyWater` and `coach` as separate steps (`coach` non-blocking) with `--force` for the cleanup-policy error. Also fixed `public/sw.js` intercepting POSTs (it tried to cache them, which throws). CI also now prints the failing Cloud Build logs into the GitHub Actions log when a functions deploy fails (step "Show Cloud Build logs for failed functions deploy"), and the workflow can be re-run manually (`workflow_dispatch`).
- **Recon source badges (2026-11-13):** each Recon result now shows its real source (USGS 3DHP / OpenStreetMap / NovaCast database) and an "Access unknown" note. No curated record stores access info, so nothing is labeled as verified public access.
- **Recon flow + nationwide (2026-11-13, PR #4):**
  - `functions/src/discovery.ts`: searches outward in rings (3 km → 8 km → 15 mi, stops at 25) so the nearest water always comes back. Before, one 15-mile query returned an arbitrary 50 and could drop the closest ponds. Tested against a fake USGS server only.
  - `NovaCastRecon.tsx` names, in order: curated NovaCast name (curated point inside the USGS outline, or within 0.3 mi) → OpenStreetMap name for the same water (background lookup) → nearest road/place, e.g. "Pond off Smizer Mill Rd, Fenton" (OpenStreetMap reverse lookup, filled in automatically down the list for the closest 15, about 1 per second per OpenStreetMap's limit; a tapped pond goes first; never just a county) → "Pond (no official name)". Never invents a name. Owner's 2nd phone test (2026-11-13) confirmed nearest-first results and outlines on the map; it showed the first version's labels were useless ("near Saint Louis County") and only appeared on tapped ponds, which led to this road-label change.
  - Each result gets **Directions** (Google Maps; Apple Maps on iPhone) and **Fish Here**. Fish Here hands the water to `App.tsx` (`fishHere`): workspace header, kind/size/source line, weather pulled for the lake's own coordinates, "where to set up" tips for that kind of water, and the AI coach context.
  - Weather auto-fill now uses the selected water's position when one is set, else the device.
  - Nationwide: the wizard city search no longer appends "Missouri"; St. Louis favorites show only near St. Louis (or behind a toggle when location is unknown); the satellite fallback no longer opens St. Louis; generic copy no longer says "STL". Curated St. Louis lakes and their tips are unchanged.
  - Bugs fixed along the way: the wizard city box lost focus after every letter (only the first letter could be typed on a phone); `getCustomSpots` ignored the pond type whenever notes were empty.
  - Verified with mocked services in a headless browser (15 checks), plus the earlier regression and AI-coach suites. **Needs a phone re-test.**
- **Recon step 2: real lakes first + "Can I fish here?" (2026-11-13, PR #6):**
  - **First live test of the water search** (from a new `novacast` cloud environment that allows `3dhp.nationalmap.gov`, `nominatim.openstreetmap.org`, `overpass-api.de`). Near Murphy, MO there are 903 waters within 15 mi and only 48 have an official (GNIS) name. Popular lakes such as Preslar, Walker and Simpson have no USGS name; their names come from Google or OpenStreetMap. The nearest-25 list was all within 3.5 mi and mostly 0.1–1 acre ponds, so real fishing lakes a few miles out never showed.
  - `discovery.ts` now also returns every named water and every water of about 5+ acres (`areasqkm >= 0.02`) in the full radius, plus the nearest 25 of any size, capped at 120. Live result: 120 waters in 2.8 s, ~120 KB, out to 14 mi.
  - Recon list: unnamed ponds under 1 acre fold behind "Show N small ponds" (still drawn on the map).
  - Tapped water → "Can I fish here?": one OpenStreetMap query checks whether the water is inside a named park, nature reserve, protected area or recreation ground (private/members flagged), and lists piers, boat ramps and marked fishing spots nearby. Labeled as community data; "posted signs always win".
  - "See photos & reviews on Google Maps": a free link-out (name, or coordinates for unnamed water). No Google API, nothing copied.
  - `overpass-api.de` can't be reached from the cloud sandbox even when allowed (the connection drops during setup), so the access check and OpenStreetMap names are verified with mocks only (22 Recon browser checks). **Phone test required.**
- **Recon map fixes from the owner's 3rd phone test (2026-11-14, PR #7):** the phone test confirmed real lakes in the list and useful road labels ("Pond off Scheel Lane, San Luis Hills"). Three problems, fixed:
  - Map too zoomed out → opens framed on the angler plus the 3 nearest waters; tapping a water frames angler + water with a dashed line; a "Me" button recenters; the "you" dot follows the device (`watchPosition`) while the map is open, without re-running the search.
  - Bright paper map in a dark app → same OpenStreetMap tiles, darkened with a CSS filter (`.recon-tiles` in `index.css`), brighter water outlines, selected water in amber, taller map. Checked in a real screenshot with live tiles and live USGS data.
  - "Couldn't check public access" → all OpenStreetMap (Overpass) calls now go through one helper: one request at a time (the names lookup and the access check were competing), with two backup servers (`overpass.kumi.systems`, `overpass.private.coffee`), plus a "Try again" link. **None of the three servers answers from the cloud sandbox, so this is still unverified live; if it keeps failing on the phone, the next step is a server-side public-land check (PAD-US) in the Cloud Function.**
- **Priority 8 (paywall feedback collection)** — Not started.

## Key architecture pointers

- Data access layer: `artifacts/novacast/src/services/database/` (`waters.ts`, `admin.ts`, `customLakes.ts`, barrel at `index.ts`) — Firestore collections `waters`, `adminWaters`, `customLakes`. This is the only sanctioned way to read curated water data; don't call Firestore directly from components.
- Firebase client: `artifacts/novacast/src/lib/firebase.ts`.
- Location entry points: `NovaCastRecon.tsx` (GPS/Overpass + Nominatim manual search + Leaflet map), `NovaCastWizard.jsx` Step 6 (Game Plan "Where Are You Fishing?"), `App.tsx` (`startOnTheBank`, `startWithGPS`/`searchByZip` → wizard).
- Tutorial/reference system: `NovaCastReference.tsx` — single file, `TABS` array + matching data array + `*Tab()` render function per category. Add new categories this way, not a new component tree.
- Recommendation engine: `data/recommendations.ts` — pure functions, no DB queries.
