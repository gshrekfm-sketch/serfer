# 🌊 Wave Rider

Endless surf runner for the browser. Jump, dive under gulls, land tricks, collect coins and unlock boards and outfits. Pure HTML5 Canvas — no build step, no dependencies.

## Play locally

Open `index.html` in a browser, or serve the folder. `serve.py` disables caching so an old cached file can never mix with new ones (the game also shows a red "reload" bar if it ever detects mismatched files):

```bash
python serve.py 8771      # static server with no-cache headers (recommended)
# then open http://localhost:8771
```

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Jump (hold = higher) | tap / hold | Space, ↑, W |
| Dive / fast-fall | swipe down | ↓, S |
| Kickflip (in air) | tap | Space |
| Grab (in air) | hold | hold Space |
| Spin (in air) | swipe left/right | ← → |
| Pause | ❚❚ button | Esc, P |

## Features

- Landscape and **portrait phone mode** (layout, HUD and menus adapt; rotating mid-run pauses the game)
- Wave-riding physics: the board follows the water at nose and tail, launches off kickers, lands with squash and pitch bounce
- Skeletal 2D rider with IK legs and arms, pose blending, 5 outfits
- Procedural water (caustics, ripples, foam), day → sunset → night → dawn cycle
- Chunk-based level generation that gets harder with distance
- Energy → Boost, combos, tricks, Perfect/Sloppy landings
- Shop (16 boards with perks and patterns, 8 outfits, 4 rarities), 9 upgrades with steep cost curves, daily quests, login streak, free gift
- **5 biomes** (Tropical Bay, Storm Coast, Arctic Sea, Volcano Reef, Neon Harbor) with their own scenery, weather, wave shapes and obstacles; smooth cross-fades between them
- **Events**: tsunami chase, lightning storm, volcanic eruption, whale jump, kickers and coin rain, with title banners
- Near-miss bonus with slow-mo, coin magnet, boost bloom, water reflections and under-water shark bodies
- Procedural adaptive music and SFX (WebAudio)
- Progress saved in `localStorage`

Rewarded ads are **simulated** (see `showAd()` in `js/ui.js`).

## Project layout

```
index.html      entry point
css/style.css   UI styling
js/save.js      localStorage save data
js/data.js      boards, outfits, quests, upgrades
js/icons.js     SVG icon set
js/audio.js     SFX + procedural music
js/char.js      rider rig, board, shop previews
js/game.js      physics, generation, rendering, HUD
js/ui.js        screens and actions
ROADMAP.md      100-point plan
```

Deterministic stepping for tests in the console: `WR.game.step(seconds)` (update + render) and `WR.game.tick(dt)` (update only).

## Roadmap

See [ROADMAP.md](ROADMAP.md).
