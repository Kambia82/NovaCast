# FishINtuition Port Plan

> Status: **Adopted** — 2026-11-13. Combines two plans written the same day: the decisions and phase order from branch `claude/fishintuition-port-setup` (official), and the detailed prototype audit that shipped with PR #3 (Appendix A). Read `CLAUDE.md` and `NOVACAST_BLUEPRINT.md` first; every guardrail there still applies. This file adds the rename, the native-app goal, and the plan for bringing over features from the FishINtuition prototype.

## What this is

Two codebases exist:

- **This repo (NovaCast)** — React/Vite/TypeScript web app on Firebase. Real backend: Firestore curated waters, the `nearbyWater` Cloud Function (USGS 3DHP), Overpass fallback, Leaflet map, real weather. Holds Kristina's personal touches. **This is the product.**
- **FishINtuition prototype** — native Android/Kotlin app generated in Google AI Studio, copied to `reference/fishintuition/` (read-only). Sophisticated UI and feature design, but most of its data layer is fake (see "Never port").

**Goal:** one app, named **FishINtuition**, built from this repo, gaining the prototype's sophistication without losing NovaCast's personal touches, shipped to the **Apple App Store and Google Play** with a **real AI** voice coach.

This is an additive port, not a rewrite. Do not replace NovaCast screens with prototype screens wholesale. Bring features over one at a time into the existing structure.

## Decisions (made by Kristina)

