# FishINtuition → NovaCast Port Plan

> Status: written 2026-11-13. **Steps 1–6 of §5 ported the same day** (see the CLAUDE.md status for files). Step 7 items are still only done on request. Nothing from §3 was ported.
> Source snapshot: `reference/fishintuition/` (copied from `Kambia82/FishINtuition` @ `0854382`, 2026-11-11, `.git` stripped). Treat it as read-only reference material, not as code to build or ship.
> `NOVACAST_BLUEPRINT.md` wins over this document. Every phase below still goes through blueprint §25 (inspect → diagnose → approved scope → verify) and needs its own go-ahead.

---

## 1. What FishINtuition actually is

- **A native Android app**: Kotlin, Jetpack Compose, Room (SQLite), an AndroidViewModel, and Android `TextToSpeech`/`SpeechRecognizer`. About 12k lines across 38 `.kt` files. It was generated in Google AI Studio (`metadata.json`, `.env.example`).
- **NovaCast is a React/Vite web app on Firebase Hosting + Firestore.** So **no FishINtuition file can be copied in as-is.** "Porting" means taking the *content and decision logic* and rewriting it in TypeScript inside NovaCast's existing files and patterns.
- It describes itself as an earlier NovaCast fork. The code mentions "NovaCast Bible v2.0/v2.1" and the DB is named `novacast_intelligence.db`. Its St. Louis waters say they came "from NovaCast web app".
- **No AI is used anywhere.** The "Hands-Free AI" screen just matches keywords and reads canned text aloud. `firebase-ai` is listed in `app/build.gradle.kts` but nothing calls it.
- **No network data at all.** Weather, pressure, moon, and solunar values are hardcoded defaults (see §3). Water discovery is a local list plus made-up results. The "map" is a decorative Compose `Canvas`.

**Bottom line:** the useful parts are **fishing knowledge and decision structure**: troubleshooting adaptations, Plan A/B/C, beginner "cast here, work it like this" guidance, tackle/catch schemas, and the voice-intent taxonomy. The parts that pretend to know things (location, waters, conditions, confidence, feedback) must not come over.

---

## 2. What TO port (content and logic, rewritten in TS)

Ranked by value to the blueprint. Paths are relative to `reference/fishintuition/app/src/main/java/com/example/`.

