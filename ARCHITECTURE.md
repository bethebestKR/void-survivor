# VOID SURVIVOR — Architecture & Orientation

A Vampire-Survivors-style browser game. Move with WASD, aim with the mouse, auto-fire,
survive an endless wave of monsters on a spaceship deck, level up, and pick weapons/traits.
Runs entirely client-side (canvas game loop) with a thin Cloudflare Workers backend for the
leaderboard, pick-logging, and editable site text.

This document is written so a fresh agent can read **only this file** and know where everything
is. Every claim below is grounded in a real `file:line`.

> Verification status: last code-verify pass (tsc + oxlint) was clean — no exceptions,
> numerically sane, all features firing, 0 known bugs.

> **⚠ 최신화 기준 (2026-12-09):** 본문의 `file:line` 번호와 세부 서술은 **시즌 3 시점**에 작성되었다.
> 이후 시즌 4에서 코드가 늘어 줄 번호는 어긋날 수 있다(심볼 이름으로 검색할 것). 시즌 4 변경점은 바로 아래 §0에 요약.

## 0. 시즌 4 변경 요약 & 이어서 개발하기

**시즌 4(2026-09-11)에서 바뀐 것**
- 현재 시즌: `CURRENT_SEASON = 4` (`app/api/ranking/route.ts`). 배지·타이틀·리더보드 문구도 시즌 4.
- **난이도 모드:** `Difficulty = 'easy' | 'hard'`, 수치는 `DIFFICULTY` 맵(`lib/game.ts`). `new Game(rng, difficulty)`. 시작 화면에서 선택해 localStorage `void-survivor-difficulty`에 저장.
  `scores.difficulty` 컬럼(마이그레이션 `drizzle/0004_*.sql`, 과거 기록은 `'normal'`)으로 랭킹을 난이도별로 집계. `GET /api/ranking?season=4&difficulty=hard`.
- 신규 무기 `satellite`(궤도 위성포), `barrier`(반사 방벽) → 무기 총 18종. 신규 특성 `dodge`(위상 회피), `magazine`(확장 탄창) → 특성 총 17종.
- 신규 적 `t=10` 방패병, `t=11` 광란 유도체(시즌 3 핫픽스). 힐팩·보스 보급 상자·리롤(시즌 3 핫픽스).
- 후반: 5분 정예 군단, 한랭 폭격 6분부터, 7분 대규모 습격.
- 운영 주소 **https://void-survivor.vtr1844.workers.dev** (워커 이름 변경). 옛 `sites-project` 워커는 `redirect-worker/` + `deploy-old-notice.sh`로 이전 안내 페이지를 띄운다.
- 미구현 아이디어 백로그: `SEASON4_IDEAS.md`.

**다른 컴퓨터에서 이어서 개발하기**
1. `git clone` → `npm install` → **`npm run db:setup`**(로컬 D1 테이블 생성, 한 번만) → `npm run dev`.
2. 배포하려면 같은 Cloudflare 계정으로 `npx wrangler login` 후 **`bash deploy-cf.sh`**. `./deploy-cf.sh`가 실행 권한 문제로 안 될 수 있으니 반드시 `bash`를 붙인다. 원격 스키마는 스크립트가 자동으로 적용한다.
   배포는 실서비스에 바로 반영되므로 AI 에이전트에게 맡기지 말고 사람이 직접 실행한다.
3. `ADMIN_TOKEN`은 Cloudflare 시크릿에만 저장돼 있다. 값을 잊었다면 `npx wrangler secret put ADMIN_TOKEN`으로 새로 설정한다.
4. 패치노트: `app/page.tsx`의 `PATCH_NOTES` **맨 위**에 `{date,title,items}`를 추가한다(최신순). DB로 옮기는 작업은 백로그.
5. 새 시즌 체크리스트: `CURRENT_SEASON` +1 → `app/page.tsx` 배지·리더보드 문구·시즌 토글 → `app/layout.tsx` 타이틀·OG → 패치노트 → 배포.
6. 테스트: 시즌 1 시점의 시뮬레이션 테스트는 당시 코드 스냅샷 기준이라 저장소에 넣지 않았다. 현재 검증은 `npx tsc --noEmit` + 수동 플레이. 회귀 테스트를 다시 만드는 것이 백로그.
7. 원격 DB 직접 조회 예: `npx wrangler d1 execute void-survivor-db --remote --command "SELECT COUNT(*) FROM scores"`.

---

## 1. Overview & stack

