# WAVE RIDER — 100-point roadmap

Strategy: **web-first** (instant play, zero install → portals: Poki / CrazyGames / Yandex Games / Facebook Instant), then wrap the same build with Capacitor for iOS/Android. Web gives the fastest loop for tuning retention before spending on UA.

Legend: ✅ in build v0.2 · 🔜 next sprint · ⬜ later

## A. Core gameplay
1. ✅ Jump / hold-for-height / dive / fast-fall
2. ✅ Air tricks: kickflip, grab, spin (+ stumble risk on bad landing)
3. ✅ Chunk-based generation (easy / medium / hard / coin-rain event)
4. ✅ Forgiving hitboxes, jump buffer, coyote time
5. ✅ Energy bar → invulnerable Boost
6. 🔜 Perfect-landing bonus on wave down-slopes
7. 🔜 Near-miss bonus (graze an obstacle → slow-mo + points)
8. 🔜 Shield bubble power-up
9. 🔜 Magnet power-up
10. 🔜 Coin ×2 power-up
11. ⬜ Ramp waves that launch the rider
12. ⬜ Driftwood / rail grind trick
13. ⬜ Barrel (tube) sections with bonus for riding inside
14. ✅ Tsunami chase event (outrun the wall)
15. ⬜ Giant-shark boss chase every 1000 m
16. ⬜ Dolphin boost rings
17. ⬜ New obstacles: jellyfish, sea mines, whirlpool, kayak, iceberg
18. ⬜ Milestone flags every 500 m with rewards
19. ✅ Storm weather (lightning, rain, fog)
20. ⬜ Dynamic difficulty (auto-ease after 3 quick deaths)

## B. Controls & game feel
21. ✅ One-thumb controls, learnable in 3 s
22. ✅ Screen shake on crash
23. ✅ Speed ramp 300 → 720 px/s
24. 🔜 Hit-stop on big tricks
25. 🔜 Camera zoom + speed lines in Boost
26. ⬜ Haptics (navigator.vibrate / Capacitor Haptics)
27. ⬜ Gamepad support
28. ⬜ Remappable keys
29. ⬜ Left-handed layout for swipe zones
30. ⬜ Accessibility: reduce-motion, colour-blind palettes, big-UI mode

## C. Character & art
31. ✅ Skeletal 2D rig with IK legs/arms (pose blending)
32. ✅ Outfit system (5 outfits)
33. ✅ Board designs + patterns (7 boards)
34. ✅ Wipeout tumble animation
35. ✅ Day → sunset → night → dawn cycle
36. ✅ Parallax islands, clouds, birds, stars/moon
37. 🔜 Hats, sunglasses, board stickers
38. 🔜 Emotes on the results screen
39. 🔜 Companion pets (seagull, turtle, dolphin)
40. ⬜ 50+ boards, 30+ outfits
41. ⬜ Trail effects (fire, neon, bubbles, stars)
42. ✅ Biomes: tropical, storm, arctic, volcano, neon harbor (space ocean later)
43. ⬜ Water reflections + soft shadow under the rider
44. ⬜ Move rendering to PixiJS/WebGL (batching, filters)
45. ⬜ Sprite atlas + asset streaming
46. ⬜ Victory / celebration animation for new records
47. ⬜ Splash variety per surface speed
48. ⬜ Photo mode

## D. Audio
49. ✅ Procedural adaptive music (tempo scales with speed)
50. ✅ Ocean ambience, SFX set
51. 🔜 Combo-pitched coin SFX
52. ⬜ Layered stems (add drums/bass by combo)
53. ⬜ Per-biome tracks
54. ⬜ Voice barks ("Gnarly!")
55. ⬜ Audio ducking around ads
56. ✅ Mute toggles (SFX / Music)

## E. Meta progression
57. ✅ Skill upgrades: Acrobat / Survivor / Collector
58. ✅ Board perks (coin / trick / energy / magnet)
59. ✅ Daily quests (3 per day)
60. ✅ 7-day login streak
61. ✅ Free gift every 4 h (rewarded ad)
62. ⬜ Weekly quests
63. ⬜ Player level + XP
64. ⬜ Achievements (50)
65. ⬜ Sticker album (collect for achievements)
66. ⬜ Board mastery levels
67. ⬜ Chests with pity timer
68. ⬜ Daily spin wheel
69. ⬜ Season / trophy road
70. ⬜ Limited-time events
71. ⬜ Prestige / rebirth

## F. Social & viral
72. ✅ Ghost of your best run
73. ✅ Share button (Web Share API)
74. ⬜ Friends' ghosts
75. ⬜ Global + friends leaderboard
76. ⬜ Weekly tournaments with prizes
77. ⬜ Auto-clip last 10 s → vertical video / GIF
78. ⬜ Challenge links ("beat my 2,340")
79. ⬜ Referral rewards
80. ⬜ Crews (clans)
81. ⬜ Async duels
82. ⬜ Profile: name, avatar, badges

## G. Monetisation
83. ✅ Rewarded slots designed: Continue, ×2 coins, free gift (simulated)
84. ⬜ Real ad SDK (AppLovin MAX / portal SDKs)
85. ⬜ Interstitial cadence with caps (never in first 3 runs)
86. ⬜ No-Ads IAP
87. ⬜ Starter pack + weekly offers
88. ⬜ Season pass (free + premium track)
89. ⬜ Regional price localisation
90. ⬜ Server-side receipt validation
91. ⬜ Store A/B tests

## H. Tech, live-ops, launch
92. ⬜ PWA: offline + install prompt
93. ⬜ Portal SDK integrations (Poki, CrazyGames, Yandex)
94. ⬜ Capacitor builds for iOS/Android
95. ⬜ Cloud save + auth (Firebase / Supabase)
96. ⬜ Remote config for balance
97. ⬜ Analytics funnel: FTUE, D1/D7/D30, ARPDAU, run length
98. ⬜ 12-language localisation (English first)
99. ⬜ GDPR/COPPA consent flow, anti-cheat, server-validated scores
100. ⬜ Soft launch (CA/AU), KPI gates (D1 ≥ 40 %, D7 ≥ 12 %), ASO + creator seeding

## Gates before spending on UA
- Average first run ≥ 60 s, 3+ runs in first session
- D1 ≥ 40 %, D7 ≥ 12 %
- Crash-free ≥ 99.5 %, 60 fps on a 2019 mid-range phone
