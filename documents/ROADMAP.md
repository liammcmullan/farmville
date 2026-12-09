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

---

## Upcoming Planned Features

### Milestone 1 — Weather Forecast, Rain & Seasons
- **3-Cycle Weather Forecast** in the HUD:
  - ☀️ **Sunny**: Standard growth.
  - 🌧️ **Rain Showers**: Animated falling raindrops + free farm-wide watering for all planted crops.
  - 🔥 **Heatwaves**: `+30%` faster growth, but unprotected ripe crops wither twice as fast.
- **Rotating Seasons** (Spring / Summer / Autumn) with warm visual meadow shifts and `+35%` seasonal crop price bonuses.

### Milestone 2 — Click-and-Drag Row Farming & Tractor Upgrades
- **Drag-to-Farm**: Click and drag across rows of plots to plow, plant, water, or harvest effortlessly in one smooth sweep.
- **🚜 Tractor & Harvester Upgrades**: Unlock `2×2` and `3×3` area-of-effect plowing, planting, and harvesting for large-scale homestead management.

### Milestone 3 — Dynamic Market Bulletin & Crop Mastery Ribbons
- **Dynamic Market Prices**: Periodic Market Bulletins highlighting booming crops/goods (`+50%` festival demand) vs. surpluses (`-20%`), rewarding strategic Barn storage and timing.
- **FarmVille Mastery Ribbons**: Bronze / Silver / Gold ribbons for every crop, orchard tree, animal, and artisan good unlocking permanent speed and sell-price bonuses.

### Milestone 4 — Cross-Device HomeLab Save Sync & Polish
- **DevBox 3 Backend Sync**: Lightweight Node + SQLite API on `devbox3` so your farm automatically syncs across MacBook, iPad, and phone.
- **Homestead Decorations**: Placeable Windmills, Silos, Cobblestone Paths, Flowerbeds, and Benches.
- **Cozy Background Music**: Toggleable procedural acoustic/banjo country farm loop separate from SFX.
