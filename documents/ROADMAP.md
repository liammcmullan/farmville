# Sunny Acres — Product Roadmap

> **A Liam's HomeLab App** · Hosted on `devbox3` (`http://192.168.1.234:5190/`)

---

## Shipped Milestones

### v1.0.0 — Core FarmVille Homestead
- Dedicated Main Menu, About modal (`Version`, `Build Date`, `A Liam's HomeLab App`), and auto-save persistence with offline catch-up.
- Customizable Farmer Creator (name, farm name, skin tone, hair style/color, hats, shirt, overalls) with live animated Canvas preview.
- Sprawling `24 × 24` isometric diamond-tile farmland with camera pan/zoom, Center-on-Farmer, and interactive Minimap.
- Mouse-driven movement & FarmVille-style multi-plot action queueing.
- Starter vegetable (**Carrots**) + 6 unlockable vegetables & fruits (**Tomatoes, Sweet Corn, Strawberries, Blueberries, Pumpkins, Watermelons**) with 4-stage growth artwork, watering boost, harvesting, and Barn/Seed Market economy.
- Crop **withering** mechanic with wilting warnings, withered artwork, and free plot clearing.

### v1.1.0 — Farm Animals & Permanent Orchard Fruit Trees
- Roaming livestock: **Farm Chicken** (Eggs), **Fluffy Sheep** (Wool), **Dairy Cow** (Milk), and **Truffle Pig** (Black Truffles).
- Permanent regrowing **Apple, Orange, and Cherry Trees** (blossom → fruit → endless regrowth, never wither).

### v1.2.0 — Chicken Coops, Livestock Pastures, Fences, Gates & Herding
- `2×2` **Chicken Coop** (`+35%` egg speed + one-click egg collection).
- `4×4` **Livestock Pasture** (`+25%` livestock speed + enclosed paddock with water trough & hay feeder).
- Auto-connecting isometric **Wooden Fences** and interactive swing **Wooden Gates** (click to open/close; swap directly onto existing fences).
- **🐾 Herd** tool to relocate animals into Coops, Pastures, or custom fenced pens.

### v1.3.0 — Strategic Farming Update
- **📋 Timed Town Order Board**: 3 rotating timed delivery contracts paying **+55% bonus coins** and bonus XP.
- **💦 Brass Sprinklers** (`3×3` auto-watering with animated water mist & placement coverage aura).
- **🎃 Farm Scarecrows** (`5×5` anti-wither protection & crow repellent with placement coverage aura).
- **🐦‍⬛ Pesky Crows**: Swoop onto unprotected crops; click to shoo away for `+3 XP` or guard with Scarecrows.
- **✨ Soil Fertility & Crop Rotation**: Rotating crops creates **Rich Soil** (`+30%` growth speed + 25% Double Harvest chance); repeating the same crop creates **Tired Soil** (`-20%`).

### v1.4.0 — Artisan Crafting Buildings
- Placeable `2×2` **🧀 Dairy Creamery** (Artisan Cheese, Truffle Brie), **🥧 Country Bakery** (Sweet Cornbread, Strawberry Pie, Pumpkin Pie), and **🍯 Cider & Jam Press** (Apple Cider, Blueberry Jam, Cherry Preserves).
- Animated chimney smoke, live crafting progress bars, floating ready-product bubbles, Barn selling, and Artisan Town Orders.
- Background music player (`MorningDew.mp3`) with separate HUD music toggle (`🎵`).

### v1.5.0 — Drag-to-Farm, Tractor Upgrades, Dynamic Market & Mastery Ribbons
- **Click-and-Drag Row Farming**: Hold and sweep across plots to plow, plant, water, or harvest whole rows in one motion.
- **🚜 Tractor Upgrades**: Unlockable `2×2` **Farm Tractor** (`800 🪙`) and `3×3` **Super Harvester** (`2,200 🪙`) with a live multi-tile gold cursor, toolbar `1×1 / 2×2 / 3×3` brush toggle, and faster farmer walking speed.
- **📰 Dynamic Market Bulletin**: Rotates every 4 minutes with **2 Booming `+50%` Festival items** and **1 Surplus `-20%` item**, displayed live in the HUD ticker and Barn.
- **🏅 Mastery Ribbons**: Classic FarmVille Bronze (`10`), Silver (`30`), and Gold (`75`) ribbons for every crop, livestock product, orchard fruit, and artisan good granting permanent sell-price (`+10%` / `+20%` / `+35%`) and growth/craft speed (`+10%` / `+20%`) perks.

