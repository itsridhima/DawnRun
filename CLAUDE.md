@AGENTS.md

# Developing Dawn Run

For any game-development task, load the `router` skill first and follow the skill it points to.

## What we are building

A co-op zombie run through a hospital campus at night. One run is five missions (M1 crash yard, M2/M3 keycards and the lab, M4 carry the cure to the roof, M5 kill Subject Seven and escape at the helipad), against a dawn clock. Four heroes (Cinder, Sol, Anvil, Kite), each with one weapon, a Q ability and an ultimate. Zombie types: Walker, Runner, Screamer, Brute, Grabber, and the boss. Each run rolls random variants (insertion point, blocked route, power switch or holdout).

Design goals to protect when changing things: teamwork beats solo skill (revive, cure carrier, Grabber pins), the clock keeps pressure on, and weapons stay learnable (the web version uses fixed recoil patterns).

## Where things live

- Hero and weapon numbers: `Source/DawnRun/DawnRunTypes.h` (Unreal) and `web/src/data.js` (browser). They are separate copies and have already drifted. When you change a number, change both or say which one you left.
- Zombie behaviour: `DawnRunZombie.cpp`, boss in `DawnRunBoss.cpp`, spawning pace in `DawnRunGameMode.cpp` (the director). Web: `web/src/zombies.js`.
- Mission flow and spawn markers: `DawnRunMissionActors.cpp` and `DawnRunMarker.h` (`EMarkerKind`). Map layout comes from `Tools/build_greybox.py` and `Tools/map_dressing.py`.
- HUD: `DawnRunHUD.cpp` / `DawnRunUI.cpp`; web: `web/src/hud.js`, `minimap.js`, `touch.js`.
- AI features (briefing, horde recipe, Ask Vale, news): `DawnRunAI.cpp` calling `AIServer/server.mjs`.

## How to work

1. Find the smallest change that gives the player the new thing. Do not refactor around it.
2. Make the change in the version the user is playing. Ask which one if it is unclear. Port to the other only when asked.
3. Verify before saying it works (see below). Report what you ran and what you saw, not "should work".
4. Commit one feature at a time, only when asked.

## Verifying

- Web: `cd web && npm run build` must pass. Then play it in the browser pane and look at the console. For HUD or controls changes, also check the mobile viewport.
- Unreal: compile the C++ module, then play in the editor as a listen server with 2 players for anything that touches replication, pickups, revive or abilities. There is a dev auto-shoot mode for checking zombie kills.
- Balance changes: state the before and after numbers and the reasoning (time to kill, ammo per room). Do not tune by feel alone.

## Unreal specifics

- Engine is 5.8. API names drift between versions, so check the existing code in `Source/DawnRun/` for the pattern before using an engine API from memory.
- Do not read through the engine's own source tree. Look at this module, or search the docs.
- Gameplay is server-authoritative. New actions need a server RPC and replicated results; clients only send intent.
- Runtime spawns need navmesh to be ready and must respect the zombie spawn cap.
- Start the editor before Claude's `unreal-mcp` tools can connect (`.mcp.json`, port 8000). Change assets in small batches, since long batch calls can drop the connection.
- Re-running `Tools/build_*.py` overwrites what it built. Edit the script, not the result.

## Web specifics

- three.js r170 with Vite. Models, textures and sounds are generated in code or converted by `web/scripts/fbx2bin.mjs`, so avoid adding loose asset files.
- Mobile is a real target: new inputs need a touch control, and new HUD elements need to fit a phone screen.
- Solo differences from Unreal (self-revive with F, scripted Vale lines, smaller horde) are on purpose.

## Things not to do

- Do not commit `.env`, the Gemini key or `DAWNRUN_AI_SECRET`.
- Do not make the game depend on the AI server. Keep the 3 second timeout and the rule-based fallback on every AI call.
- Do not add copyrighted or unlicensed assets. Note the source and licence of anything new.
- Do not delete or rewrite `Content/` maps or assets without asking; they are binary and not mergeable.