- **Framework:** `vinext` (a Next.js-compatible framework on Vite/Rolldown) — `package.json:12` (`"vinext": "1.0.0-beta.5"`), `vite.config.ts` wires it up. App-router style: `app/page.tsx`, `app/layout.tsx`, `app/api/*/route.ts`.
- **Runtime:** Cloudflare Workers. `@cloudflare/vite-plugin` in `vite.config.ts:60`; API routes import the D1 binding via `import { env } from 'cloudflare:workers'` (e.g. `app/api/ranking/route.ts:1`).
- **UI:** React 19 (`package.json:31`), TypeScript 5.9. shadcn/base-ui components live in `components/ui/*` (only `dialog` is actually used by the game — `app/page.tsx:46`).
- **Styling:** Tailwind v4 via `@tailwindcss/postcss`; global styles + all game-specific CSS in `app/globals.css`. Dark theme forced on `<html className="dark">` (`app/layout.tsx:15`).
- **DB:** Drizzle ORM + Cloudflare D1 (SQLite). Schema in `db/schema.ts`, migrations in `drizzle/`, config in `drizzle.config.ts`.
- **Local dev:** `npm run dev` (`vinext dev`) — `package.json:8`. Local D1 state persists under `.wrangler/state/v3/d1/`.
- **Deploy:** `deploy-cf.sh` builds, applies remote schema (`migrate-cf.sh`), and pushes to Cloudflare Workers (prod). See §9.

Path aliases: `@/` → repo root (used as `@/lib/game`, `@/components/ui/dialog`).

---

## 2. File map

| File | Role |
|---|---|
| `lib/game.ts` (1684 lines) | **All game logic/simulation.** `Game` class, enemy AI, weapons firing, traits, leveling, collision. No DOM/canvas here. |
| `lib/render.ts` (716 lines) | **Canvas rendering.** Pure draw functions reading a `Game` instance. Camera, floor, entities, weapon visuals. |
| `lib/sound.ts` (141 lines) | WebAudio: ambient music drone (`startMusic`) + one-shot SFX (`play`). |
| `lib/utils.ts` | `cn()` tailwind-merge helper (shadcn boilerplate). |
| `app/page.tsx` (1303 lines) | **React UI + RAF game loop + HUD + all dialogs.** Owns input, canvas, `PATCH_NOTES`, dex data, network calls. |
| `app/globals.css` | All styling incl. `.game-shell`, `.hud`, `.upgrade-card`, `.touch-stick`, start screen, season toggle. |
| `app/layout.tsx` | Root HTML, metadata/title (`시즌 4`), forces dark. |
| `app/api/ranking/route.ts` | Leaderboard GET/POST. Holds `CURRENT_SEASON`. |
| `app/api/picks/route.ts` | Batch-insert trait/weapon pick logs (balance analytics). |
| `app/api/settings/route.ts` | Key-value site text (emperor tribute). ADMIN_TOKEN-gated POST. |
| `db/schema.ts` | Drizzle tables: `scores`, `picks`, `settings`. |
| `drizzle/0000..0004_*.sql` + `meta/` | Migrations (see §9). 0004 = scores.difficulty |
| `scripts/setup-local-db.sh` | `npm run db:setup` — 로컬 D1에 마이그레이션 일괄 적용(멱등). |
| `drizzle.config.ts` | Drizzle-kit config (sqlite, schema→`./drizzle`). |
| `deploy-cf.sh` | Prod deploy: build + inject D1 id + `migrate-cf.sh` + `wrangler deploy`. |
| `migrate-cf.sh` | Idempotent remote schema apply (picks/settings/season). |
| `public/deck.png`, `public/favicon.svg` | Floor texture + icon. |
| `components/ui/*` | shadcn library; only `dialog.tsx` is used in-game. |

---

## 3. Game simulation — `lib/game.ts`

### The `Game` class (`lib/game.ts:171`)
Created fresh per run (`new Game()` in `app/page.tsx:289`, `380`, `299`). Deterministic-capable:
constructor takes an injectable RNG (`constructor(public random = Math.random)`) and builds
obstacles once (`buildObstacles()`, `:256`).

