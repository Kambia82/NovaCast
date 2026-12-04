# FishINtuition: Where Things Stand

**This is the one place.** Updated 2026-11-30. Every earlier NovaCast/FishINtuition chat session has been folded in here (list at the bottom). Come back to this repo and this file for everything. The detailed notes live in `CLAUDE.md`; the product plan is `NOVACAST_BLUEPRINT.md`; the app-store plan is `FISHINTUITION_PORT.md`.

## The decision (2026-11-30)

- **This web app is FishINtuition.** It's the one that's live, uses real data, and gets wrapped for Google Play and the App Store (Capacitor, one codebase).
- **The Kotlin Android app** (GitHub `Kambia82/FishINtuition`, made in Google AI Studio) is a **reference only**: its look, screen ideas and native voice handling. Its water, GPS and conditions are fake, so it isn't built on. An exact copy already sits in `reference/fishintuition/` (checked 2026-11-30: identical files).
- The 2026-11-27 audit session had suggested the opposite (Kotlin first). Your "one place" answer settles it: web app first.

## Live now (fishintuition.web.app)

Home screen (2026-12-03, owner: "everything's hidden behind another choice"): **Find Water** (opens straight to the map of water around you) · **Cast** (I'm here) · **Drive** (map follows you, water nearby with Go / Save) · **Plan a Day** (Game Plan) · **Trip** (with friends) · **Coach** · **Gear Grab** · **Learn** · **Tacklebox** · **Play**.

Changed 2026-12-03 after the owner's phone test: every pin on the map has a name ("Pond off McNamee Rd" for unnamed ones; names hide when zoomed far out); no more "Browse the map" step; Cast leads with **Tie this on: Plan A** and shows how to fish it right away ("Tied on something else?" is underneath).

Map look (2026-12-03, owner: "Like Google maps"): light gray land, white roads, yellow highways, green parks, bright blue water with the names in blue. Names never stack on top of each other (tap a pin to see its card).

- **Recon:** water near you anywhere in the US (lakes, ponds, rivers, creeks). Google-like street map by default, plus Satellite and Dark. Filter chips (fish, public land, size, distance, lakes vs. rivers), pins colored by public land, photo cards, pull-up list. Tap or long-press any water. Directions, "Can I fish here?", Fish Here, Save to My Spots. Drive (its own home tile) follows you and lists water nearby with Go and Save. Plan a Day and Trip are their own home tiles too.
- **Cast:** asks if you're at the last lake first. Where to start (from the wind, with the bank in gold on a lake map), **Tie this on** (Plan A first; anything else under "Tied on something else?"), how to rig it, how to fish it, what to switch to. Artificial lures by default, Live bait as a choice.
- **Coach:** hands-free voice coach (built-in answers until the AI key exists), "Check my rig with a photo", "Use your own AI" (copy a ready message to ChatGPT, Claude or Gemini).
- **Gear Grab:** checklist from today's plan, saved picks, where to buy.
- **Learn:** 🪢 Rigs (13 rigs, step by step), reels, lures, line, knots, fly, Fix It, 🌦️ Read the Weather (why the conditions pick the lures).
- **Play:** Rig It Right: rig it, cast it, fish it, land it. 13 levels. **On hold** (your call).
- **Tacklebox:** your gear, catches (phone only), saved picks.
- Weather fills in by itself (Open-Meteo, with the National Weather Service as backup).

## Needs your phone

- **Best baits cards** (Cast step 2 and Plan a Day): drawing, size, speed, colors for today's water; tap a water color to change them.
  - 2026-12-04: redone to look like the reference: detailed lure drawings, real lure colors per kind of lure (tap a color to repaint it), no buzzbait on top in cool December water.

- Recon: is your dot in the right place (Precise location on)? Does the map look like Google Maps, with street names and blue water names?
- Cast at a real pond: Recon → Directions → reopen → Cast.
- Drive mode as a passenger: does the screen stay on and the map follow?
- Play: press-and-hold on the cast and reel buttons.

## Waiting on you

- **AI coach:** which AI (Claude is built; compare first), and whether it's ever paid.
- **Firestore access** for the server's cache: Google Cloud → IAM → give `novacast-26e4c@appspot.gserviceaccount.com` the role **Cloud Datastore User**. Repeat searches will get faster.
- **Google Play app ID** before the first store upload (it can never change). Suggested: `com.fishintuition.app`. The Kotlin app's `com.aistudio.novacast.wtrqkx` isn't a good permanent name.
- **Game:** go/no-go on hands-on rigging (drag parts, slide the bobber, tie the knot).
- **Old branches:** delete the safe list in `CLAUDE.md` on GitHub when you want (I can't delete branches).

## Next up

1. "Ask" bar on home (needs the AI key)
2. "Where to stand" on a lake (step A: from the outline + wind, free)
3. App-store builds (Capacitor; reuse the Android/iOS shells on the old `integration/novacast-complete` branch)

Done from your list: save spots, colored access, satellite, seasonal line, live bait choice, Trip Planner, Drive mode, Rig It Right.

## Every session, folded in

| When | Session | What came out of it | Where it lives now |
|---|---|---|---|
| Jul 24–29 | File upload, Firebase deploy obstacles, repo audit, deploy regression, git remotes | First deploys, early audits | `main` (docs in `archive/old-docs/`) |
| Aug 8–20 | On the Bank field bugs, location diagnosis, waterbody discovery, git status | Supabase → Firestore fix; USGS water search; CI permissions | `main` |
| Aug 28 | Code files clarification | 3D map experiment | branch `claude/code-files-clarification-jdsbgg` (not used) |
| Sep 2–Oct 6 | Full implementation, commit history check, deployment audit | Laptop work, security notes, deploy audit | `main`; laptop work on `preserve/laptop-2026-10-04` |
| Oct 9–11 | Android app completion | Capacitor Android/iOS shells, native GPS/voice (redesign request was cut off, not done) | branch `integration/novacast-complete` (never merged; mine it for the store builds) |
| Oct 27 | VS Code remote tunnel | Laptop ↔ cloud setup | nothing to carry |
| Nov 13–30 | **This session** | Everything live today (PRs #3–#49) | `main` |
| Nov 15 | Code audit | Audit bundle | findings already folded into `CLAUDE.md` |
| Nov 27 | FishINtuition audit fixes | Audit of the Kotlin app; 4 open questions | answered above (web app first; iOS via Capacitor; app ID and AI still yours) |

Unrelated sessions (SimpleChef, Warrant Officer, passkeys, Gmail, Chrome scripts, whendough, ports) were left alone. You can archive the old NovaCast sessions in the Claude app: nothing in them is missing from here.
