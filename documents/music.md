# Music — Suno Audio Direction & Generation Prompts

> **Sunny Acres** · *A Liam's HomeLab App*

All music must be **original** and **instrumental only** (always toggle **Instrumental: ON** in Suno — no vocals or lyrics). Prompts describe instruments, tempo, key, and mood rather than naming other games or living artists.

---

## 1. Audio Pillars

1. **Warm, sunny, and pastoral.** Fingerpicked acoustic guitar, gentle banjo rolls, upright bass, mandolin, warm fiddle, and light brushed percussion.
2. **Never fatiguing.** Players spend long sessions tending fields and animals, so farming beds stay relaxed, medium-low dynamic, and loop cleanly.
3. **Cozy country charm.** Melodic, cheerful, and grounded — feels like a bright morning on a thriving homestead.
4. **Clear contrast for moments.** Subtle shifts for the Main Menu, Market/Orders, Artisan Crafting, and upcoming Weather/Seasons.

---

## 2. Suno Settings & File Specs

- **Mode**: Custom Mode → **Instrumental: ON** (leave Lyrics empty).
- **Recommended Suno Style Length**: Copy the **Prefix + Track Prompt** into the *Style of Music* box, and paste the **Exclude Styles** list into Suno's *Exclude Styles* field.
- **Target Drop-in Folder**: `public/assets/audio/` (e.g. `public/assets/audio/MorningDew.mp3` — served at `/assets/audio/MorningDew.mp3`).
- **Loudness**: Normalize music beds to `-18 LUFS` (and stingers to `-14 LUFS`) on `devbox3` via `ffmpeg`:
  ```bash
  ssh liam@192.168.1.234 "ffmpeg -i input.mp3 -af loudnorm=I=-18:TP=-1 -b:a 160k /home/liam/game/farmville/public/audio/farm_morning.mp3"
  ```

---

## 3. Global Prompt Template

**PREFIX** *(paste at the start of every Suno Style prompt)*:
> `instrumental only, no vocals, no lyrics, cozy pastoral acoustic folk soundtrack for a farming simulation game, warm studio recording, crisp acoustic guitar, gentle upright bass, cheerful organic production, original composition`