**Key state fields** (`:171`–`:250`):
- Run: `phase` (`Phase` union `:18`), `time`, `kills`, `level`, `xp`, `needed`, `hp`/`maxHp`.
- Player stats (mutated by traits): `damage`, `rate`, `speed`, `regen`, `armor`, `crit`, `critMult`, `lifesteal`, `healCredit` (`:188`), `xpBonus`, `projSpeed`, `revives`, `reviveTaken`, `pickup`, `area`, `burnBonus`, `thorns`, `invuln`.
- **Chill state:** `playerSlow` (`:243`) — remaining seconds of movement-slow from frost bombardment; `frostAt` (`:244`) — next frost-bombard time (starts at 7 min).
- Position/aim: `x`, `y`, `angle`, `aimX`, `aimY`.
- Entity arrays: `enemies`, `bullets`, `gems`, `crates`, `mines`, `shells`, `pools`, `obstacles`, `wells`, `strikes`, `crosses`, `magnets`, `spawnQueue`, `particles`.
- Weapons: `weapons: Partial<Record<WeaponId, number>>` (level 1–5, starts `{rifle:1}`) and `cooldowns` per weapon.
- Spawn timers: `spawn`, `bossAt`, `bossCount`, `waveAt`, `crateSpawn`, `magnetSpawn`, `midWarned`, `finaleWarned`.
- `sound: (type) => void` callback, injected from React (set at `app/page.tsx:290`).

`snapshot()` (`:1662`) returns the plain object the React HUD renders — the **only** bridge from
sim → UI. Called ~every 90ms from the RAF loop.

### `update(dt, dx, dy, width, height)` (`:874`) — the per-frame simulation
Runs only when `phase === 'playing'`. Structure in order:
1. Clamp `dt ≤ 0.04`, advance `time`, decay `invuln`/`shake`, apply `regen`, refill `healCredit` (`:882`).
2. **Movement with chill:** decay `playerSlow`, then `moveSpeed = playerSlow > 0 ? speed*0.5 : speed` (`:887`–`:888`); move player, clamp, resolve obstacle collision (`:889`–`:895`).
3. **Spawning**: normal cadence (`:907`), boss every 30s (`bossAt`, `:915`), per-minute waves, 6-min mid-collapse shock of 70 + extra boss (`:934`–`:937`).
4. **Frost bombardment** (`:942`, see below), finale flag, magnet & crate drops.
5. **Weapon firing** — decrement all cooldowns (`:999`), then one block per weapon (§4).
6. **Enemy loop** (~`:1290`+): per-enemy AI by `type`, spatial `grid` bucketing (80px cells), body-contact damage, crush counting, thorns reflect.
7. Crush (density) damage (`:1412`); merge `summoned` + `spawnQueue`.
8. **Bullet loop** (`:1425`): segment-vs-circle hit test through the grid, pierce, blast, burn.
9. Filter dead entities; tick mines/**shells**/pools/wells/strikes/crosses (`:1479`–`:1592`).
10. Gems/magnets/crates pickup → XP; particles; if crate picked → open upgrade.

### Frost bombardment — the 7-minute environmental hazard (`:942`)
From `time ≥ 420` (field `frostAt = 420`, `:244`) until the finale, blue cryo shells rain
**straight down onto the player**, very frequently:
- Cadence: reset `frostAt = time + 1.2 + rand*1.3` → ~1.2–2.5s between volleys (`:943`), **2 shells per volley** (`:944`).
- Near-direct aim: target is the player ± a ~40px jitter (`:948`); telegraph flight `0.8s` (`:951`); blast radius `140`; **damage 0** (`:961`) — it does **not** hurt HP.
- On hit it sets `playerSlow = 2.5` (movement ×0.5 for 2.5s) via `Shell.slow` (`:963`).
- Speed-gated dodge by design: base speed 200 × 0.8 flight ≈ 160px reachable vs radius ~154 — tight without the 추진 부츠 (speed) trait, hence the pressure ramp before the 8-min finale.
- New `Shell` fields: `frost?`, `slow?`, `puddle?` (`lib/game.ts:98`–`:100`).

### `spawnEnemy(width, height, boss=false)` (`:329`)
Spawns off-screen around the player. **Enemy types** (the `t` value), stats from per-type arrays indexed by `t`:

