# Sunny Acres — FarmVille-Style Isometric Web Game

A cozy isometric 2.5D farming web game inspired by classic Zynga FarmVille, built with React, TypeScript, Vite, and HTML5 Canvas 2D.

> **A Liam's HomeLab App**

## Features

- **🎓 Cartoon Guided Farm Tutorial**: Interactive 7-step Uncle Barnaby farm tour with chunky bouncing cartoon arrows & pulsing highlight rings pointing directly to your plowed plots, toolbar, Stamina/Lemonade cup, Barn, Seed Market & Orders — auto-starts for brand-new farms (with a `+25 🪙` graduation gift!) and can be replayed anytime from the Main Menu or HUD (`🎓 Tour`).
- **Customizable Farmer Creator (Boy / Girl Farmer)**: Choose **👨‍🌾 Boy Farmer** or **👩‍🌾 Girl Farmer** (with distinct country overall outfits), name your farmer and farm, and customize skin tone, hair style & color, hat (straw hat, farm cap, bonnet, or none), shirt, and overalls with a live animated preview. Post-creation makeovers are available at the **🎩 Town Tailor (`1,500 🪙`)**.
- **Massive Scrollable Farmland (Up to `128×128` — 16,384 Tiles!)**: Start on **Classic (`24×24`)**, **Grand Ranch (`36×36`)**, **Mega Estate (`48×48`)**, **Frontier (`64×64`)**, **Kingdom (`96×96`)**, or **Continent (`128×128`)** — or buy **🗺️ Land Expansions** in-game to grow your existing farm without losing a single crop or building! Backed by screen-corner culled 60 FPS rendering, winding meadow creeks with bridges, `0.25×` zoom-out, `Shift + WASD` fast pan, and drag-to-pan Minimap.
- **4 Save Game Slots, Autosave & DevBox 3 Cross-Device Sync**: Manage up to **4 independent farms** (Load, Save As, Overwrite, Delete), with one-click Quick Save (`💾`), toggleable **15-second Autosave**, and automatic **☁️ HomeLab Cloud Sync** (`GET/PUT/DELETE /api/saves/:slot`) so your farms sync seamlessly across Mac, iPad, and phone!
- **Mouse-Driven Movement & Action Queue**: Left-click anywhere to walk your farmer there, or click multiple plots in sequence to plow, plant, water, and harvest automatically.
- **6-Stage Detailed Plant Growth & Withering**: Custom isometric Canvas artwork across 6 distinct stages — Planted Seeds, Tiny Sprouts, Young Leafy Plants, **Tall & Budding Foliage** (watch Sweet Corn shoot up tall with golden tassels!), Developing Produce, Ripe Sparkling Harvests, **Wilting Warnings**, and **Withered Crops**.
- **12 Vegetables & Fruits Economy**: Start with **Carrots** and unlock **Crisp Lettuce, Tomatoes, Golden Potatoes, Sweet Corn, Strawberries, Bell Peppers, Blueberries, Broccoli, Pumpkins, Royal Eggplants, and Watermelons**.
- **Farm Animals, Loyal Farm Dog & Orchard Fruit Trees**: Raise roaming **Chickens** (with cozy Coop roosting), **Sheep, Cows, and Truffle Pigs** that produce **Eggs, Wool, Milk, and Black Truffles**, adopt a **🐕 Loyal Farm Dog** (`350 🪙`) that automatically chases off Pesky Crows and PvP Gophers, **pet your animals** for hearts & cheeky comic speech bubbles, and plant permanent **Apple, Orange, and Cherry Trees**.
- **Chicken Coops, Livestock Pastures, Fences & Herding**: Build `2×2` **Chicken Coops** (`+35%` egg speed + one-click egg collection), `4×4` **Livestock Pastures** (`+25%` livestock speed + enclosed paddock), or custom auto-connecting **Wooden Fences & Gates** — and use the **🐾 Herd** tool to move animals into any coop or pen.
- **Strategic Farming**:
  - **📋 Timed Town Orders**: Fulfill timed town delivery contracts for **+55% bonus coins** and XP.
  - **💦 Brass Sprinklers & 🎃 Scarecrows**: Place `3×3` auto-watering Sprinklers and `5×5` Scarecrows that prevent withering and repel **🐦‍⬛ Pesky Crows** (or click crows to shoo them away!).
  - **✨ Soil Fertility & Crop Rotation**: Rotate different crops on the same plot for **Rich Soil** (`+30%` growth speed + 25% chance of a **Double Harvest**); planting the same crop back-to-back tires the soil (`-20%`).
- **Artisan Crafting Buildings & Country Village Decor**: Build `2×2` **🧀 Dairy Creamery**, **🥧 Country Bakery**, **🍯 Cider & Jam Press**, and **🧶 Wool Loom**, plus **🌬️ Spinning Windmills** (`+40%` nearby artisan speed), **🗼 Grain Silos** (`+5%` crop sell value, stacks to `+20%`), **🪨 Cobblestone Paths**, **🌺 Blooming Flowerbeds**, **🪑 Country Benches**, and **🏮 Glowing Lantern Posts**.
- **Drag-to-Farm, Tractors (`H` Horn!), UFO Golden Crops & Mastery Ribbons**:
  - Hold left-click and **drag across rows** to farm entire fields smoothly, unlock **`2×2` Farm Tractor** & **`3×3` Super Harvester** upgrades, and press **`H`** to honk your Tractor Horn (`📯 HONK HONK!`) and startle nearby chickens!
  - Watch for the **🛸 Rare Mini UFO** that zaps a crop into a sparkling **🌟 Giant Golden Prize Crop (5× harvest yield!)**.
  - Watch the live **📰 Market Bulletin** ticker for **+50% Festival Booms** and collect **🏅 Bronze / Silver / Gold Mastery Ribbons** for permanent sell-value and growth-speed perks.