**EXCLUDE STYLES** *(paste into Suno's Exclude Styles / negative box)*:
> `vocals, singing, lyrics, spoken word, heavy drums, rock guitar, electric distortion, EDM, trap, dubstep, dark minor, aggressive, sad ballad, abrupt ending, applause`

**LOOP SUFFIX** *(append to all looping background tracks)*:
> `seamless loop, steady cozy energy, no dramatic intro, no fade out, ends cleanly where it began`

---

## 4. Menu & Character Creator

| Track | Filename | Target Length | Suno Prompt *(after PREFIX)* |
| :--- | :--- | :---: | :--- |
| **Main Menu Theme** | `menu_theme.mp3` | 2:00–2:30 | `bright welcoming country folk theme, fingerpicked acoustic guitar, cheerful banjo arpeggios, warm fiddle melody, light brushed snare, sunny morning on a farm, uplifting and nostalgic, 108 BPM, G major, seamless loop` |
| **Farmer Creator** | `creator_loop.mp3` | 1:30–2:00 | `playful lighthearted acoustic folk, bouncy pizzicato upright bass, acoustic guitar strums, cheerful mandolin melody, cozy and whimsical, 114 BPM, C major, seamless loop` |

---

## 5. Core In-Game Farming Beds *(Rotate 3–4 Tracks)*

Rotate these smoothly while tending crops, animals, and orchards so the soundtrack always feels fresh.

| Track | Filename | Target Length | Suno Prompt *(after PREFIX + LOOP SUFFIX)* |
| :--- | :--- | :---: | :--- |
| **Morning Dew** *(Starter Bed)* | `farm_morning.mp3` | 3:00–4:00 | `gentle sunrise acoustic folk, fingerpicked nylon and steel guitar, soft wooden flute accents, warm upright bass, calm and hopeful countryside morning, 92 BPM, D major` |
| **Sunny Meadow** | `farm_meadow.mp3` | 3:00–4:00 | `cheerful relaxed bluegrass-lite acoustic, gentle banjo rolls, acoustic rhythm guitar, warm fiddle harmonies, light shaker percussion, sunny open fields, 104 BPM, G major` |
| **Golden Harvest** | `farm_harvest.mp3` | 3:00–4:00 | `warm rustic country waltz, acoustic guitar and mandolin duet, cozy accordion chords, gentle upright bass, satisfied harvest afternoon mood, 96 BPM, F major, 3/4 waltz feel` |
| **Lazy Afternoon** | `farm_afternoon.mp3` | 3:00–4:00 | `peaceful pastoral Americana, soft dobro slide guitar, gentle fingerstyle acoustic guitar, sparse warm piano notes, breezy porch relaxation, 86 BPM, A major` |

---

## 6. Situational & Future Roadmap Tracks

| Situation | Filename | Target Length | Suno Prompt *(after PREFIX + LOOP SUFFIX)* |
| :--- | :--- | :---: | :--- |
| **Market & Town Order Board** | `market_bustle.mp3` | 2:00 | `lively friendly country market tune, jaunty mandolin, rhythmic acoustic guitar, upright bass walking line, light woodblock and tambourine, cheerful bustling village fair, 118 BPM, C major` |
| **Artisan Crafting (Bakery/Creamery)** | `artisan_cozy.mp3` | 2:00 | `warm cozy cottage folk, gentle acoustic guitar, soft glockenspiel and warm upright piano, subtle accordion swell, homey kitchen baking feel, 98 BPM, F major` |
| **Rainy Day** *(Roadmap M1)* | `weather_rain.mp3` | 3:00 | `calm cozy rainy countryside acoustic, soft felt piano and gentle fingerpicked acoustic guitar, warm cello pad, peaceful and soothing without being sad, 78 BPM, D major` |
| **Autumn Harvest** *(Roadmap M1)* | `season_autumn.mp3` | 3:00 | `warm golden autumn folk, rich acoustic guitar, expressive solo fiddle, gentle harmonica accents, crisp nostalgic harvest breeze, 94 BPM, E major` |

---

## 7. Short Stingers & Musical Cues *(Optional)*

For stingers, omit the loop suffix and add: `short musical sting, clean resolved ending, no long reverb tail`.

| Event | Filename | Duration | Suno Prompt *(after PREFIX)* |
| :--- | :--- | :---: | :--- |
| **Town Order Delivered** | `sting_order.mp3` | 3–4 s | `bright celebratory country banjo and fiddle flourish, happy ascending major chord resolution, 120 BPM, G major` |
| **Level Up Fanfare** | `sting_levelup.mp3` | 4–5 s | `warm triumphant acoustic folk fanfare, mandolin arpeggio, cheerful brassy accordion swell and bell chime, D major` |
| **Double Harvest / Rich Soil** | `sting_bonus.mp3` | 2–3 s | `sparkling playful harp and acoustic guitar harmonic chime, joyful discovery, C major` |

---

## 8. Quick Copy-Paste Favorites *(Ready for Suno Right Now)*

If you want to start with just **2 tracks** to wire into the game right away, paste these exact full prompts into Suno (**Instrumental: ON**):

1. **Main Menu (`menu_theme.mp3`)**:
   > `instrumental only, no vocals, no lyrics, cozy pastoral acoustic folk soundtrack for a farming simulation game, warm studio recording, crisp acoustic guitar, gentle upright bass, cheerful organic production, original composition, bright welcoming country folk theme, fingerpicked acoustic guitar, cheerful banjo arpeggios, warm fiddle melody, light brushed snare, sunny morning on a farm, uplifting and nostalgic, 108 BPM, G major, seamless loop, steady cozy energy, no fade out`

2. **Main Farm Gameplay (`farm_meadow.mp3`)**:
   > `instrumental only, no vocals, no lyrics, cozy pastoral acoustic folk soundtrack for a farming simulation game, warm studio recording, crisp acoustic guitar, gentle upright bass, cheerful organic production, original composition, cheerful relaxed bluegrass-lite acoustic, gentle banjo rolls, acoustic rhythm guitar, warm fiddle harmonies, light shaker percussion, sunny open fields, 104 BPM, G major, seamless loop, steady cozy energy, no dramatic intro, no fade out`