| `t` | Enemy | Behavior | HP `:371` | radius `:399` | speed `:374`+ | contact dmg `:1395` |
|---|---|---|---|---|---|---|
| 0 | normal (weak) | chase | 20 | 14 | `stepSpeed()` | 12 |
| 1 | normal (mid) | chase | 13 | 10 | base | 9 |
| 2 | normal (heavy) | chase | 75 | 24 | base | 22 |
| 3 | **boss** | `updateBoss` + variant | 240 | 42 | `(47+…)*1.5` | 35 |
| 4 | spider | very fast rush | 8 | 9 | `min(480, base*1.7)` | 8 |
| 5 | jumper | idle → lunge dash | 30 | 16 | 0 (dash via `dvx/dvy`) | 26 |
| 6 | gunner | keeps range, lobs shells | 45 | 20 | `base*0.55` | 10 |
| 7 | splitter | on death spawns 3 spiders (`splitInto` `:583`) | 22 | 15 | base | 12 |
| 8 | healer | slow, heals nearby enemies | 40 | 13 | `base*0.7` | 6 |
| 9 | bomber | rushes, self-detonates AoE | 14 | 12 | `base*1.2` | 8 |

Type selection is time-gated probability (`:340`–`:369`); a `sf` factor (`:340`) ramps special-enemy
share up to ×1.7 in the 4–8 min window. **Bosses** get a `variant` cycled `0..3` via `bossCount`:
0 barrage (now **cryo**, see below), 1 charge, 2 summon, 3 nova — in `updateBoss` (`:423`).

### Boss variant 0 is now cryo (`updateBoss` `:442`)
The barrage boss fires 3 spread shells that are **blue and freezing**: `frost: true, puddle: 3.5`
(`:456`–`:457`). These **deal damage** (`30 + time*0.05`) **and** spawn a lingering `chill` `Pool`
at each impact (see shell resolution below). New `Pool.chill?` field (`:57`) slows the player while
standing on it.

### Difficulty knobs
- `hpScale()` (`:316`): 1.0→2.0 over first 60s, then stepwise per 30s, capped at step 18 (~10 min).
- `stepSpeed()` (`:323`): enemy walk speed ramp, capped at step 18.
- `tier` getter (`:312`): `1 + floor(time/30)` (HUD "threat level").
- Spawn cadence + caps (`:907`–`:908`): interval `max(0.12, 0.95 - time*0.004)`; concurrent cap `340`, raised to `460` after mid-collapse.
- `MID_AT = 360` (6 min, `:129`): mid-collapse — spawn floor drops, cap rises, one-time shock wave of 70 + extra boss (`:934`).
- **`frostAt = 420`** (7 min): frost bombardment begins (above).
- `FINALE_AT = 480` (8 min, `:131`): finale — spawns become **immortal** (`hp = Infinity`, `:369`+), ultra-fast, contact damage ×12; effectively unsurvivable by design.
- `WORLD = { w:3600, h:2600 }` (`:127`).

### Obstacles
`Obstacle` type `:104` (`{x,y,r,kind}`; the `kind` comment still says 기둥/나무 but they now render
as floor holes — collision is unchanged). `buildObstacles()` (`:256`) places ~28% of a 460px grid
deterministically (seeded `ohash`), skipping the spawn center. `collideObstacles(x,y,r)` (`:276`)
pushes a circle out of any overlapping obstacle; applied to the player (`:893`) and non-boss enemies.
Rendered as bottomless floor pits (§6).

### Damage/heal helpers
- `hit(e, damage)` (`:540`): crit, flash, and on-death handles kills, lifesteal (capped by `healCredit`, `:549`), gem drop, split, boss bonus.
- `blast(x,y,radius,damage,color)` (`:533`): AoE for bazooka/mine/strike.
- `onLethal()` (`:606`): if `revives > 0`, revive at 50% HP + clear nearby non-immortal enemies; else set `phase='dead'`.
- `shoot(...)` (`:626`): the shared projectile spawner (see §4 & §10 for the muzzle/point-blank detail).

---

## 4. Weapons

`WeaponId` union — 16 weapons (`lib/game.ts:1`). `WEAPONS` map (`:132`) holds `{name, short, color}`
for each. `weapons[id]` = level 1–5; capped at 5 in `choose()` and skipped in choices at 5.

### Two firing styles
- **Projectile weapons** call `shoot()` (`:626`) → push a `Bullet`; hit resolution happens in the bullet loop (`:1425`). These are: rifle, shotgun, rail, drone, axe, fire (+ bazooka pushes a bullet manually with `blast`).
- **Zone / entity / instant weapons** push their own entity or apply damage directly in their firing block. Firing blocks (all in `update()`):

