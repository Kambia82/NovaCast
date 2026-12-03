# NovaCast: Where Things Stand

Plain-English summary for the owner. Updated 2026-11-18. The detailed notes live in `CLAUDE.md`; the product plan is `NOVACAST_BLUEPRINT.md`; the rename/app-store plan is `FISHINTUITION_PORT.md`.

## Live now (fishintuition.web.app)

Home screen (2026-12-03, owner: "everything's hidden behind another choice"): **Find Water** (opens straight to the map of water around you) · **Cast** (I'm here) · **Drive** (map follows you, water nearby with Go / Save) · **Plan a Day** (Game Plan) · **Trip** (with friends) · **Coach** · **Gear Grab** · **Learn** · **Tacklebox** · **Play**.

Changed 2026-12-03 after the owner's phone test: every pin on the map has a name ("Pond off McNamee Rd" for unnamed ones; names hide when zoomed far out); no more "Browse the map" step; Cast leads with **Tie this on: Plan A** and shows how to fish it right away ("Tied on something else?" is underneath).


- **Recon:** saves your spots to a private My Spots list; finds lakes and ponds near you anywhere in the US (USGS map data), draws them on a dark map, names unnamed ponds by the streets around them, gives Directions, "Can I fish here?" and Fish Here.
- **On the Bank** (at the water): remembers the water you picked in Recon today, tells you which bank to start on from the wind, asks what's on your line, then how to cast it and what to switch to. The hands-free coach is a button that opens its own screen.
- **Game Plan** (planning ahead): the step-by-step questions, best times from real sunrise/sunset, full lure plan A → B → C, shopping list. Weather fills in automatically (free Open-Meteo service).
- **Gear Grab** (was Walmart Run): a checklist that changes with your fish, reel and today's plan, and where to buy it (Walmart, Bass Pro/Cabela's, Academy, Dick's, local bait shops).
- **Recon:** rivers and creeks (blue lines), "Can I fish here?" from the public-lands map, and tap any water on the map that isn't listed.
- **On the Bank:** a small map of your lake with the bank to start on in gold, "How to rig it", and "Use your own AI" (copy a ready-made message for ChatGPT, Gemini or Claude).
- **Easy link:** fishintuition.web.app
- **Tacklebox:** save your own gear; the plan points out what's already in your box.
- **Catch Log:** optional, stored on your phone only.
- **Trout and fly fishing:** pick Trout as your fish and Fly Rod & Reel as your reel; the plan switches to trout lures or flies. Learn & Fun has a new Fly section.
- **Learn & Fun:** knots, line, reels, bait and the Fix It troubleshooting guide.
- **AI coach:** built, but switched off until you choose the AI and add its key. Until then it uses built-in answers.

## Needs your phone

- Re-test Recon: turn on Precise location for Chrome first, then check your dot is in the right place.
- Try the new On the Bank at a pond: Recon → Directions → reopen the app → "Start fishing".
- "Can I fish here?" has never been confirmed working from a phone.

## Waiting on your decision

- Which AI runs the coach (Claude or Gemini), and whether it ever becomes paid.
- The old `integration/novacast-complete` branch holds work that never reached the live app, including the iPhone and Android app shells. Decide whether to bring parts of it in during the rename.

## Next up (your idea list, in order)

1. ✅ Save a spot from Recon (done 2026-11-15)
2. ✅ Color-coded access on the map (done 2026-11-25: green pins on public land)
3. ✅ Satellite view (done 2026-11-25: satellite is now the default, with street names; filter chips, pull-up list and photo cards added the same day)
4. ✅ Seasonal home screen (done 2026-11-26: one seasonal line on home; the "why" lives in Learn & Fun → Read the Weather; Cast asks before using the last lake)
5. "Ask" bar on the home screen
6. ✅ Lure / live bait toggle
7. ✅ Trip Planner for several anglers
8. ✅ Auto-refresh after driving 20+ miles, plus Drive mode (done 2026-11-26)
9. ✅ "Rig It Right" mini-game (done 2026-11-26, Learn & Fun → 🎮 Rig It Right)
10. "Where to stand" on a lake

The app now shows the FishINtuition name (done 2026-11-15). Then: the app-store builds.
