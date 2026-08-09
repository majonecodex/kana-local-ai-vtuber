# Kana Inter-Knot Terminal Engine

An interactive, pure client-side terminal UI and virtual streamer engine featuring Kana. Powered by dynamic intent telemetry, real-time speech synthesis, stream chat simulation, custom audio reactions, and explosive spell VFX—running entirely in the browser without server dependencies or API rate limits.

---

## ✨ Key Features

- **100% Client-Side Engine**: Operates completely in-browser without server dependencies, external APIs, or rate-limit restrictions.
- **Megumin-Style Explosion Engine**: Interactive HTML5 Canvas VFX featuring screen shake, additive fire blending (`lighter`), dynamic particle transitions (Yellow/White → Orange → Red → Smoke), and expanding shockwave rings.
- **YouTube Watch Party & Cinema Mode**: Integrated YouTube player that parses video metadata, detects explosive content or Rickrolls for dynamic spell chants, and runs real-time streamer commentary.
- **Native Web Speech Synthesis**: Out-loud voice generation using browser `ja-JP` speech synthesis engines with dedicated mute/unmute controls.
- **Autonomous Streamer Idle Loop**: Triggers spontaneous thoughts and stream chat activity after 25 seconds of inactivity.
- **Headpat & Mana Overheat System**: Dynamic pat counter with color-shifting visual aura feedback that triggers an explosion spell upon reaching critical mana capacity.
- **Offline Dataset & Smart Fallback**: Instant local lookup via `kana-responses.json`, regular-expression intent matcher, and dynamic keyword fallback generator.

---

## 🛠️ Stack & Technologies

- **Frontend**: Native HTML5, Canvas API, CSS3, JavaScript (ES6+)
- **Speech & Audio**: Web Speech Synthesis API, Web Audio API / HTML5 Audio
- **Data & Storage**: Local JSON Database (`kana-responses.json`), Web Storage API (`localStorage`)

---

*Built with magic by majonecodex*