| Decision | Answer |
|---|---|
| App name | **FishINtuition** (capital I-N). Firebase project ID `novacast-26e4c` stays — it can't be renamed and users never see it. |
| Platforms | Web + **iOS App Store + Google Play**. One codebase: wrap the Vite build with **Capacitor**. Do not start a separate native app. |
| Voice coach | **Real AI**, not scripted. Grounded in actual app context (blueprint §11). Built in PR #3 (see phase 7). |
| Personal touches | Keep (see list below — Kristina to confirm/extend). |
| Primary app (2026-11-30) | **This web app.** The Kotlin repo `Kambia82/FishINtuition` is a reference for look and native voice only (identical copy in `reference/fishintuition/`). Supersedes the 2026-11-27 audit's Kotlin-first suggestion. All sessions consolidated into `STATUS.md`. |
| Google Play app ID | **Open.** Decide before the first upload; suggested `com.fishintuition.app` (not the prototype's `com.aistudio.novacast.wtrqkx`). |

### Open — default unless Kristina says otherwise

- **Visual style:** blend. Keep NovaCast's layout, tone and flows; borrow the prototype's polish (dark marine palette, Bebas Neue headings / DM Sans body — fonts in `reference/fishintuition/app/src/main/res/font/`) as a theme layer. Propose before restyling everything.
- **AI provider: undecided.** PR #3 built the coach on **Claude** (`claude-opus-5-5`) inside the `coach` Cloud Function, key in Secret Manager (`ANTHROPIC_API_KEY`), never in the client. Kristina wants to compare providers (Claude, Gemini, ChatGPT, others) before choosing. The provider lives only in `functions/src/coach.ts`, so a swap touches one file. Consumer subscriptions (Claude Pro, Google One/Gemini) cannot power the app's API calls.
- **Paid AI coach: undecided.** Kristina asked about making the on-the-bank AI a paid option. That overrides blueprint §21–23 (no gating before real user data), so it needs an explicit decision. Middle path proposed: make the coach switchable (free/trial/paid) without turning a paywall on, plus a per-person daily question limit for cost control. Paid inside the store apps would require Apple/Google in-app purchase and accounts (Priority 6).
- **Repo name:** leave `kambia82/novacast` as-is until Kristina renames it on GitHub (old URLs redirect).

## NovaCast personal touches — do not lose these

Assumed from the current code; Kristina should confirm and add to this list.

- The guiding voice: *"You don't need the magic lure"* — plain-language, beginner-friendly, explains *why*, and includes lure downsides (blueprint §1, §18).
- St. Louis–area curated waters with named spots, shallow/deep notes, and special regulations; regional groupings (Fenton / South, West County, …).
- Seasonal home-screen tips written for the local calendar.
- The 6-tile home dashboard and the Game Plan wizard with its optional steps.
- Reference/Learn content: Line Masterclass, Reels, Lures, Knots, Starter Kit, Where to Buy.
- Zero-setup path: open app → find water → fish → leave. No forced account, history, or logging.
- No social feed. Privacy first.

## Port map

Several rows already landed in PR #3; see **Order of work** for what's done. Appendix A §A.4 has the file-by-file detail and exact NovaCast destinations as built.

Prototype paths are relative to `reference/fishintuition/app/src/main/java/com/example/`. NovaCast paths relative to `artifacts/novacast/src/`.

| Prototype source | What's good in it | Port to | Notes |
|---|---|---|---|
| `data/engine/FishingIntelligenceEngine.kt`, `data/model/Recommendation.kt`, `EnvironmentalConditions.kt` | Rule engine: temp vs species optimum, pressure trend, clarity, season, time of day, tackle-box matching, tactical adaptations | `data/recommendations.ts` (extend) + new `data/conditions.ts` types | Pure functions, no DB. **Reconcile** with existing recommendations — keep NovaCast's wording and downside notes. Add unit tests. |
| `data/model/Species.kt` | 336-line species catalog with temp ranges and behavior | new `data/species.ts` | Keep NovaCast's five core species first; extra species optional/region-filtered. |
| `data/model/TackleItem.kt`, `ui/screens/TackleboxScreen.kt` | Manual tackle entry, search by name/brand/color/species | `NovaCastTacklebox.tsx` | Fills blueprint §12 gap (only hearting exists today). |
| `ui/screens/GamePlanScreen.kt`, `data/model/CatchAndPlan.kt` (`GamePlan`) | Plan A / Plan B / emergency Plan C, rigging checklist, feeding window | Game Plan output in `App.tsx` / `NovaCastWizard.jsx` | Add to the existing wizard result. Do not replace the wizard. |
| `ui/screens/CatchLogScreen.kt`, `CatchAndPlan.kt` (`CatchLog`) | Catch log with conditions auto-filled | new Catch Log module | Blueprint §13. Optional. Local-first (landed in PR #3 using localStorage `novacast_catches`; move to IndexedDB only if photos/size require it); cloud sync only after optional Auth exists. **No seeded/demo entries.** |
| `ui/screens/OnTheBankScreen.kt`, `IntelligenceScreen.kt` | In-field session view, tackle-match rows, rigging rows | existing On the Bank flow | Enhance, don't replace. |
| `ui/screens/WalmartRunScreen.kt` | Starter checklist with aisle tips | the Walmart Run tile (currently `renderComingSoon` in `App.tsx`) | Reuse the existing Walmart data from Game Plan where it overlaps. |
| `data/model/MentorCatalog.kt`, `ui/screens/LearnAndFunScreen.kt` | Knot guides with "why" per step, live-bait rigs, backlash, reading water | `NovaCastReference.tsx` (`TABS` pattern) | **Consolidate**, don't add a third version — the reference/tacklebox duplication noted in `CLAUDE.md` Priority 3 must be resolved here. Feeds Priority 4 troubleshooting. |
| `voice/VoiceAssistantManager.kt`, `data/model/CustomVoiceTrigger.kt`, `data/local/VoiceCommandPreferences.kt`, `ui/screens/HandsFreeAiScreen.kt`, `ui/dialogs/VoiceCommandsCustomizerDialog.kt` | Intent list ("what are they biting", "nothing biting", "change cadence", "fish on", conditions, backup plan), user-customizable trigger phrases, cadence metronome text | new Voice Coach module inside On the Bank | Priority 7. Speech in/out via Capacitor plugins (Web Speech API on web). Intents become routing; **answers come from the real-AI Cloud Function**, grounded in selected water/conditions/tackle. Scripted lines kept only as offline fallback. |
| `ui/dialogs/FeedbackContactDialog.kt` | Feedback form with rating | Priority 8 feedback | Must actually write to Firestore (prototype only showed a toast). |
| `ui/theme/Color.kt`, `Type.kt`, `res/font/*` | Palette and typography | theme tokens in `index.css` | See "Visual style" default above. |

## Never port

These are fake in the prototype. Porting them would mislead users.

- `WaterDiscoveryEngine.generateLocalWatershedWaters` — **invents** lakes/ponds/rivers near any location and labels some `VERIFIED_PUBLIC`. Could send someone to water that doesn't exist or isn't legal to fish. NovaCast's real discovery (Firestore + `nearbyWater` + Overpass) stays.
- The GPS path in `WaterDiscoveryScreen.kt` — requests permission, then ignores the device and uses hardcoded `38.68, -90.45`.
- `cityZipDatabase` / first-digit zip guessing — use NovaCast's Nominatim search.
- `InteractiveMapCanvas` — drawn grid, not a map. Leaflet stays.
- `NovaCastDatabase` seed data — pre-populated fake catches and game plans.
- Feedback "saved successfully" toast with no storage.
- Custom waters pinned to `35.0, -85.0`.
- `WaterCatalog.presetWaters` outside Missouri (Lanier, Guntersville, Mille Lacs, Tampa Bay) — sample data, not curated.

Also never port (found in the PR #3 audit; details in Appendix A §A.3):

- Hardcoded "live" conditions: default 68°F / 29.92 inHg / falling pressure / Full Moon / solunar 8.6/10 shown as "Live Conditions". Compute moon/sun for real if ever wanted.
- Fake confidence: constant 98%/88% "PINPOINT MATCH" scores, "guaranteed strikes", "95% confidence" copy.
- Calling scripted keyword matching "AI".
- The unused "Pro Pass" dialog state (monetization isn't pre-decided).

## Order of work

One phase per branch/PR. Follow the blueprint §25 workflow (inspect → diagnose → wait for Kristina's go-ahead → implement approved scope → verify) for each. PR #3 predates this rule and landed parts of phases 2, 3, 4, 5 and 7 together; from here on, one phase per PR.

| # | Phase | Status (2026-11-13) |
|---|---|---|
| 0 | **Finish what's in flight.** Confirm the `nearbyWater` Cloud Function deploys (see `CLAUDE.md` Priority 5), then field-test location and map on a real phone. | **In progress — current focus.** `nearbyWater` deployed in run #39 (2026-11-13). Owner's first phone test found real water; follow-up Recon flow fixes (nearest-first, names, Directions/Fish Here, nationwide) on PR #4 await a phone re-test. `coach` needs the API key secret. |
| 1 | **Rename user-visible branding** to FishINtuition: app title, page titles, home header, manifest/icons, copy. Leave internal `NovaCast*` component names for a later cleanup pass. | **Done 2026-11-15** (owner moved it ahead of the Phase 0 phone tests): page title and description, manifest name, home header (Bebas Neue is capitals-only, so "IN" is colored to keep the pun), user-facing copy, the Recon "FishINtuition database" badge, and the coach's system prompt. Internal names, storage keys, Firebase project ID and the repo name unchanged. Manifest icons `icon-192.png`/`icon-512.png` are referenced but don't exist: real app icons come with Phase 6. |
| 2 | **Engine + species port** (pure TS, unit-tested). | Partial: Plan A/B/C, beginner guidance, retrieve speed, owned-gear matching and tactical adaptations are in `data/recommendations.ts` / `data/troubleshooting.ts`. Not done: species catalog, `data/conditions.ts` types, unit tests (the web app has no test runner yet). |
| 3 | **Quick wins:** Walmart Run tile, Game Plan A/B/C, manual tackle entry. | Partial: Game Plan A/B/C and manual tackle entry (My Gear) done. Walmart Run tile not done. |
| 4 | **Learn consolidation + Troubleshooting** (Priority 3 cleanup + Priority 4). | Partial: Troubleshooting done (Learn → 🛠️ Fix It; one shared backlash source). Learn vs. Tacklebox Field Guide consolidation not done. |
| 5 | **Catch Log** (optional, local-first). | Done (no photos; device-only until Auth). Not phone-tested. |
| 6 | **Capacitor wrap:** Android first, then iOS. Native geolocation plugin; location permission strings; verify Leaflet and the Cloud Function from inside the app shell. | Not started. **Head start exists:** the unmerged `integration/novacast-complete` branch already has Capacitor 8 Android + iOS shells, native GPS/voice, location permission strings and JDK 21 setup (see `CLAUDE.md` → cleanup notes). Port from it; don't merge it whole. |
| 7 | **Real-AI voice coach:** Cloud Function + speech plugins + intents (Priority 7). | Built (Claude, web speech). Not deployed: needs Phase 0 deploy fix + `ANTHROPIC_API_KEY` secret. Provider and paid/free still undecided. Native speech plugins come with Phase 6. |
| 8 | **Optional Auth** (Priority 6) → Catch Log cloud sync; **Feedback** (Priority 8). | Not started. |
| 9 | **Store submission prep** (see below). | Not started. |

Don't reorder without Kristina's say-so. Don't do multiple phases in one PR.

## Definition of done (each phase)

- Typecheck and build pass; unit tests for any logic ported.
- No guardrail violations (no Supabase, nothing forced, no feed, no fake data).
- PR description lists what Kristina must check on a real phone — GPS, map, voice, AI, and native builds can't be confirmed from a clean build.
- Update the status section of `CLAUDE.md`.

## Kristina's to-do list (things Claude can't do)

- Confirm/extend the personal-touches list above.
- Fix the Cloud Functions build permissions if run #39 (or later) still fails — Claude reads the CI log and writes the exact commands.
- **Apple Developer Program** account ($99/yr) and **Google Play Console** account ($25 one-time).
- iOS builds need Xcode on a Mac **or** a cloud build service (e.g. Codemagic, Ionic Appflow).
- A **privacy policy** URL (both stores require it; app uses location and microphone).
- Decide the AI provider (see Decisions). For the current Claude build: create an API key at console.anthropic.com, set a spending limit there, store it with `firebase functions:secrets:set ANTHROPIC_API_KEY` (or the Cloud Shell commands in the PR #3 thread), and grant Secret Manager Secret Accessor to `novacast-26e4c@appspot.gserviceaccount.com`.
- Decide whether the AI coach is free, limited, or paid (see Decisions).
- Real-phone testing at each phase.
- Optional: rename the GitHub repo; archive `Kambia82/FishINtuition` once the port is done.

## Store notes for Claude

- Apple guideline 4.2 rejects thin web wrappers. Native GPS, voice coach and offline use help; make sure the app feels native (no browser chrome, proper splash/icons, works with spotty signal).
- If accounts are added, both stores require in-app account deletion.
- Location and microphone usage-description strings must explain why, in plain language.

---

## Appendix A — Detailed prototype audit (shipped with PR #3)

Paths relative to `reference/fishintuition/app/src/main/java/com/example/`. The "P1–P15" labels are referenced from code comments.

### A.1 What FishINtuition actually is

- **A native Android app**: Kotlin, Jetpack Compose, Room (SQLite), an AndroidViewModel, and Android `TextToSpeech`/`SpeechRecognizer`. About 12k lines across 38 `.kt` files. It was generated in Google AI Studio (`metadata.json`, `.env.example`).
- **NovaCast is a React/Vite web app on Firebase Hosting + Firestore.** So **no FishINtuition file can be copied in as-is.** "Porting" means taking the *content and decision logic* and rewriting it in TypeScript inside NovaCast's existing files and patterns.
- It describes itself as an earlier NovaCast fork. The code mentions "NovaCast Bible v2.0/v2.1" and the DB is named `novacast_intelligence.db`. Its St. Louis waters say they came "from NovaCast web app".
- **No AI is used anywhere.** The "Hands-Free AI" screen just matches keywords and reads canned text aloud. `firebase-ai` is listed in `app/build.gradle.kts` but nothing calls it.
- **No network data at all.** Weather, pressure, moon, and solunar values are hardcoded defaults (see §A.3). Water discovery is a local list plus made-up results. The "map" is a decorative Compose `Canvas`.

**Bottom line:** the useful parts are **fishing knowledge and decision structure**: troubleshooting adaptations, Plan A/B/C, beginner "cast here, work it like this" guidance, tackle/catch schemas, and the voice-intent taxonomy. The parts that pretend to know things (location, waters, conditions, confidence, feedback) must not come over.

---

### A.2 What TO port (content and logic, rewritten in TS)

Ranked by value to the blueprint. Paths are relative to `reference/fishintuition/app/src/main/java/com/example/`.

| # | What | Where in FishINtuition | Blueprint fit | Notes |
|---|------|------------------------|---------------|-------|
| P1 | **Tactical adaptations** ("nothing biting 45 min", "short strikes", "water turned muddy", "bright sun killed the bite", "wind picked up"): each has diagnosis, immediate adjustment, lure swap, rationale, and a short spoken line | `data/engine/FishingIntelligenceEngine.kt` → `getTacticalAdaptations()` | §10 "what to change / what to try next", §19 troubleshooting, §11 voice lines | Best single asset. The `voiceInstruction` strings are already the short, actionable style §11 asks for. **Edit the `rationale` text before porting** (see §A.3.7). |
| P2 | **Plan A / B / C structure** with a "switch when…" trigger on each plan | `FishingIntelligenceEngine.kt` → `TacticalPlan`, planA/B/C block | §10 "what to try next, when to move", §1 "no single magic lure" | Port the *structure* (primary → alternate → fallback, each with a condition trigger). Drop `matchScorePercent`. |
| P3 | **Beginner direct guidance**: one-line "tie this on", "cast here", "how to work it" steps | `FishingIntelligenceEngine.kt` → `BeginnerDirectGuidance` per species | §10 "where to cast, retrieve, structure" | Only for species NovaCast already supports (largemouth, smallmouth, crappie, bluegill, catfish). Strip "guaranteed" / "95% confidence" wording. |
| P4 | **Cadence + depth rules** keyed on pressure trend, time of day, and temp vs. species range | `FishingIntelligenceEngine.kt` → `cadence`, `depthRange` | §9 environmental model, §10 retrieve/depth | Diff against NovaCast's `getFishMovement` / `getBarometricImpact` / `applyRecentWeatherToDepth` first. Merge only rules NovaCast lacks. Pressure *trend* needs real data (trend now measured from the forecast in `lib/weather.ts`). |
| P5 | **Owned-tackle matching**: filter the user's saved gear by species + clarity, favorites first, and surface "you already own this" | `FishingIntelligenceEngine.kt` → `findMatchingTackle()` | §12 "use saved tackle in recommendations" | NovaCast Tacklebox today can only heart recommended items. Matching only makes sense once P6 exists. |
| P6 | **Tackle item schema + manual add form** (name, category, brand, color, weight, target species, best clarity, depth range, presentation style, notes, favorite) | `data/model/TackleItem.kt`, `ui/dialogs/AllDialogs.kt` → `AddTackleDialog` | §12 manual/custom entry (the known gap) | Add the §12 fields FishINtuition lacks: rod, reel, line type, line strength. **Do not port `DefaultTackleSeed`** as the user's inventory (§A.3.4). |
| P7 | **Catch log schema + pre-fill from current conditions + "Fish on!" quick-open** | `data/model/CatchAndPlan.kt` → `CatchLog`; `NovaCastViewModel.logCatch()`; `ui/dialogs/AllDialogs.kt` → `LogCatchDialog` | §13 catch log, §15 optional | Pre-fill pattern matches §13 exactly. Add §13 fields it lacks: date/time display, rod/reel/line, spot/coords when available, photo. Pre-fill must only use values NovaCast *actually* fetched or the user entered. |
| P8 | **Voice intent taxonomy + editable trigger phrases**: 7 intents (what are they biting, nothing biting, change cadence, log catch, check conditions, check tackle, plan B), each with natural phrase variants the user can customize | `data/model/CustomVoiceTrigger.kt`, `data/local/VoiceCommandPreferences.kt`, `voice/VoiceAssistantManager.kt` | §11 / Priority 7 | Port the intent list and phrase lists as design input. Web version uses the Web Speech API (`speechSynthesis` works broadly; `SpeechRecognition` is effectively Chrome/Android only, so the visual path must keep working). Rewrite every response template so it's built from real NovaCast state (§A.3.5). |
| P9 | **Data-source and access badges** (USGS 3DHP / OSM / curated / user pin; public / restricted / **unknown, verify HOA rules**) | `data/model/WaterBody.kt` → `DataSourceOrigin`, `AccessStatus` | §4/§5 honest discovery, §8 access info | Good *concept* for Recon results. Assign the label from the source the result **actually** came from (`nearbyWater` function vs. Overpass fallback vs. Firestore vs. custom). FishINtuition stamps "USGS 3DHP Verified" on everything by default. Never do that. |
| P10 | **"Clarity is your observation" copy**: "Water clarity is an angler-entered observation. Weather data cannot determine water clarity." | `ui/screens/OnTheBankScreen.kt` ~L347 | §9 "only ask the user what the phone can't know", §10 user observations | One of the few honest spots in the app. Reuse the wording. |
| P11 | **Backlash recovery steps**, including spool-tension calibration | `data/model/MentorCatalog.kt` → `reels[baitcaster].backlashRecoverySteps` | §19 bird's nest | **Do not create a third backlash write-up** (CLAUDE.md). Merge only missing points (tension-knob calibration, "thumb the spool + crank 2 turns") into the existing `backlashGuide` in `NovaCastTacklebox.tsx`, or into the consolidated version if the Reference/Tacklebox consolidation lands first. |
| P12 | **Color-by-clarity rationale + swatches** | `FishingIntelligenceEngine.kt` → color `when (waterClarity)` | §10 "why the recommendation makes sense" | Low priority. Diff against NovaCast `getColors()`. The hex swatches are a nice visual if NovaCast lacks them. |
| P13 | **Knots / live-bait rigs / reel pros-cons** | `data/model/MentorCatalog.kt` | §16/§19 reference | NovaCast already has these, twice. Only harvest a missing detail (e.g., per-step "why" on knots, the chicken-liver mesh tip) during the Reference/Tacklebox consolidation. Not a standalone task. |
| P14 | **Walmart-run item shape** (why you need it, aisle tip, brand) | `MentorCatalog.walmartChecklist`, `ui/screens/WalmartRunScreen.kt` | Existing "Walmart Run" tile is a Coming Soon stub in `App.tsx` | **Drop the prices**: they go stale and read as fact. Only relevant if/when the Walmart Run screen gets built. Not scheduled. |
| P15 | **Species reference fields** (optimal temp range, forage, best structure, clarity behavior) | `data/model/Species.kt` | §9 temp-vs-species input to the model | Use only the entries for species NovaCast supports. **Check temp ranges against a real source** (state agency / extension) before relying on them. Don't expand to the 19-species / saltwater list without a separate decision. |

---

### A.3 What NEVER to port

These are not "rough edges". They are false or fabricated, and each one breaks the blueprint (§4, §9, §11, §21-22) or NovaCast's honesty about what it knows.

#### A.3.1 Fake GPS
- `ui/screens/WaterDiscoveryScreen.kt` ~L104-110, ~L214-219, ~L320: once location permission is granted, the app **never reads the device location**. It sets `UserLocationAnchor("Current GPS Location", 38.6800, -90.4500, isGps = true)`, a fixed St. Louis County point, and shows a green **"GPS TELEMETRY ACTIVE"** badge. `play-services-location` is in the version catalog, but its dependency line is commented out in `app/build.gradle.kts` and no location API is called anywhere.
- NovaCast already uses real `navigator.geolocation` in Recon/Wizard. Nothing from this flow comes over.

#### A.3.2 Invented waters
- `data/engine/WaterDiscoveryEngine.kt` → `generateLocalWatershedWaters()`: when no preset is within radius, it **makes up four waterbodies** around the user ("<City> Community Park Lake", "<City> Neighborhood Retention Basin", "<City> Regional Reservoir", "<City> River & Creek Access"). Each gets coordinate offsets, acreage, depth, species, structure, and **"Verified Public Access"** on three of them. This directly violates blueprint §4/§5. NovaCast's honest zero-results state (Priority 5 work) is the correct behavior and stays.
- `WaterDiscoveryEngine.findNearbyWaters()` doc comment, "Guaranteed never to fail or return an empty set": that requirement itself must not be ported.
- `resolveLocation()` fallback: any unknown 5-digit ZIP maps to a made-up regional center by first digit, and any unrecognized text maps to downtown St. Louis. NovaCast uses Nominatim. Don't port the gazetteer.
- `data/model/WaterBody.kt` → `WaterCatalog.presetWaters`: 8 waters (4 St. Louis, Lanier, Guntersville, Mille Lacs, Tampa Bay) with unsourced acreage/depth/species/structure, all defaulting to `dataOrigin = VERIFIED_HYDROLOGY` ("USGS 3DHP Verified"). **Do not import into Firestore.** NovaCast's curated `waters`/`adminWaters` collections stay the only curated source.
- `data/repository/NovaCastRepository.kt` → `addCustomWaterBody()`: every user-added water is pinned at **lat 35.0, lng -85.0** (near Chattanooga) whatever the user entered. NovaCast's `customLakes` service is the model to keep.

#### A.3.3 Fake "live" conditions
- `data/model/EnvironmentalConditions.kt` defaults: 68°F water, 72°F air, 29.92 inHg, **falling pre-frontal**, 8 mph, "Partly Cloudy", **Full Moon**, solunar rating **8.6/10**, fixed major/minor windows ("7:15 AM - 9:30 AM"), all labeled `"Calculated Astronomical & Meteorological Model"`. Nothing is calculated.
- These defaults are shown under **"Live Conditions"** / "LOCAL BANK WEATHER & TELEMETRY" (`OnTheBankScreen.kt`) and "LIVE ENVIRONMENTAL TELEMETRY" (`AllDialogs.kt` `ConditionsEditorDialog`).
- Voice "check conditions" always says **"Prime feeding window is active."** (`VoiceAssistantManager.kt`).
- If NovaCast wants moon phase / sunrise / sunset (§9 lists them), **compute them for real** (e.g., a vetted astronomy lib like `suncalc`) in its own phase. Leave out a "solunar rating" unless there's a defensible source.

#### A.3.4 Seeded fake data
- `data/db/NovaCastDatabase.kt` → `DatabaseCallback.onCreate`: on first launch it writes **two fake catches** (4.8 lb largemouth on Guntersville, 3.6 lb smallmouth on Mille Lacs, with invented notes) and **one fake game plan** ("Spring Pre-Spawn Blitz", Lake Lanier) into the user's own history.
- `data/model/TackleItem.kt` → `DefaultTackleSeed.starterTackle`: 12 items inserted as the **user's** inventory (`inBox = true`, mostly favorited). That makes every "OWNED IN YOUR TACKLEBOX • READY TO TIE ON" claim false for a new user. The item *descriptions* could inform a "suggested starter kit" list. They must never be inserted as something the user owns.
- `ui/dialogs/AllDialogs.kt` → `CreatePlanDialog` pre-fills `"6:45 AM - 9:15 AM (Solunar Major Peak)"` as the feeding window.

#### A.3.5 Fake confidence / fake intelligence claims
- `matchScorePercent = if (owned) 98 else 88`, shown as **"PINPOINT MATCH"** (`IntelligenceScreen.kt` ~L436-446). It's a constant, not a score.
- `dataProvenance = "Multi-Variable Biological & Meteorological Matrix"`: a label with nothing behind it.
- Copy like "Guaranteed strikes for kids and beginners", "Highest Confidence / Catches bass anywhere in America", and "95%+ strength" presented as measured.
- Voice "what are they biting" always appends **"work the 4 to 8 foot drop-offs with steady pauses near shade"**, whatever the water or conditions. That violates §11 ("must not invent lake/weather/fishing conditions").
- The "Hands-Free **AI**" name: there's no model behind it. In NovaCast, call it AI only if it really is.
- `CatchLogScreen.kt` copy "reveal your personal strike formulas": no such analysis exists. (The "top lure" count is real and fine.)

#### A.3.6 Fake feedback
- `ui/dialogs/FeedbackContactDialog.kt`: category picker, 5-star rating, and free text. Submit sets a local `remember { isSubmittedLocally = true }` and toasts **"Feedback saved successfully!"** / "Your feedback has been **securely logged on-device**." **Nothing is stored or sent anywhere.** Closing the dialog loses it.
- Blueprint §22 / Priority 8 needs feedback that is **actually persisted** (e.g., a Firestore collection through the services layer). That's its own design task. Only the *idea* of a small, unobtrusive entry point carries over.
- `NovaCastViewModel.showProPassDialog`: dead state for a "Pro Pass" that's never rendered. Don't port. Monetization isn't pre-decided (§21).

#### A.3.7 Edit-before-port (not banned, but don't copy verbatim)
Some "rationale" and "science" strings state contested or wrong biology as fact. Keep the practical instruction and reword or drop the explanation. Examples:
- "Fish lack eyelids; direct bluebird sunlight causes pupil dilation stress" (`getTacticalAdaptations`, bright-sun entry)
- The swim-bladder "stimulating stomach enzymes" / "physiological discomfort" pressure explanations (`scienceExplanation`)
- "Stained green water filters out red spectra at 4 feet" and similar exact-sounding numbers in the color rationale

#### A.3.8 Platform code
Room DAOs, Compose screens, the ViewModel, Gradle files, Android resources, the Canvas "bathymetric map" (`InteractiveMapCanvas`), fonts, and launcher icons. None of it applies to a React/Leaflet/Firestore app. (Fonts/images could be reused as assets only if they're actually wanted *and* their license is confirmed. Not planned.)

---

### A.4 File-by-file port map

`→` = destination in NovaCast (`artifacts/novacast/src/`). "Pattern" = follow the existing file's structure; no new architecture.

| FishINtuition file | Verdict | → NovaCast destination |
|---|---|---|
| `data/engine/FishingIntelligenceEngine.kt` | **Port logic (P1-P5, P12)** | `data/recommendations.ts`: new pure functions (e.g. `getTacticalAdaptations()`, `getPlanABC()`, `getBeginnerGuidance()`, `matchOwnedTackle()`). Stays pure, no DB calls (CLAUDE.md). Diff the cadence/depth/color logic against existing functions before adding. |
| `data/engine/WaterDiscoveryEngine.kt` | **Never** (§A.3.1, §A.3.2) | Nothing. Haversine already exists where NovaCast needs it (`functions/src/discovery.ts`, Recon). |
| `data/model/Recommendation.kt` | Port types | `data/recommendations.ts` types: `TacticalPlan`, `TacticalAdaptation`, `BeginnerGuidance`. Drop `matchScorePercent` and `dataProvenance`. |
| `data/model/EnvironmentalConditions.kt` | Enums only, as reference; **never the defaults** (§A.3.3) | `PressureTrend` / `WaterClarity` / `TimeOfDay` labels may inform NovaCast's existing condition strings in `ConditionsPanel.tsx` / `recommendations.ts`. No `SolunarPeriod` / hardcoded moon. |
| `data/model/Species.kt` | Port selectively (P15) | Reference data for the 5 supported species, as a const in `data/recommendations.ts` (or a sibling `data/species.ts` if it gets large). Verify temp ranges. |
| `data/model/TackleItem.kt` | Port schema (P6); **never `DefaultTackleSeed` as owned gear** (§A.3.4) | Extend the tacklebox shape in `App.tsx` (`novacast_tacklebox` localStorage key) and the UI in `NovaCastTacklebox.tsx`. Add rod/reel/line/line strength. Firestore sync waits for Priority 6 (optional auth). |
| `data/model/CatchAndPlan.kt` (`CatchLog`) | Port schema (P7) | New optional catch-log store, local-first like the tacklebox, with Firestore sync after Priority 6. UI placement goes through §25 diagnosis (likely a workspace tab next to Tacklebox, plus a quick "Caught one" action in On the Bank). |
| `data/model/CatchAndPlan.kt` (`GamePlan`) | Skip for now | NovaCast's Game Plan is the wizard. Saving plans is a new feature, not a port. Revisit only if asked. |
| `data/model/MentorCatalog.kt` | Harvest details only (P11, P13, P14) | Backlash → existing `backlashGuide` in `NovaCastTacklebox.tsx` (no third version). Knots/bait/reels → during Reference/Tacklebox consolidation. Walmart items → only if Walmart Run gets built, **no prices**. |
| `data/model/CustomVoiceTrigger.kt` | Port taxonomy (P8) | Priority 7 voice-coach module, colocated with On the Bank. Exact file decided in that phase's diagnosis. |
| `data/model/WaterBody.kt` | Enums as concept only (P9); **never `WaterCatalog`** (§A.3.2) | Source/access badge on Recon results in `NovaCastRecon.tsx`, set from the real result source. |
| `data/local/VoiceCommandPreferences.kt` | Port behavior (P8) | Same voice module, `localStorage` instead of SharedPreferences. |
| `voice/VoiceAssistantManager.kt` | Port intent-routing shape (P8); **rewrite all responses** (§A.3.5) | Same voice module, Web Speech API. Responses are templated from real NovaCast state only. |
| `data/db/*.kt`, `data/repository/NovaCastRepository.kt` | **Never** (Room; seeded fakes §A.3.4; fake custom-water coords §A.3.2) | Nothing. NovaCast data goes through `services/database/` only. |
| `ui/NovaCastViewModel.kt` | Never (platform) | Nothing. The `logCatch` pre-fill idea is captured under P7. |
| `ui/screens/OnTheBankScreen.kt` | UX reference + P10 copy; **never the "Live Conditions" card** (§A.3.3) | On the Bank rendering in `App.tsx` (`startOnTheBank` / workspace). Use as a layout reference for "Fish aren't biting? → diagnosis / adjustment / swap". |
| `ui/screens/IntelligenceScreen.kt` | UX reference only; **never "PINPOINT MATCH"** (§A.3.5) | Workspace results in `App.tsx`: how beginner guidance + Plan A/B/C + "in your box" could be laid out. |
| `ui/screens/HandsFreeAiScreen.kt` | UX reference only (P8) | Priority 7 voice UI. Don't call it AI unless it is. |
| `ui/screens/CatchLogScreen.kt` | UX reference only (P7); drop "strike formulas" copy | Catch-log UI (P7). |
| `ui/screens/TackleboxScreen.kt` | UX reference only (P5/P6) | `NovaCastTacklebox.tsx`. |
| `ui/screens/LearnAndFunScreen.kt` | Skip; NovaCast already has richer reference content | `NovaCastReference.tsx` stays the reference home. |
| `ui/screens/WalmartRunScreen.kt` | Not scheduled (P14) | Walmart Run stub in `App.tsx`, if ever built. |
| `ui/screens/WaterDiscoveryScreen.kt` | **Never** (§A.3.1 fake GPS, Canvas map) | Nothing. `NovaCastRecon.tsx` is the real implementation. |
| `ui/screens/GamePlanScreen.kt`, `HomeDashboardScreen.kt` | Skip | NovaCast home tiles and wizard already exist. Don't restructure (blueprint "no shifting"). |
| `ui/dialogs/AllDialogs.kt` | Field lists only: `AddTackleDialog` (P6), `LogCatchDialog` (P7) | Forms in `NovaCastTacklebox.tsx` / catch-log UI. Skip `ConditionsEditorDialog` (NovaCast fetches weather), `AddWaterDialog` (NovaCast has `customLakes`), `CreatePlanDialog` (§A.3.4 prefill). |
| `ui/dialogs/FeedbackContactDialog.kt` | **Never** (§A.3.6) | Priority 8 gets a real persisted design separately. |
| `ui/dialogs/VoiceCommandsCustomizerDialog.kt` | UX reference (P8) | Voice settings UI in Priority 7. |
| `ui/components/CommonComponents.kt` | Skip; `SolunarFeedingCard` renders fake data (§A.3.3) | Nothing. |
| `ui/theme/*`, `MainActivity.kt`, `res/`, Gradle, tests | Never (platform) | Nothing. |