| # | What | Where in FishINtuition | Blueprint fit | Notes |
|---|------|------------------------|---------------|-------|
| P1 | **Tactical adaptations** ("nothing biting 45 min", "short strikes", "water turned muddy", "bright sun killed the bite", "wind picked up"): each has diagnosis, immediate adjustment, lure swap, rationale, and a short spoken line | `data/engine/FishingIntelligenceEngine.kt` → `getTacticalAdaptations()` | §10 "what to change / what to try next", §19 troubleshooting, §11 voice lines | Best single asset. The `voiceInstruction` strings are already the short, actionable style §11 asks for. **Edit the `rationale` text before porting** (see §3.7). |
| P2 | **Plan A / B / C structure** with a "switch when…" trigger on each plan | `FishingIntelligenceEngine.kt` → `TacticalPlan`, planA/B/C block | §10 "what to try next, when to move", §1 "no single magic lure" | Port the *structure* (primary → alternate → fallback, each with a condition trigger). Drop `matchScorePercent`. |
| P3 | **Beginner direct guidance**: one-line "tie this on", "cast here", "how to work it" steps | `FishingIntelligenceEngine.kt` → `BeginnerDirectGuidance` per species | §10 "where to cast, retrieve, structure" | Only for species NovaCast already supports (largemouth, smallmouth, crappie, bluegill, catfish). Strip "guaranteed" / "95% confidence" wording. |
| P4 | **Cadence + depth rules** keyed on pressure trend, time of day, and temp vs. species range | `FishingIntelligenceEngine.kt` → `cadence`, `depthRange` | §9 environmental model, §10 retrieve/depth | Diff against NovaCast's `getFishMovement` / `getBarometricImpact` / `applyRecentWeatherToDepth` first. Merge only rules NovaCast lacks. Pressure *trend* needs real data (see §5 caveat). |
| P5 | **Owned-tackle matching**: filter the user's saved gear by species + clarity, favorites first, and surface "you already own this" | `FishingIntelligenceEngine.kt` → `findMatchingTackle()` | §12 "use saved tackle in recommendations" | NovaCast Tacklebox today can only heart recommended items. Matching only makes sense once P6 exists. |
| P6 | **Tackle item schema + manual add form** (name, category, brand, color, weight, target species, best clarity, depth range, presentation style, notes, favorite) | `data/model/TackleItem.kt`, `ui/dialogs/AllDialogs.kt` → `AddTackleDialog` | §12 manual/custom entry (the known gap) | Add the §12 fields FishINtuition lacks: rod, reel, line type, line strength. **Do not port `DefaultTackleSeed`** as the user's inventory (§3.4). |
| P7 | **Catch log schema + pre-fill from current conditions + "Fish on!" quick-open** | `data/model/CatchAndPlan.kt` → `CatchLog`; `NovaCastViewModel.logCatch()`; `ui/dialogs/AllDialogs.kt` → `LogCatchDialog` | §13 catch log, §15 optional | Pre-fill pattern matches §13 exactly. Add §13 fields it lacks: date/time display, rod/reel/line, spot/coords when available, photo. Pre-fill must only use values NovaCast *actually* fetched or the user entered. |
| P8 | **Voice intent taxonomy + editable trigger phrases**: 7 intents (what are they biting, nothing biting, change cadence, log catch, check conditions, check tackle, plan B), each with natural phrase variants the user can customize | `data/model/CustomVoiceTrigger.kt`, `data/local/VoiceCommandPreferences.kt`, `voice/VoiceAssistantManager.kt` | §11 / Priority 7 | Port the intent list and phrase lists as design input. Web version uses the Web Speech API (`speechSynthesis` works broadly; `SpeechRecognition` is effectively Chrome/Android only, so the visual path must keep working). Rewrite every response template so it's built from real NovaCast state (§3.5). |
| P9 | **Data-source and access badges** (USGS 3DHP / OSM / curated / user pin; public / restricted / **unknown, verify HOA rules**) | `data/model/WaterBody.kt` → `DataSourceOrigin`, `AccessStatus` | §4/§5 honest discovery, §8 access info | Good *concept* for Recon results. Assign the label from the source the result **actually** came from (`nearbyWater` function vs. Overpass fallback vs. Firestore vs. custom). FishINtuition stamps "USGS 3DHP Verified" on everything by default. Never do that. |
| P10 | **"Clarity is your observation" copy**: "Water clarity is an angler-entered observation. Weather data cannot determine water clarity." | `ui/screens/OnTheBankScreen.kt` ~L347 | §9 "only ask the user what the phone can't know", §10 user observations | One of the few honest spots in the app. Reuse the wording. |
| P11 | **Backlash recovery steps**, including spool-tension calibration | `data/model/MentorCatalog.kt` → `reels[baitcaster].backlashRecoverySteps` | §19 bird's nest | **Do not create a third backlash write-up** (CLAUDE.md). Merge only missing points (tension-knob calibration, "thumb the spool + crank 2 turns") into the existing `backlashGuide` in `NovaCastTacklebox.tsx`, or into the consolidated version if the Reference/Tacklebox consolidation lands first. |
| P12 | **Color-by-clarity rationale + swatches** | `FishingIntelligenceEngine.kt` → color `when (waterClarity)` | §10 "why the recommendation makes sense" | Low priority. Diff against NovaCast `getColors()`. The hex swatches are a nice visual if NovaCast lacks them. |
| P13 | **Knots / live-bait rigs / reel pros-cons** | `data/model/MentorCatalog.kt` | §16/§19 reference | NovaCast already has these, twice. Only harvest a missing detail (e.g., per-step "why" on knots, the chicken-liver mesh tip) during the Reference/Tacklebox consolidation. Not a standalone task. |
| P14 | **Walmart-run item shape** (why you need it, aisle tip, brand) | `MentorCatalog.walmartChecklist`, `ui/screens/WalmartRunScreen.kt` | Existing "Walmart Run" tile is a Coming Soon stub in `App.tsx` | **Drop the prices**: they go stale and read as fact. Only relevant if/when the Walmart Run screen gets built. Not scheduled. |
| P15 | **Species reference fields** (optimal temp range, forage, best structure, clarity behavior) | `data/model/Species.kt` | §9 temp-vs-species input to the model | Use only the entries for species NovaCast supports. **Check temp ranges against a real source** (state agency / extension) before relying on them. Don't expand to the 19-species / saltwater list without a separate decision. |