- **🌤️ Weather Forecast, Rain & Seasons**: Live 3-cycle Weather Almanac (**☀️ Sunny**, **🌧️ Rain Showers** with animated raindrops & free farm-wide auto-watering, **🔥 Heatwaves** with `+30%` growth & `2×` withering outside Scarecrows) and rotating **🌸 Spring / ☀️ Summer / 🍂 Autumn** palettes with drifting petals/leaves and **`+35%` seasonal sell bonuses**.
- **⚔️ Harvest Rush Multiplayer PvP**: Host or join 10/20/30-minute LAN profit farm-offs (up to 6 players + optional **AI Rival Barnaby 🤖**), shared supply/demand market shifts, contested **⚡ Gold Rush Orders**, **4 Playful PvP Pranks** (**🐦‍⬛ Crows**, **🐹 Whack-a-Mole Gopher**, **⛈️ Muddy Storm Cloud**, **🚪 Great Gate Caper**), **⚡ Final 2-Minute Golden Frenzy** (`2×` growth & `2×` Gold Rush rewards), live scoreboard, and end-of-match trophy podium.
- **🪣 Watering Bucket (`4/4` Charges) & 🪨 Stone Water Wells**: Watering crops uses 1 charge from your 4-plot bucket — click the scenic **Farm Pond**, **Meadow Creek**, or a placeable **🪣 Stone Water Well (`120 🪙`)** to walk over and refill it! (Rain Showers auto-top-up your bucket too!)
- **⚡ Farmer Stamina, Catching Your Breath & 🍋 Country Lemonade**: Dashing back and forth and doing heavy chores drains stamina — hit `0%` and your farmer wipes their brow with sweat drops to take a quick **6-second breather** (stand near a **🪑 Country Bench** for 2× recovery!). Sip **🍋 Country Lemonade** (`L` key or HUD cup, bought in Market) for `+60 ⚡` & a **15s Refreshed Sprint (+25% speed)**, or craft **🍹 Strawberry Lemonade** at the Cider & Jam Press for **Full ⚡ & 25s Sprint**!
- **🧑‍🌾 Hireable Specialist Farm Hands (Late-Game)**: Hire up to 4 expensive ranch specialists from the Market (**💧 Pip — Watering Hand `2,800 🪙`**, **🍎 Rosie — Orchard Picker `3,000 🪙`**, **🥛 Otis — Livestock Hand `3,500 🪙`**, **🌾 Hank — Field Harvester `5,500 🪙`**) who walk your estate at a cozy pace, take occasional coffee/lemonade breaks, and keep giant farms humming!
- **🌅 Golden Hour, Cozy Dusk & Glowing Lanterns**: Gentle 4-minute ambient lighting cycle (**☀️ Day → 🌅 Golden Hour → 🌆 Cozy Dusk** with dancing golden fireflies & automatic warm radial glow pools around every placed **🏮 Lantern Post** — plus a 1-click HUD preview toggle!).
- **📊 Farm Stats & Achievement Log**: Track lifetime profit, harvests, crows shooed, Golden UFO crops, orders delivered, lemonades sipped, animals petted, and PvP win/loss record across **11 unlockable Homestead Achievements**.
- **Original Soundtrack**: Plays `menu-theme.mp3` on the Main Menu/Creator and `MorningDew.mp3` while farming (with separate Music `🎵` and SFX `🔊` toggles).
- **Camera Controls & Minimap**: Right-drag, Pan tool, WASD / Arrow keys, scroll-wheel zoom, Center-on-Farmer button, and a click-to-jump Minimap.
- **Offline Growth & Auto-Save**: Progress saves automatically to `localStorage`, and planted crops continue growing while you are away.

## Controls

| Input | Action |
| :--- | :--- |
| **Left-Click Tile** | Walk farmer to tile & perform active tool (or Multi-Tool auto-action) |
| **Left-Click Barn / Market** | Open Barn (Sell Harvest) or Seed Market (Buy Seeds) |
| **Right-Drag / Middle-Drag** | Pan camera across the `24 × 24` farmland |
| **WASD / Arrow Keys** | Smooth keyboard camera pan |
| **Scroll Wheel / `+` `-`** | Zoom in and out |
| **Minimap Click** | Jump camera directly to any section of the farm |

## Running on DevBox 3

```bash
npm install
npm run build
npm run dev   # listens on 0.0.0.0:5190
```

## Documentation

Additional design and planning markdown files are stored in [`documents/`](./documents/):
- [`documents/ROADMAP.md`](./documents/ROADMAP.md)
- [`documents/IMPLEMENTATION_PLAN.md`](./documents/IMPLEMENTATION_PLAN.md)
- [`documents/GAME_GUIDE.md`](./documents/GAME_GUIDE.md)
- [`documents/music.md`](./documents/music.md)
