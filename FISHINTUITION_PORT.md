# FishINtuition Port Plan

> Status: **Adopted** — 2026-11-13. Read `CLAUDE.md` and `NOVACAST_BLUEPRINT.md` first; every guardrail there still applies. This file adds the rename, the native-app goal, and the plan for bringing over features from the FishINtuition prototype.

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
| Voice coach | **Real AI**, not scripted. Grounded in actual app context (blueprint §11). |
| Personal touches | Keep (see list below — Kristina to confirm/extend). |

### Open — default unless Kristina says otherwise

- **Visual style:** blend. Keep NovaCast's layout, tone and flows; borrow the prototype's polish (dark marine palette, Bebas Neue headings / DM Sans body — fonts in `reference/fishintuition/app/src/main/res/font/`) as a theme layer. Propose before restyling everything.
- **AI provider:** server-side Firebase Cloud Function calling Gemini (same Firebase project; key in Secret Manager, never in the client). Keep the provider behind one function so it can be swapped.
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

Prototype paths are relative to `reference/fishintuition/app/src/main/java/com/example/`. NovaCast paths relative to `artifacts/novacast/src/`.

| Prototype source | What's good in it | Port to | Notes |
|---|---|---|---|
| `data/engine/FishingIntelligenceEngine.kt`, `data/model/Recommendation.kt`, `EnvironmentalConditions.kt` | Rule engine: temp vs species optimum, pressure trend, clarity, season, time of day, tackle-box matching, tactical adaptations | `data/recommendations.ts` (extend) + new `data/conditions.ts` types | Pure functions, no DB. **Reconcile** with existing recommendations — keep NovaCast's wording and downside notes. Add unit tests. |
| `data/model/Species.kt` | 336-line species catalog with temp ranges and behavior | new `data/species.ts` | Keep NovaCast's five core species first; extra species optional/region-filtered. |
| `data/model/TackleItem.kt`, `ui/screens/TackleboxScreen.kt` | Manual tackle entry, search by name/brand/color/species | `NovaCastTacklebox.tsx` | Fills blueprint §12 gap (only hearting exists today). |
| `ui/screens/GamePlanScreen.kt`, `data/model/CatchAndPlan.kt` (`GamePlan`) | Plan A / Plan B / emergency Plan C, rigging checklist, feeding window | Game Plan output in `App.tsx` / `NovaCastWizard.jsx` | Add to the existing wizard result. Do not replace the wizard. |
| `ui/screens/CatchLogScreen.kt`, `CatchAndPlan.kt` (`CatchLog`) | Catch log with conditions auto-filled | new Catch Log module | Blueprint §13. Optional. Local-first (IndexedDB); cloud sync only after optional Auth exists. **No seeded/demo entries.** |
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

## Order of work

One phase per branch/PR. Follow the blueprint §25 workflow (inspect → diagnose → implement approved scope → verify) for each.

0. **Finish what's in flight.** Confirm the `nearbyWater` Cloud Function deploys (see `CLAUDE.md` Priority 5), then field-test location and map on a real phone.
1. **Rename user-visible branding** to FishINtuition: app title, page titles, home header, manifest/icons, copy. Leave internal `NovaCast*` component names for a later cleanup pass.
2. **Engine + species port** (pure TS, unit-tested).
3. **Quick wins:** Walmart Run tile, Game Plan A/B/C, manual tackle entry.
4. **Learn consolidation + Troubleshooting** (Priority 3 cleanup + Priority 4).
5. **Catch Log** (optional, local-first).
6. **Capacitor wrap:** Android first, then iOS. Native geolocation plugin; location permission strings; verify Leaflet and the Cloud Function from inside the app shell.
7. **Real-AI voice coach:** Cloud Function + speech plugins + intents (Priority 7).
8. **Optional Auth** (Priority 6) → Catch Log cloud sync; **Feedback** (Priority 8).
9. **Store submission prep** (see below).

Don't reorder without Kristina's say-so. Don't do multiple phases in one PR.

## Definition of done (each phase)

- Typecheck and build pass; unit tests for any logic ported.
- No guardrail violations (no Supabase, nothing forced, no feed, no fake data).
- PR description lists what Kristina must check on a real phone — GPS, map, voice, AI, and native builds can't be confirmed from a clean build.
- Update the status section of `CLAUDE.md`.

## Kristina's to-do list (things Claude can't do)

- Confirm/extend the personal-touches list above.
- **Apple Developer Program** account ($99/yr) and **Google Play Console** account ($25 one-time).
- iOS builds need Xcode on a Mac **or** a cloud build service (e.g. Codemagic, Ionic Appflow).
- A **privacy policy** URL (both stores require it; app uses location and microphone).
- Enable billing for the AI API on the Firebase project and set a spending cap.
- Real-phone testing at each phase.
- Optional: rename the GitHub repo; archive `Kambia82/FishINtuition` once the port is done.

## Store notes for Claude

- Apple guideline 4.2 rejects thin web wrappers. Native GPS, voice coach and offline use help; make sure the app feels native (no browser chrome, proper splash/icons, works with spotty signal).
- If accounts are added, both stores require in-app account deletion.
- Location and microphone usage-description strings must explain why, in plain language.