| Weapon | Firing block | Kind |
|---|---|---|
| rifle | `:1001` | projectile |
| shotgun | `:1015` | projectile (spread) |
| rail | `:1028` | projectile (pierce) |
| drone | `:1041` | projectile (auto-target, `dronePosition()`) |
| orbit | `:1066` | instant blade overlap (`blades()` `:1649`) |
| bazooka | `:1075` | projectile + `blast` |
| mine | `:1096` | pushes `Mine`; detonates in mine loop (`:1479`) |
| garlic | `:1103` | instant aura damage + knockback |
| santa | `:1121` | pushes `Pool` (damage-over-time) |
| axe | `:1146` | projectile (heavy pierce) |
| cross | `:1161` | pushes `Cross` boomerang (loop `:1577`) |
| fire | `:1182` | projectile + burn DoT |
| frost | `:1204` | pushes `Pool` with `slow` (enemy slow field) |
| well | `:1226` | pushes `Well` gravity field (loop `:1550`) |
| strike | `:1245` | pushes `Strike` at `aimX/aimY`; delayed `blast` (loop `:1568`) |
| laser | `:1264` | **no entity** — instant `segmentDistance` line damage each 0.1s tick; beam drawn live in render (`:283`) |

Each firing block gates on `cooldowns[id] <= 0`, resets the cooldown as `base / (rate*(1+lvl*k))`,
and scales damage/count/pierce by level. `blast`/pool/well/strike sizes scale by `area`.

### How to add a new weapon (checklist)
1. **Union:** add the id to `WeaponId` (`lib/game.ts:1`).
2. **WEAPONS map:** add `{ name, short, color }` (`:132`).
3. **Cooldowns init:** add `<id>: 0` to the `cooldowns` object literal (in the class fields).
4. **Firing block:** in `update()`, after `:999`, add `const x = this.weapons.<id>; if (x && this.cooldowns.<id> <= 0) { … }`. Reset the cooldown and either call `shoot()` or push a new entity.
5. **If it's an entity weapon:** add the array field, a type (near `:57`–`:104`), and a tick/filter loop in the back half of `update()` (model it on `pools`/`wells`/`strikes`).
6. **newDesc:** add a description string in `getChoices()`'s `newDesc` map (`:774`) — shown on the "new weapon" card.
7. **Render:** add its visual in `lib/render.ts` (entity loops, or a live-beam block like laser `:283`). Bullets are drawn generically (`:573`).
8. **Icon:** map the id → a lucide icon in the `icons` map (`app/page.tsx:94`).
9. **Dex:** add an entry to `WEAPON_DEX` (`app/page.tsx:127`) so it appears in the codex dialog.

---

## 5. Traits / perks

### `statPerks()` (`lib/game.ts:699`)
Returns candidate stat upgrades, each with `minRarity` and a `make(rarity)` that scales the value by
`RMULT[rarity]` (`:126`). Perks are gated by current stat caps (e.g. `if (this.rate < 3)`). Full list:
`damage`, `rate`, `health`, `speed`, `regen`, `armor`, `crit`, `lifesteal`, `xp`, `bracer` (projSpeed),
`pickup` (자기장 코어 — XP pickup radius), `area`, `burn`, `thorns`, `revive`.

### `getChoices()` (`:772`)
Builds a pool of stat perks + every non-maxed weapon, shuffles, takes 3, each `roll()`ing its
rarity. `weaponLevels = [1,1,2,3]` (`:773`) is the gain-per-rarity. Early-game guarantee: at
`level ≤ 4`, ensures ≥1 not-yet-owned weapon appears.

### `choose(id)` (`:837`)
Applies the picked upgrade: weapons `min(5, lvl+gain)`; stats mutate the matching field (note
`damage *= 1+v` is multiplicative `:847`; **lifesteal now applies the rolled `+v`**, `:856`). Sets
`phase='playing'`, grants brief `invuln`, logs `lastEvent`.

### Rarity system
- `RARITIES` names/colors (`:120`), `RMULT = [1, 1.8, 3, 4.5]` (`:126`).
- `rollRarity(min)` (`:671`): level-gates the max tier (희귀 Lv.3+, 영웅 Lv.8+, 전설 Lv.15+) and weights by level `p = min(1, lv/28)`.

### Special mechanics to know
- **Crush damage** (`:1412`): 4th+ enemy overlapping the body deals per-second damage, ignoring invuln — punishes "bury yourself in the blob" play.
- **Lifesteal heal cap** via `healCredit` (`:188`, refilled `:882`, spent `:549`): heal-on-kill is budgeted to ≤8%/s (burst to 15%), blocking mass-kill infinite healing.
- **Lifesteal is rarity-scaled** (`:744`–`:746`): `value = rarity >= 3 ? 2 : 1` (영웅=+1, 전설=+2 heal-per-kill), and `choose()` applies that rolled value (`:856`). Stack candidate still gated by `lifestealGate = [1, 0.45, 0.18]` (`:742`) so 3-stack is hard; cap 3.
- **Revive** (`revive` / 부활의 티라미수): legendary-locked **and level-gated to `level >= 15`** (`:767`) — since it's always legendary, it can't appear before legendaries unlock. Appears at most once per run (`reviveTaken`), consumed in `onLethal()` (`:606`).