---

## 3. What NEVER to port

These are not "rough edges". They are false or fabricated, and each one breaks the blueprint (§4, §9, §11, §21-22) or NovaCast's honesty about what it knows.

### 3.1 Fake GPS
- `ui/screens/WaterDiscoveryScreen.kt` ~L104-110, ~L214-219, ~L320: once location permission is granted, the app **never reads the device location**. It sets `UserLocationAnchor("Current GPS Location", 38.6800, -90.4500, isGps = true)`, a fixed St. Louis County point, and shows a green **"GPS TELEMETRY ACTIVE"** badge. `play-services-location` is in the version catalog, but its dependency line is commented out in `app/build.gradle.kts` and no location API is called anywhere.
- NovaCast already uses real `navigator.geolocation` in Recon/Wizard. Nothing from this flow comes over.

### 3.2 Invented waters
- `data/engine/WaterDiscoveryEngine.kt` → `generateLocalWatershedWaters()`: when no preset is within radius, it **makes up four waterbodies** around the user ("<City> Community Park Lake", "<City> Neighborhood Retention Basin", "<City> Regional Reservoir", "<City> River & Creek Access"). Each gets coordinate offsets, acreage, depth, species, structure, and **"Verified Public Access"** on three of them. This directly violates blueprint §4/§5. NovaCast's honest zero-results state (Priority 5 work) is the correct behavior and stays.
- `WaterDiscoveryEngine.findNearbyWaters()` doc comment, "Guaranteed never to fail or return an empty set": that requirement itself must not be ported.
- `resolveLocation()` fallback: any unknown 5-digit ZIP maps to a made-up regional center by first digit, and any unrecognized text maps to downtown St. Louis. NovaCast uses Nominatim. Don't port the gazetteer.
- `data/model/WaterBody.kt` → `WaterCatalog.presetWaters`: 8 waters (4 St. Louis, Lanier, Guntersville, Mille Lacs, Tampa Bay) with unsourced acreage/depth/species/structure, all defaulting to `dataOrigin = VERIFIED_HYDROLOGY` ("USGS 3DHP Verified"). **Do not import into Firestore.** NovaCast's curated `waters`/`adminWaters` collections stay the only curated source.
- `data/repository/NovaCastRepository.kt` → `addCustomWaterBody()`: every user-added water is pinned at **lat 35.0, lng -85.0** (near Chattanooga) whatever the user entered. NovaCast's `customLakes` service is the model to keep.

### 3.3 Fake "live" conditions
- `data/model/EnvironmentalConditions.kt` defaults: 68°F water, 72°F air, 29.92 inHg, **falling pre-frontal**, 8 mph, "Partly Cloudy", **Full Moon**, solunar rating **8.6/10**, fixed major/minor windows ("7:15 AM - 9:30 AM"), all labeled `"Calculated Astronomical & Meteorological Model"`. Nothing is calculated.
- These defaults are shown under **"Live Conditions"** / "LOCAL BANK WEATHER & TELEMETRY" (`OnTheBankScreen.kt`) and "LIVE ENVIRONMENTAL TELEMETRY" (`AllDialogs.kt` `ConditionsEditorDialog`).
- Voice "check conditions" always says **"Prime feeding window is active."** (`VoiceAssistantManager.kt`).
- If NovaCast wants moon phase / sunrise / sunset (§9 lists them), **compute them for real** (e.g., a vetted astronomy lib like `suncalc`) in its own phase. Leave out a "solunar rating" unless there's a defensible source.