### v1.6.0 — Save Game Slots, Autosave & Very Large Farm Sizes
- **4 Save Game Slots**: Create, load, overwrite, copy ("Save As"), and delete up to 4 separate farms from both the Main Menu and in-game HUD (with automatic migration of earlier single-slot saves into Slot 1).
- **Autosave & Quick Save**: Toggleable automatic saving every 15 seconds (and on major farm actions) plus a one-click `💾` Quick Save button with live status toast.
- **Very Large Farm Sizes**: Choose **Classic (`24×24`)**, **Grand Ranch (`36×36`)**, or **Mega Estate (`48×48` — 2,304 tiles!)** when creating a new farm, backed by viewport-culled Canvas 2D rendering and dynamic minimap scaling.
- **Categorized Build Drawer**: Compact 3-tab Build drawer (**Pens & Fences**, **Farm Gear**, **Artisan**) that never overlaps the Minimap.

### v2.0.0 — Harvest Rush Multiplayer PvP & Menu Soundtrack
- **⚔️ Harvest Rush PvP (`10 / 20 / 30 min` Timed Farm-Off)**: Host or join LAN matches via 4-letter room codes (or play solo against **AI Rival Barnaby 🤖**) powered by a WebSocket match server (`farmville-server` on port `3009`, proxied at `/ws`).
- **PvP Competitive Mind-Games**:
  - **Live Ranked Leaderboard & Countdown** in the HUD.
  - **Shared Dynamic Market**: Flooding the market with an item shifts prices (`-20%` Surplus) for everyone!
  - **⚡ Contested Gold Rush Orders**: First farmer to deliver claims the big coin & XP payout.
  - **🐦‍⬛ Playful Crow Pranks** *(toggleable)*: Spend `150 🪙` to send a flock of pesky crows onto a rival's farm (Scarecrows defend!).
  - **🏆 End-of-Match Podium**: Crowns the winner with Total Profit, Harvests, and Gold Rush stats.
- **Dual-Scene Soundtrack**: Plays `menu-theme.mp3` on the Main Menu & Farmer Creator, switching smoothly to `MorningDew.mp3` in-game.

### v2.1.0 — Massive Farm Maps (Up to 128×128) & In-Game Land Expansions
- **6 Farm Sizes**: Classic (`24×24`), Grand Ranch (`36×36`), Mega Estate (`48×48`), Frontier (`64×64`), Kingdom (`96×96`), and Vast Continent (`128×128` — 16,384 tiles!).
- **🗺️ Buy Land Expansions**: Grow any existing saved farm step-by-step (`24 → 36 → 48 → 64 → 96 → 128`) from the Build Market while keeping all crops, animals, coops, fences, and artisan buildings intact.
- **Screen-Corner Grid Culling & Navigation**: Projects viewport corners into grid bounds for locked 60 FPS on `128×128` maps, plus winding meadow creeks with cobblestone bridges (`48×48+`), `0.25×` wide zoom-out, `Shift + WASD` fast pan, and click-and-drag Minimap panning.

### v2.2.0 — Cross-Device HomeLab Save Sync
- **☁️ Automatic DevBox 3 Save Sync**: Added atomic file-backed REST endpoints (`GET/PUT/DELETE /api/saves/:slotId`) to `farmville-server` (proxied at `/api` via Vite) so all 4 Save Slots automatically sync across Safari, Mac, iPad, and phone (with bi-directional timestamp resolution and local offline fallback).
- **Save Slots Sync Bar**: Displays live HomeLab Sync status plus a manual **🔄 Sync Now** button in the Save Slots modal.

### v2.3.0 — Homestead Decorations & Country Village Building
- **🌸 Village & Decor Tab** (in Build Drawer & Market):
  - **🪨 Cobblestone Path** (`10 🪙`, Buy 5 available): Walkable village walkways.
  - **🌺 Blooming Flowerbed** (`40 🪙`): Raised timber planter with swaying blossoms.
  - **🪑 Country Bench** (`65 🪙`): Slatted wooden village seating.
  - **🏮 Lantern Post** (`85 🪙`): Wrought-iron lamp post with pulsing golden lantern glow.
  - **🗼 Grain Silo** (`2×2`, `320 🪙`): Boosts all harvested crop sell prices by **+5%** per Silo (up to `+20%`).
  - **🌬️ Spinning Windmill** (`2×2`, `450 🪙`): Animated 4-blade rotating sails; boosts nearby Creameries, Bakeries & Presses by **+40% crafting speed**!

### v2.4.0 — Weather Forecast, Rain, Seasons, Coop Roosting & Wool Loom
- **3-Cycle Weather Forecast & Almanac**:
  - **☀️ Sunny**: Balanced growth and withering.
  - **🌧️ Rain Showers**: Animated falling raindrops + free farm-wide auto-watering for all planted crops!
  - **🔥 Heatwaves**: Warm golden sun haze, `+30%` faster crop growth, and `2×` faster withering on unprotected ripe crops (Scarecrows defend!).