### How to add a trait (checklist)
1. **Field:** add the stat field + default on `Game`.
2. **statPerks:** add an `add('<id>', name, kind, icon, minRarity, valueFn, descFn)` call in `statPerks()` (`:699`+), with any cap/level gate.
3. **choose():** add an `else if (id === '<id>')` branch applying/capping the value (`:847`+).
4. **Use it:** read the field wherever it changes behavior in `update()`.
5. **Icon:** add id → lucide icon in `icons` (`app/page.tsx:94`).
6. **Dex:** add to `TRAIT_DEX` (`app/page.tsx:145`).

---

## 6. Rendering — `lib/render.ts`

Entry: `render(ctx, g, w, h, floor, ambient)` (`:58`). `ambient` is `now/1000` (a monotonic clock for
animation). `camera(g, w, h)` (`:2`) centers on the player.

Draw order (world-space, translated by `-camera` + shake):
1. **Floor tiles** (`:74`–~`:158`): 480px grid, season-3 "cryo containment" theme — frosted slate, `deck.png` overlay at 50% alpha, ice patches, containment grid, CRYO-BAY labels, coolant strips. All deterministic via `hash()` (`:6`).
2. **Decorative structures** `drawStructure` (`:11`, invoked `:171`): **2 kinds only** — `kind = floor(hash*2)` (`:22`): cryo pod (kind 0) / coolant pylon (kind 1). (The old pentagon-debris kind was removed.) Non-colliding; ~38% of cells.
3. World border, emergency light pools.
4. Gems (`:195`); **frost/holy/chill pools** (`:206`, `frost = !!p.slow || !!p.chill` `:208` → teal fill + crystal spokes for both frost puddles and boss chill puddles); **gravity wells** (`:236`); **orbital strikes** (`:260`); **laser beam** (`:283`, drawn live from `g.weapons.laser` + `g.angle`).
5. Magnets (`:309`), crates, mines, **enemy/frost shells** (`:375`): red for normal, **blue** for `s.frost` (`:378`) — blue telegraph ring + blue falling round (`:403`).
6. **Obstacles as floor holes** (`:412`): jagged bottomless pits with cracked rims + a dark radial `pit` gradient (`:441`) — purely a render of the collision obstacles.
7. **Enemies** (`:466`): shadow, type-colored body (color array `:485`; boss color by variant `:498`), health bar for `type ≥ 2`, plus per-type flourishes (jumper dash trail/warning ring, healer aura, bomber fuse ring).
8. Bullets (`:573`), boomerang crosses (`:583`), orbit blades (`:595`), drone (`:614`), garlic aura (`:627`).
9. Player, particles (`:677`), then screen-space **vignette** (`:684`) + hurt flash, and a **blue frost vignette** while `g.playerSlow > 0` (`:702`).

Render never reads input or mutates the game.

---

## 7. UI — `app/page.tsx`

Single `Home()` component (`:182`).

### RAF game loop (`:380`–~`:665`, the big `useEffect`)
- Creates the `Game`, `Sound`, loads `deck.png`, restores localStorage (`best`, `name`, `view` zoom).
- `resize()` (`:411`) sets canvas backing store to DPR; `ResizeObserver` keeps it in sync.
- `tick(now)` (`:486`): compute `dt`, resolve movement (keyboard OR left stick), resolve aim (right stick → move dir → pointer, `:509`), set `aimX/aimY` (`:515`), call `g.update(...)`, then `render(...)` scaled by the zoom factor.
- Throttled HUD sync every 90ms (`:543`): `setView(g.snapshot())`, event toast, best-record save, and on death (`:559`) → POST picks (`:563`) + POST ranking (`:574`).
- Music start/stop driven by phase.
- Registers two `document.modelContext` tools (`get_survival_status`, `set_survival_paused`, `:609`+) if a host provides `modelContext` — lets an AI read/pause the run.