### 3.4 Seeded fake data
- `data/db/NovaCastDatabase.kt` → `DatabaseCallback.onCreate`: on first launch it writes **two fake catches** (4.8 lb largemouth on Guntersville, 3.6 lb smallmouth on Mille Lacs, with invented notes) and **one fake game plan** ("Spring Pre-Spawn Blitz", Lake Lanier) into the user's own history.
- `data/model/TackleItem.kt` → `DefaultTackleSeed.starterTackle`: 12 items inserted as the **user's** inventory (`inBox = true`, mostly favorited). That makes every "OWNED IN YOUR TACKLEBOX • READY TO TIE ON" claim false for a new user. The item *descriptions* could inform a "suggested starter kit" list. They must never be inserted as something the user owns.
- `ui/dialogs/AllDialogs.kt` → `CreatePlanDialog` pre-fills `"6:45 AM - 9:15 AM (Solunar Major Peak)"` as the feeding window.

### 3.5 Fake confidence / fake intelligence claims
- `matchScorePercent = if (owned) 98 else 88`, shown as **"PINPOINT MATCH"** (`IntelligenceScreen.kt` ~L436-446). It's a constant, not a score.
- `dataProvenance = "Multi-Variable Biological & Meteorological Matrix"`: a label with nothing behind it.
- Copy like "Guaranteed strikes for kids and beginners", "Highest Confidence / Catches bass anywhere in America", and "95%+ strength" presented as measured.
- Voice "what are they biting" always appends **"work the 4 to 8 foot drop-offs with steady pauses near shade"**, whatever the water or conditions. That violates §11 ("must not invent lake/weather/fishing conditions").
- The "Hands-Free **AI**" name: there's no model behind it. In NovaCast, call it AI only if it really is.
- `CatchLogScreen.kt` copy "reveal your personal strike formulas": no such analysis exists. (The "top lure" count is real and fine.)

### 3.6 Fake feedback
- `ui/dialogs/FeedbackContactDialog.kt`: category picker, 5-star rating, and free text. Submit sets a local `remember { isSubmittedLocally = true }` and toasts **"Feedback saved successfully!"** / "Your feedback has been **securely logged on-device**." **Nothing is stored or sent anywhere.** Closing the dialog loses it.
- Blueprint §22 / Priority 8 needs feedback that is **actually persisted** (e.g., a Firestore collection through the services layer). That's its own design task. Only the *idea* of a small, unobtrusive entry point carries over.
- `NovaCastViewModel.showProPassDialog`: dead state for a "Pro Pass" that's never rendered. Don't port. Monetization isn't pre-decided (§21).

### 3.7 Edit-before-port (not banned, but don't copy verbatim)
Some "rationale" and "science" strings state contested or wrong biology as fact. Keep the practical instruction and reword or drop the explanation. Examples:
- "Fish lack eyelids; direct bluebird sunlight causes pupil dilation stress" (`getTacticalAdaptations`, bright-sun entry)
- The swim-bladder "stimulating stomach enzymes" / "physiological discomfort" pressure explanations (`scienceExplanation`)
- "Stained green water filters out red spectra at 4 feet" and similar exact-sounding numbers in the color rationale

