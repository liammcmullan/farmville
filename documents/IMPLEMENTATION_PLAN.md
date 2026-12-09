# Sunny Acres — Implementation Plan

## Goal
Build a cozy, classic **Zynga FarmVille–inspired** isometric 2.5D farming web game hosted on `devbox3` (`http://192.168.1.234:5190/`). Players create and customize their farmer, move across a large scrollable farmland with the mouse, plow plots, plant a starter vegetable (**Carrots**), watch multi-stage plant growth animations, harvest ripe crops, sell harvests for coins, and buy seeds for additional vegetables and fruits.

## Architecture & Tech Stack
- **Frontend**: React 19 + TypeScript + Vite.
- **Game Engine & Rendering**: Custom DPR-aware **HTML5 Canvas 2D** isometric engine (`requestAnimationFrame` loop) for crisp 60 FPS isometric tiles, animated farmer character, crop growth sprites, floating harvest/coin particles, and smooth camera pan/zoom.
- **Audio**: Procedural **Web Audio API** sound effects with a HUD mute toggle.
- **Persistence**: `localStorage` auto-save with offline growth catch-up.
- **Hosting**: Port `5190` bound to `0.0.0.0:5190` via PM2 on `devbox3`.

## Core Modules
- `src/types/game.ts`: Core TypeScript interfaces for crops, farmer config, tiles, tools, queued actions, and save state.
- `src/data/crops.ts`: Starter Carrot + 6 unlockable vegetables & fruits (Tomato, Sweet Corn, Strawberry, Blueberry, Pumpkin, Watermelon) with growth stages and XP progression.
- `src/engine/iso.ts`: 2:1 isometric projection (`gridToWorld`, `worldToScreen`, `screenToGrid`, diamond path helper).
- `src/engine/sprites.ts`: Procedural isometric artwork for terrain, Red Barn, Market Stand, fences, decor, customizable farmer, and 4 growth stages per crop.
- `src/engine/renderer.ts`: Painter's-algorithm depth-sorted world renderer with particles and floating text.
- `src/components/`: `MainMenu`, `FarmerCreator`, `FarmCanvas`, `GameHud`, `MarketModal`, `Minimap`, and `AboutModal`.