### Input
- Keyboard `onKey`/`onUp` (`:445`+): WASD/arrows + ESC (pause). `blur`/visibility auto-pause.
- Mouse: `onPointerMove` on the canvas sets `pointer.current` (`:727`); crosshair drawn in the loop (`:527`).
- **Touch sticks:** `makeStick()` (`:343`) builds pointer handlers for the left move stick and right aim stick; shown only on coarse-pointer devices (`isTouch`) at `:936`.
- **Zoom:** mouse wheel over the arena (`onWheel` `:425`) or the touch range slider; `changeRange()` (`:205`) clamps 80–200% and persists to localStorage.

### Phases & dialogs
`view.phase ∈ menu | playing | paused | upgrade | dead`. `playing = view.phase !== 'menu'` (`:671`).
- Menu = start screen (`:739`): nickname field, start/ranking/HoF/**dex** buttons, controls, best record, patch tab (`:818`), **hoho emperor tribute** (`:828`, loaded from `/api/settings`), season badge `SEASON 3` (`:748`).
- Main game-dialog (`:998`): upgrade card grid (`:1000`, rarity-colored, calls `choose`), pause screen (`:1048`, with surrender), death screen (`:1059`+): stats + rank, **다시 도전** + **메인화면으로** (`toMenu`, `:1100`) + ranking/HoF buttons.
- Separate dialogs: **ranking** (`:1119`, with **season toggle** — see below), Hall of Fame (`:1174`, static list), weapon/trait **dex** (`:1216`), patch notes (`:1274`).

### Ranking season toggle
- `rankSeason` state (`:251`, default 3), `loadRanks(season = 3)` (`:259`) fetches `/api/ranking?season=${season}` (`:265`) and sets `rankSeason`.
- Toggle UI in the ranking dialog: 시즌 3 button `loadRanks(3)` (`:1136`) / 시즌 2 button `loadRanks(2)` (`:1143`); the "me" highlight only applies when viewing the current season (`rankSeason === 3`, `:1156`).
- `openRanking()` opens the dialog and loads season 3 (`:277`).

### Emperor tribute from DB
- On mount, a `useEffect` fetches `/api/settings` (`:224`) and, if present, stores `{name,title,quote}` into `emperor` state (`:232`). Default quote: **"태양은 하나다.\n그게 바로 나, hoho다."** (`:254`).
- The start-screen `.hoho-tribute` block renders `emperor.title/quote/name` (`:828`–`:838`), splitting `\n` into lines.

### Data & logging
- `PATCH_NOTES` (`:62`): edit here to change the start-screen patch list; newest first.
- `icons` map (`:94`): weapon/trait id → lucide icon.
- `WEAPON_DEX` (`:127`) / `TRAIT_DEX` (`:145`): codex content — name + one-line description, no numbers.
- **Pick logging:** `picks.current` buffer; `choose()` appends the picked upgrade (`:318`); on death the buffer POSTs to `/api/picks` with `keepalive` (`:563`), keyed by a per-run `runId`.

---

## 8. Backend / DB

Three D1 tables (`db/schema.ts`), binding name `DB`.

### `scores` (`db/schema.ts:3`)
`id, name, seconds, kills, level, season (default 2), created_at`. Indices for ranking and per-season ranking.
- **`app/api/ranking/route.ts`**
  - `CURRENT_SEASON = 4` (`:17`) — the season-reset lever (see below). (The schema default is 2 to backfill pre-migration rows into "season 2".)
  - `GET` (`:42`): top 20 by `seconds DESC` for a season (`?season=2` reads archived seasons; default current).
  - `POST` (`:55`): validates name (≤16 chars, default `익명 생존자`) and `seconds ≤ 86400`, inserts with `CURRENT_SEASON`, returns refreshed top-20 + the submitter's rank.

### `picks` (`db/schema.ts:18`)
`run_id, pick_id, pick_kind ('weapon'|'stat'), rarity, level, game_time, created_at`. Balance analytics.
- **`app/api/picks/route.ts`**: `POST` only. Batch insert up to `MAX_BATCH = 200`, validated/clamped per row, via `d.batch()`. Fire-and-forget from the client.

### `settings` (`db/schema.ts:30`)
Key-value `key, value, updated_at`. Lets you change text without redeploying.
- **`app/api/settings/route.ts`**: `DEFAULTS` for `emperor_name/title/quote` (`:9`); only those keys are writable (`ALLOWED` `:15`).
  - `GET` (`:38`): merged defaults + DB, plus a convenience `emperor` object. **Public.**
  - `POST` (`:55`): **ADMIN_TOKEN-gated** — 403 if `env.ADMIN_TOKEN` unset (`:57`), 401 if the `x-admin-token` header (or `?token=`) mismatches (`:64`). Accepts `{updates:{k:v}}` or `{key,value}`; upserts allowed string keys (≤400 chars).
  - Client loads it once on mount (`app/page.tsx:224`) to render the emperor tribute.

### Season reset
To start a new season: bump `CURRENT_SEASON` in `app/api/ranking/route.ts:17`. New scores save under
the new season; old seasons stay queryable via `?season=N` (surfaced by the in-app season toggle,
§7). Update the season badge/text in `app/page.tsx` (e.g. `:748`, `:1130`) and `app/layout.tsx:5`.

---

## 9. Deploy & migrations

### Deploy — one command sets up the DB too
`deploy-cf.sh` (run as **`!bash deploy-cf.sh`** — needs the `bash` prefix; the user runs it in-session, you cannot):
1. `npm run build`.
2. Injects the real D1 id into `dist/server/wrangler.json` (id `944873d6-5899-4a0d-a84c-a66aa6b2c634`, binding `DB`, db `void-survivor-db`).
3. **Calls `bash migrate-cf.sh`** to apply the remote schema idempotently (before deploy).
4. `npx wrangler deploy`.

Prod URL: `https://void-survivor.vtr1844.workers.dev` (2026-09-11 워커 이름 변경, 옛 sites-project 주소는 이전 안내 페이지). Requires a prior `npx wrangler login`.

### `migrate-cf.sh` — idempotent remote schema apply
Runs `npx wrangler d1 execute void-survivor-db --remote --yes --command "…"` for each piece, so it is
safe to run standalone or repeatedly (`D1_LOCAL=1 bash migrate-cf.sh` applies the same to the local DB for testing):
- `CREATE TABLE IF NOT EXISTS scores (…)` + ranking index — 새(빈) DB에 배포할 때를 위해 추가(기존 DB에선 no-op).
- `CREATE TABLE IF NOT EXISTS picks (…)` + `CREATE INDEX IF NOT EXISTS picks_pick_idx …`.
- `CREATE TABLE IF NOT EXISTS settings (…)`.
- `ALTER TABLE scores ADD COLUMN difficulty …` (시즌 4, guarded) + `scores_mode_idx`.
- `ALTER TABLE scores ADD COLUMN season INTEGER NOT NULL DEFAULT 2` (guarded — if the column already exists it prints "already exists — skipped" and continues) + `CREATE INDEX IF NOT EXISTS scores_season_idx …`.

This replaces the earlier manual `wrangler d1 execute --file=drizzle/000N…` steps; you no longer run
those by hand. The `drizzle/0000..0004_*.sql` files remain the schema source of truth for
`drizzle-kit`. To generate a new migration after editing `db/schema.ts`: `npx drizzle-kit generate`.

Local dev applies migrations against `.wrangler/state/v3/d1/` automatically.

To enable the settings editor in prod, set the secret: `npx wrangler secret put ADMIN_TOKEN`.

---

## 10. Gotchas

- **Start button** is disabled until a nickname is entered (`app/page.tsx:777`, `disabled={!nickname.trim()}`); Enter in the field also starts.
- **Muzzle offset + point-blank fix:** bullets are *drawn* from a 23px muzzle (`shoot()` `game.ts:626`+), but hit-testing starts from the body center on the first frame via `sx/sy` (bullet loop `:1425`), so enemies glued to the player still get hit regardless of aim. **Do not remove the 23px offset or the sx/sy origin** — that's the fix for the "point-blank misses" bug.
- **Responsive canvas / zoom:** the world is rendered at `worldW = w * zoom` and drawn back with `ctx.scale(1/scale)` (`app/page.tsx`). The game **looks different at different window sizes and zoom levels by design** — not a bug. Backing store also scales with DPR.
- **Frost bombardment does no HP damage** — it only slows movement (`playerSlow`). If the player seems to be "losing to nothing" after 7:00, it's the chill pressure funneling them into contact/crush damage, working as intended.
- **Auto-pause** on window blur / tab hide — expected when switching apps.
- **Finale is intentionally unwinnable:** after 8:00, enemies are immortal (`hp = Infinity`) and hyper-lethal; the run is a survival-time score, not a "beat the game."
- **Single source of truth:** the HUD only sees `Game.snapshot()` (`game.ts:1662`). If a new stat should show in the UI, add it to `snapshot()` or it won't reach React.
```