- **Rotating Seasons (`🌸 Spring → ☀️ Summer → 🍂 Autumn`)**: Dynamic seasonal meadow palettes, drifting Spring cherry petals & Autumn golden leaves, and **`+35%` seasonal sell bonuses** across matching crops & goods.
- **Cozy Coop Roosting & 🧶 Wool Loom**: Chickens periodically waddle into Chicken Coops to nest and pop back out; new `2×2` **Wool Loom** crafts **🧣 Cozy Wool Scarf** & **🧶 Heritage Blanket** from Wool.

### v2.5.0 — Farm Chaos, Loyal Farm Dog & Golden Frenzy
- **🐕 Loyal Farm Dog (`350 🪙`)**: Roams your farm and automatically sprints over to bark away **Pesky Crows** and **PvP Gophers** (`+5 XP` per save!).
- **❤️ Pettable Animals & Cheeky Speech Bubbles**: Click any resting animal or Farm Dog to pet it (`❤️` burst, bounce, chime); animals periodically pop up comic speech bubbles (*"Bawk!"*, *"Woof! Good boy!"*, *"Truffle radar: ON!"*).
- **🛸 Rare Glowing Mini UFO & Giant Golden Prize Crops**: Periodically zips overhead with an emerald tractor beam, transforming a planted crop into a sparkling **🌟 Golden Crop** worth **5× harvest yield**.
- **📯 Tractor Horn (`H` Key)**: Once you own Tractor Lv.2+, press `H` to honk (`HONK HONK!`) and startle nearby chickens into hopping (`Bawk!! 🐔`).
- **🎭 4-Prank PvP Arsenal**: Choose between **🐦‍⬛ Pesky Crows** (`150 🪙`), **🐹 Whack-a-Mole Gopher** (`200 🪙`, click to bonk or let your Farm Dog chase it off), **⛈️ Grumpy Muddy Storm Cloud** (`180 🪙`, hovers over rival farmer for 20s and slows walking by 40%), and **🚪 Great Gate Caper** (`250 🪙`, flings open all of a rival's Wooden Gates).
- **⚡ PvP Final 2-Minute Golden Frenzy**: In the final 2 minutes of a Harvest Rush match, all crops grow **2× faster** and Gold Rush Orders pay **2× coins**!

### v2.6.0 — Farmer Stamina, Exhausted Rest & Country Lemonade
- **⚡ Farmer Stamina Bar (`0–100%`)**: Live color-coded energy meter in the top HUD. Dashing across the farm and performing chores gently uses stamina (reduced with Tractor upgrades and Refreshed Sprint); standing still recovers stamina (**2× faster** next to a **🪑 Country Bench**!).
- **😮‍💨 Catching Your Breath (6s Rest)**: Pushing stamina to `0%` triggers animated sweat drops and a comic rest bubble (`😮‍💨 Resting…`) while your farmer catches their breath and refills to `50%`.
- **🍋 Country Lemonade & 🍹 Strawberry Lemonade (`L` Key or HUD Cup)**: Buy **🍋 Country Lemonade** in the Market (`25 🪙` or 5-pack `110 🪙`) for `+60 ⚡`, instant rest cancellation, and a **15s Refreshed Sprint (`+25%` walk speed + golden sparkle aura)** — or craft **🍹 Strawberry Lemonade** at the **Cider & Jam Press** for **Full `100%` ⚡ & 25s Sprint**!

### v2.7.0 — Golden Hour Lighting, Glowing Lanterns & Farm Stats Log
- **🌅 Day / Golden Hour / Cozy Dusk Lighting**: Gentle 4-minute ambient lighting cycle with warm sunset tints, dancing twilight fireflies, automatic warm radial light pools around every placed **🏮 Lantern Post**, and a 1-click HUD lighting pill (`☀️ Day / 🌅 Golden Hr / 🌆 Dusk`).
- **📊 Farm Stats & Achievement Log (`📊 Stats`)**: Lifetime tracker for Profit, Harvests, Crows Shooed, Golden UFO Crops, Orders Delivered, Artisan Crafted, Animals Petted, Lemonades Sipped, and PvP Win/Loss Record — plus **11 unlockable Homestead Achievements** with progress bars.
- **Main Menu Crows, Boy/Girl Farmer Choice & Town Tailor**: Animated Pesky Crows flying & perching on the Main Menu card (click to shoo in a puff of feathers!), **👨‍🌾 Boy Farmer / 👩‍🌾 Girl Farmer** selector with distinct country outfits in the Farmer Creator, and a `1,500 🪙` Town Tailor fee for post-creation farmer makeovers.

### v2.8.0 — Hireable Specialist Farm Hands (Late-Game)
- **4 Expensive Specialist Ranch Helpers** (hireable in **Market → Animals & Trees**):
  - **💧 Pip — Watering Hand (`2,800 🪙`)**: Walks to un-sprinklered planted crops and waters them (`1.65×` boost).
  - **🍎 Rosie — Orchard Picker (`3,000 🪙`)**: Patrols Apple, Orange, and Cherry trees and harvests ripe fruit into your Barn.
  - **🥛 Otis — Livestock Hand (`3,500 🪙`)**: Collects ready Eggs, Wool, Milk, and Black Truffles from your Coops, Pastures & roaming animals.
  - **🌾 Hank — Field Harvester (`5,500 🪙`)**: Harvests ripe crops — smartly prioritizing wilting crops first so nothing spoils!
- **Balanced & Lively**: Distinct hats/outfits & role nameplates, cozy `2.15` tiles/sec walking pace, and an 8-second coffee/lemonade breather every 8 chores.

### v2.9.0 — 6-Stage Crop Growth, 5 New Vegetables & PvP Countdown Urgency
- **6 Distinct Visual Crop Growth Stages**: Planted Seeds → Tiny Sprouts → Young Leafy Plant → **Growing Tall & Budding** (e.g., Sweet Corn shooting up tall with golden tassels, blossoms on Tomatoes/Peppers/Eggplants/Potatoes) → **Nearly Ripe (Developing Produce)** → **Ready to Harvest!**.
- **5 New Vegetables (12 Total Crops)**: **🥬 Crisp Lettuce (`15 🪙`)**, **🥔 Golden Potato (`35 🪙`)**, **🫑 Bell Pepper (`75 🪙`)**, **🥦 Broccoli (`110 🪙`)**, and **🍆 Royal Eggplant (`155 🪙`)** — each with custom multi-stage Canvas artwork, seasonal bonuses, and PvP Market/Gold Rush support.
- **⚔️ PvP 5-Min Warning & 2-Min Live Countdown Clock**: Pulsing 5-minute warning banner with chime, prominent live `2:00` countdown clock alongside Golden Frenzy, crimson final-30s alert, and crisp 10-second countdown ticks.

### v2.10.0 — Cartoon Guided Farm Tutorial Mode
- **🎓 Uncle Barnaby's Interactive Farm Tour**: 7-step cartoon speech bubble guide with chunky bouncing yellow SVG arrows and dashed highlight rings tracking live isometric tiles (Farmer, Starter Plowed Garden) and HUD controls (Toolbar, Stamina/Lemonade, Barn/Seeds, Orders/Seasons).
- **Hands-On Prompts & Graduation Gift**: Reacts live when new players plant and water their first Carrots, awards a **`+25 🪙` Graduation Gift** on completion, auto-starts on brand-new farms, and can be launched anytime from the Main Menu (`🎓 Guided Farm Tutorial`) or HUD (`🎓 Tour`).

### v2.11.0 — Watering Bucket (4/4), Pond Refilling & Stone Water Well
- **🪣 4-Plot Watering Bucket**: Watering a crop uses 1 charge (`Water (4/4)` shown live on the toolbar; turns red at `0/4`).
- **🌊 Refill at Pond, Creek or Well**: Click any Pond/Creek water tile or a placed **🪣 Stone Water Well (`120 🪙`, `1×1` in Build → Gear)** to walk your farmer to the water's edge and refill to `4/4` (Rain Showers also automatically top up your bucket!).
- **🚶 Walk to Red Barn / Seed Stall & Sweet Corn Redesign**: Farmer physically walks to the Red Barn or Seed Stall to buy/sell, Market Bulletin pill opens its own popup directly, Tutorial pauses Crows & UFOs, and Sweet Corn features big husked golden cobs with kernel rows.

### v2.12.0 — Town Order Streaks & Missed-Order Consequences
- **🔥 Delivery Streak Bonus**: Consecutive on-time Town Orders grant **`+10%` extra coins per streak (up to `+50%`!)**, shown live in the Order Board header and reward buttons.
- **😠 Missed & Skipped Order Penalties**: Letting a timed Town Order expire resets your streak to `0` and charges a **`-25 🪙` Town Late Fee**; skipping an order resets your streak and charges a **`-10 🪙` cancellation fee** *(gently paused during Tutorial mode)*.

---

## Upcoming Planned Features

### Milestone 5 — Expanded Soundtrack & PvP Polish
- **Expanded Soundtrack**: Wire additional Suno tracks from `documents/music.md` into the rotating playlist (including seasonal/rainy tracks!).
- **PvP Polish**: 1-click Rematch on the Podium and selectable PvP map sizes.