### 3.8 Platform code
Room DAOs, Compose screens, the ViewModel, Gradle files, Android resources, the Canvas "bathymetric map" (`InteractiveMapCanvas`), fonts, and launcher icons. None of it applies to a React/Leaflet/Firestore app. (Fonts/images could be reused as assets only if they're actually wanted *and* their license is confirmed. Not planned.)

---

## 4. File-by-file port map

`→` = destination in NovaCast (`artifacts/novacast/src/`). "Pattern" = follow the existing file's structure; no new architecture.

| FishINtuition file | Verdict | → NovaCast destination |
|---|---|---|
| `data/engine/FishingIntelligenceEngine.kt` | **Port logic (P1-P5, P12)** | `data/recommendations.ts`: new pure functions (e.g. `getTacticalAdaptations()`, `getPlanABC()`, `getBeginnerGuidance()`, `matchOwnedTackle()`). Stays pure, no DB calls (CLAUDE.md). Diff the cadence/depth/color logic against existing functions before adding. |
| `data/engine/WaterDiscoveryEngine.kt` | **Never** (§3.1, §3.2) | Nothing. Haversine already exists where NovaCast needs it (`functions/src/discovery.ts`, Recon). |
| `data/model/Recommendation.kt` | Port types | `data/recommendations.ts` types: `TacticalPlan`, `TacticalAdaptation`, `BeginnerGuidance`. Drop `matchScorePercent` and `dataProvenance`. |
| `data/model/EnvironmentalConditions.kt` | Enums only, as reference; **never the defaults** (§3.3) | `PressureTrend` / `WaterClarity` / `TimeOfDay` labels may inform NovaCast's existing condition strings in `ConditionsPanel.tsx` / `recommendations.ts`. No `SolunarPeriod` / hardcoded moon. |
| `data/model/Species.kt` | Port selectively (P15) | Reference data for the 5 supported species, as a const in `data/recommendations.ts` (or a sibling `data/species.ts` if it gets large). Verify temp ranges. |
| `data/model/TackleItem.kt` | Port schema (P6); **never `DefaultTackleSeed` as owned gear** (§3.4) | Extend the tacklebox shape in `App.tsx` (`novacast_tacklebox` localStorage key) and the UI in `NovaCastTacklebox.tsx`. Add rod/reel/line/line strength. Firestore sync waits for Priority 6 (optional auth). |
| `data/model/CatchAndPlan.kt` (`CatchLog`) | Port schema (P7) | New optional catch-log store, local-first like the tacklebox, with Firestore sync after Priority 6. UI placement goes through §25 diagnosis (likely a workspace tab next to Tacklebox, plus a quick "Caught one" action in On the Bank). |
| `data/model/CatchAndPlan.kt` (`GamePlan`) | Skip for now | NovaCast's Game Plan is the wizard. Saving plans is a new feature, not a port. Revisit only if asked. |
| `data/model/MentorCatalog.kt` | Harvest details only (P11, P13, P14) | Backlash → existing `backlashGuide` in `NovaCastTacklebox.tsx` (no third version). Knots/bait/reels → during Reference/Tacklebox consolidation. Walmart items → only if Walmart Run gets built, **no prices**. |
| `data/model/CustomVoiceTrigger.kt` | Port taxonomy (P8) | Priority 7 voice-coach module, colocated with On the Bank. Exact file decided in that phase's diagnosis. |
| `data/model/WaterBody.kt` | Enums as concept only (P9); **never `WaterCatalog`** (§3.2) | Source/access badge on Recon results in `NovaCastRecon.tsx`, set from the real result source. |
| `data/local/VoiceCommandPreferences.kt` | Port behavior (P8) | Same voice module, `localStorage` instead of SharedPreferences. |
| `voice/VoiceAssistantManager.kt` | Port intent-routing shape (P8); **rewrite all responses** (§3.5) | Same voice module, Web Speech API. Responses are templated from real NovaCast state only. |
| `data/db/*.kt`, `data/repository/NovaCastRepository.kt` | **Never** (Room; seeded fakes §3.4; fake custom-water coords §3.2) | Nothing. NovaCast data goes through `services/database/` only. |
| `ui/NovaCastViewModel.kt` | Never (platform) | Nothing. The `logCatch` pre-fill idea is captured under P7. |
| `ui/screens/OnTheBankScreen.kt` | UX reference + P10 copy; **never the "Live Conditions" card** (§3.3) | On the Bank rendering in `App.tsx` (`startOnTheBank` / workspace). Use as a layout reference for "Fish aren't biting? → diagnosis / adjustment / swap". |
| `ui/screens/IntelligenceScreen.kt` | UX reference only; **never "PINPOINT MATCH"** (§3.5) | Workspace results in `App.tsx`: how beginner guidance + Plan A/B/C + "in your box" could be laid out. |
| `ui/screens/HandsFreeAiScreen.kt` | UX reference only (P8) | Priority 7 voice UI. Don't call it AI unless it is. |
| `ui/screens/CatchLogScreen.kt` | UX reference only (P7); drop "strike formulas" copy | Catch-log UI (P7). |
| `ui/screens/TackleboxScreen.kt` | UX reference only (P5/P6) | `NovaCastTacklebox.tsx`. |
| `ui/screens/LearnAndFunScreen.kt` | Skip; NovaCast already has richer reference content | `NovaCastReference.tsx` stays the reference home. |
| `ui/screens/WalmartRunScreen.kt` | Not scheduled (P14) | Walmart Run stub in `App.tsx`, if ever built. |
| `ui/screens/WaterDiscoveryScreen.kt` | **Never** (§3.1 fake GPS, Canvas map) | Nothing. `NovaCastRecon.tsx` is the real implementation. |
| `ui/screens/GamePlanScreen.kt`, `HomeDashboardScreen.kt` | Skip | NovaCast home tiles and wizard already exist. Don't restructure (blueprint "no shifting"). |
| `ui/dialogs/AllDialogs.kt` | Field lists only: `AddTackleDialog` (P6), `LogCatchDialog` (P7) | Forms in `NovaCastTacklebox.tsx` / catch-log UI. Skip `ConditionsEditorDialog` (NovaCast fetches weather), `AddWaterDialog` (NovaCast has `customLakes`), `CreatePlanDialog` (§3.4 prefill). |
| `ui/dialogs/FeedbackContactDialog.kt` | **Never** (§3.6) | Priority 8 gets a real persisted design separately. |
| `ui/dialogs/VoiceCommandsCustomizerDialog.kt` | UX reference (P8) | Voice settings UI in Priority 7. |
| `ui/components/CommonComponents.kt` | Skip; `SolunarFeedingCard` renders fake data (§3.3) | Nothing. |
| `ui/theme/*`, `MainActivity.kt`, `res/`, Gradle, tests | Never (platform) | Nothing. |

---

## 5. Order of work

Each step is a separate, approved unit of work following blueprint §25. None of them reopens Priority 1 / Priority 5 location work, which still needs its on-device field test.

0. **Done:** reference copy at `reference/fishintuition/`, this plan, link from `CLAUDE.md`. No feature code touched.
1. **✅ Troubleshooting content (Priority 4).** Lowest risk, pure content, and the next open blueprint item.
   - Port P1 tactical adaptations (edited per §3.7) and merge P11 backlash points into the *existing* backlash content.
   - Place it in `NovaCastReference.tsx` as a new tab using the `TABS` + data + `*Tab()` pattern. If the Reference/Tacklebox duplication is consolidated first, put it in the consolidated home.
   - FishINtuition does **not** cover blueprint §19's snagged lure, bottom fouling, line problems, or stuck in cover. Those still need original writing.
2. **✅ On the Bank "what next" (Priority 2 / §10).** Do the Priority 2 audit of the existing On the Bank wiring first, then add P2 Plan A/B/C, P3 beginner guidance, P4 rule merges, and P1 adaptations as an in-session "fish aren't biting?" panel. All new logic goes in `data/recommendations.ts`. Add P10 clarity copy.
   - *Caveat:* NovaCast's weather call is OpenWeatherMap's **current** endpoint, which returns pressure but **no trend**. Any rule keyed on "falling / rising" needs a real trend source (forecast/history endpoint) or must fall back to the user's observation. Don't assume a trend.
3. **✅ Tackle Box manual entry + owned-gear matching (Priority 3 / §12).** P6 schema/form (with rod/reel/line), then P5 matching feeding step 2's recommendations. localStorage first, no forced account.
4. **✅ Catch Log (Priority 3 / §13).** P7: optional and never nagging (§15). Local-first, pre-filled only with real known values. Firestore sync after Priority 6.
5. **✅ Recon source/access badges (§4/§5).** P9: small and could slot in any time after Priority 1 is field-verified. The labels must reflect the real source of each result.
6. **✅ Voice coach (Priority 7 / §11).** P8 intent taxonomy + editable phrases + Web Speech API, with every spoken line built from real state (step 2's output). Visual UI stays primary. Decide then whether a real LLM is involved. If so, no client-side secrets (blueprint §11).
7. **Not scheduled; only on request:** Walmart Run screen (P14, no prices), species expansion beyond the current 5 (P15), saved game plans, real moon/sun computation, knot/bait/reel detail merges (fold into the Reference/Tacklebox consolidation).

**Never scheduled:** everything in §3.
