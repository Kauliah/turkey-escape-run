# Gobble Dash — play-test log

Browser: headless Chromium (Playwright cache), 1280×720. Served locally
with `node serve.ts`. No network requests; every file the game loads sits
under `game/`.

## Interactive browser test (keyboard + mouse)

- Title screen loads: "GOBBLE DASH — A Turkey's Great Escape", instructions,
  START THE ESCAPE button, best-score line.
- Clicking START (mouse) starts the run; HUD appears (score, corn, distance
  + stage, 3 hearts, farmer-proximity bar, mute state).
- A bot played with keyboard only (Space to jump ground hazards, ↓ to hide
  in haystacks, never jumping at flying knives — they fly at jump height):
  338 m reached with 1 life left on the final run; an earlier run survived
  370+ m still playing with all 3 lives. Hazards jumped, corn collected,
  hides used (farmer searches, then the gap re-opens).
- Escape path: turkey placed 40 m from the woods, bot played the final
  stretch → ESCAPED! screen at 2400 m with score, distance, corn and
  restart button.
- Caught path: farmer gap forced to 4 px → corner, lunge, CAUGHT! screen
  with the farmer holding the turkey upside down, score tally, restart.
- Restart: clicking RUN AGAIN on either end screen starts a fresh run.
- Console errors across every run: **0**. External requests: **none**.

## Balance fixes found by the bot

- First runs died at ~30 m: the farmer closed too fast after a stumble and
  his lunge could not be dodged. Fixed: slower chase drift, smaller
  stumble loss, wider hazard spacing per stage.
- The farmer could never actually catch the turkey: his corner and lunge
  code floored the gap at 90–110 px. Fixed: the gap floor now never rises
  above the gap itself, and a lunge that reaches zero is a catch.
- The first play screenshot showed CAUGHT! because the staged play scene
  kept running live. Fixed: `?shot=` scenes render one frozen frame.

## Screenshots

Four JPEGs in `screenshots/`, all 1280×720 and under 256 KiB, real renders
of the game's own code in the browser (`?shot=play|start|escape|caught`):

- `1-play.jpg` (cover) — mid-run in THE BARN: turkey mid-jump over a crate,
  farmer closing in with "SPOTTED! JUMP!", HUD, corn, haystack, flying knife.
- `2-start.jpg` — title screen with instructions and start button.
- `3-escape.jpg` — ESCAPED! end screen, 2400 m, new best escape.
- `4-caught.jpg` — CAUGHT! end screen, farmer holding the turkey.

## Dossier check

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/` with
`game/`, `screenshots/` and a valid `dossier.json` (453,351 bytes).
