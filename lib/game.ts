export type WeaponId = 'rifle' | 'shotgun' | 'rail' | 'drone' | 'orbit';
export type Phase = 'menu' | 'playing' | 'paused' | 'upgrade' | 'dead';
export type Enemy = {
  id: number;
  x: number;
  y: number;
  r: number;
  hp: number;
  maxHp: number;
  speed: number;
  type: number;
  flash: number;
  touch: number;
};
export type Bullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  r: number;
  color: string;
  pierce: number;
  hit: Set<number>;
};
export type Gem = { x: number; y: number; value: number; age: number };
export type Crate = { x: number; y: number; age: number };
export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  r: number;
};
export type Upgrade = {
  id: string;
  name: string;
  desc: string;
  kind: string;
  icon: string;
  weapon?: WeaponId;
};
export const WORLD = { w: 3600, h: 2600 };
export const WEAPONS: Record<
  WeaponId,
  { name: string; short: string; color: string }
> = {
  rifle: { name: '펄스 소총', short: 'P-01', color: '#e8dfb4' },
  shotgun: { name: '파편 산탄총', short: 'SG-8', color: '#f0aa76' },
  rail: { name: '관통 레일건', short: 'R-09', color: '#87e7f5' },
  drone: { name: '추적 드론', short: 'D-02', color: '#baaffb' },
  orbit: { name: '궤도 절단기', short: 'O-03', color: '#96ebc4' },
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function segmentDistance(
  px: number,
  py: number,
  x: number,
  y: number,
  nx: number,
  ny: number,
) {
  const dx = nx - x,
    dy = ny - y;
  const t = clamp(
    ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy || 1),
    0,
    1,
  );
  return Math.hypot(px - x - t * dx, py - y - t * dy);
}
export class Game {
  phase: Phase = 'menu';
  time = 0;
  kills = 0;
  level = 1;
  xp = 0;
  needed = 5;
  hp = 100;
  maxHp = 100;
  damage = 1;
  rate = 1;
  speed = 200;
  regen = 0;
  armor = 0;
  crit = 0;
  critMult = 2;
  lifesteal = 0;
  xpBonus = 0;
  invuln = 0;
  x = WORLD.w / 2;
  y = WORLD.h / 2;
  angle = 0;
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  gems: Gem[] = [];
  crates: Crate[] = [];
  particles: Particle[] = [];
  choices: Upgrade[] = [];
  weapons: Partial<Record<WeaponId, number>> = { rifle: 1 };
  cooldowns: Record<WeaponId, number> = {
    rifle: 0,
    shotgun: 0,
    rail: 0,
    drone: 0,
    orbit: 0,
  };
  spawn = 0;
  bossAt = 30;
  crateSpawn = 16;
  nextId = 1;
  shake = 0;
  shots = 0;
  lastEvent = '';
  sound: (type: string) => void = () => {};
  constructor(public random: () => number = Math.random) {}
  start() {
    if (
      this.phase === 'playing' ||
      this.phase === 'upgrade' ||
      this.phase === 'paused'
    )
      return;
    this.phase = 'playing';
  }
  pause() {
    if (this.phase === 'playing') this.phase = 'paused';
    else if (this.phase === 'paused') this.phase = 'playing';
  }
  get tier() {
    return 1 + Math.floor(this.time / 30);
  }
  spawnEnemy(width: number, height: number, boss = false) {
    const a = this.random() * Math.PI * 2;
    const radius = Math.hypot(width, height) / 2 + 60;
    let x = clamp(this.x + Math.cos(a) * radius, 45, WORLD.w - 45),
      y = clamp(this.y + Math.sin(a) * radius, 45, WORLD.h - 45);
    if (Math.hypot(x - this.x, y - this.y) < Math.min(width, height) * 0.4) {
      x = clamp(this.x - Math.cos(a) * radius, 45, WORLD.w - 45);
      y = clamp(this.y - Math.sin(a) * radius, 45, WORLD.h - 45);
    }
    // 시간이 지날수록 상위 개체 비중이 커지고, 체력·이동속도가 함께 상승한다.
    const r = this.random();
    const t = boss
      ? 3
      : this.time > 40 && r < 0.1 + Math.min(0.3, this.time / 400)
        ? 2
        : this.time > 15 && r < 0.28 + Math.min(0.32, this.time / 260)
          ? 1
          : 0;
    // 시간이 지날수록 체력이 가속 상승(선형 + 2차항)해 후반으로 갈수록 확실히 단단해진다.
    const scale = 1 + this.time / 95 + (this.time * this.time) / 210000;
    const hp = [20, 13, 75, 240][t] * scale;
    // 후반 핵심 난이도 레버: 이동속도가 크게 상승해 결국 도망만으로는 못 버틴다.
    // 1분을 넘기면 일반 개체는 최소 145로 확 빨라지고(체감), 이후에도 계속 상승한다.
    let speed = [60, 120, 41, 47][t] + Math.min(220, this.time * 0.3);
    if (t < 3 && this.time >= 60) speed = Math.max(speed, 145);
    this.enemies.push({
      id: this.nextId++,
      x,
      y,
      r: [14, 10, 24, 42][t],
      hp,
      maxHp: hp,
      speed,
      type: t,
      flash: 0,
      touch: 0,
    });
  }
  burst(x: number, y: number, color: string, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = this.random() * Math.PI * 2,
        v = 30 + this.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.3 + this.random() * 0.3,
        max: 0.6,
        color,
        r: 1 + this.random() * 3,
      });
    }
    if (this.particles.length > 500)
      this.particles.splice(0, this.particles.length - 500);
  }
  hit(e: Enemy, damage: number) {
    if (e.hp <= 0) return;
    const isCrit = this.crit > 0 && this.random() < this.crit;
    e.hp -= isCrit ? damage * this.critMult : damage;
    e.flash = isCrit ? 0.14 : 0.08;
    if (isCrit) this.burst(e.x, e.y, '#ffe08a', 5);
    if (e.hp <= 0) {
      this.kills++;
      if (this.lifesteal > 0)
        this.hp = Math.min(this.maxHp, this.hp + this.lifesteal);
      this.gems.push({
        x: e.x,
        y: e.y,
        value: e.type === 3 ? 30 : e.type === 2 ? 3 : 1,
        age: 0,
      });
      this.burst(
        e.x,
        e.y,
        e.type === 3 ? '#ff9984' : '#91b787',
        e.type === 3 ? 30 : 6,
      );
      if (e.type === 3) {
        this.hp = Math.min(this.maxHp, this.hp + 25);
        this.lastEvent = '거대 개체 제거 · 체력 +25';
        this.sound('boss');
      } else if (this.random() < 0.12) this.sound('kill');
    }
  }
  shoot(
    angle: number,
    speed: number,
    damage: number,
    color: string,
    r = 3,
    pierce = 0,
    x = this.x,
    y = this.y,
  ) {
    this.bullets.push({
      x: x + Math.cos(angle) * 23,
      y: y + Math.sin(angle) * 23,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.8,
      damage: damage * this.damage,
      r,
      color,
      pierce,
      hit: new Set(),
    });
  }
  grantXp(value: number) {
    this.xp += value * (1 + this.xpBonus);
    if (this.phase === 'playing' && this.xp >= this.needed) this.levelUp();
  }
  levelUp() {
    this.xp -= this.needed;
    this.level++;
    // 초반은 빠르게, 레벨이 오를수록 요구 경험치가 가속(2차항)되어 성장 속도가 느려진다.
    this.needed = Math.round(6 + this.level * 3 + this.level * this.level * 0.35);
    this.phase = 'upgrade';
    this.choices = this.getChoices();
    this.sound('level');
  }
  getChoices() {
    const list: Upgrade[] = [
      {
        id: 'damage',
        name: '고출력 탄약',
        desc: '모든 무기의 피해량 +20%',
        kind: '화력 강화',
        icon: 'damage',
      },
      {
        id: 'rate',
        name: '가속 장전',
        desc: '모든 무기의 공격 속도 +15%',
        kind: '공격 속도',
        icon: 'rate',
      },
      {
        id: 'health',
        name: '응급 생체 복구',
        desc: '최대 체력 +20 · 체력 40 회복',
        kind: '생존 강화',
        icon: 'health',
      },
    ];
    if (this.speed < 330)
      list.push({
        id: 'speed',
        name: '추진 부츠',
        desc: '이동 속도 +10%',
        kind: '기동력',
        icon: 'speed',
      });
    if (this.regen < 5)
      list.push({
        id: 'regen',
        name: '재생 나노봇',
        desc: '초당 체력 회복 +0.5',
        kind: '생존 강화',
        icon: 'health',
      });
    if (this.armor < 0.5)
      list.push({
        id: 'armor',
        name: '복합 장갑',
        desc: '받는 피해 8%p 감소',
        kind: '생존 강화',
        icon: 'armor',
      });
    if (this.crit < 0.6)
      list.push({
        id: 'crit',
        name: '치명타 조준기',
        desc: `치명타 확률 +10% · 치명타 시 ${this.critMult}배 피해`,
        kind: '화력 강화',
        icon: 'crit',
      });
    if (this.lifesteal < 6)
      list.push({
        id: 'lifesteal',
        name: '생체 흡수막',
        desc: '적 처치 시 체력 +1 회복',
        kind: '생존 강화',
        icon: 'lifesteal',
      });
    if (this.xpBonus < 1)
      list.push({
        id: 'xp',
        name: '신경 동기화',
        desc: '획득 경험치 +15%',
        kind: '성장 강화',
        icon: 'xp',
      });
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const lv = this.weapons[id] || 0;
      if (lv < 5) {
        const descriptions: Record<WeaponId, string> = {
          rifle: '마우스 방향으로 빠르게 연사합니다.',
          shotgun: '마우스 방향으로 넓게 파편을 발사합니다.',
          rail: '적 무리를 꿰뚫는 관통탄을 발사합니다.',
          drone: '함께 비행하며 가까운 적을 자동 공격합니다.',
          orbit: '회전하는 칼날이 주변의 적을 절단합니다.',
        };
        list.push({
          id,
          weapon: id,
          name: WEAPONS[id].name,
          desc: lv
            ? `Lv.${lv} → Lv.${lv + 1} · 피해량과 ${id === 'orbit' ? '칼날 수' : '발사 성능'} 증가`
            : descriptions[id],
          kind: lv ? '무기 강화' : '새 무기',
          icon: id,
        });
      }
    }
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    const picked = list.slice(0, 3);
    if (
      this.level <= 4 &&
      !picked.some((u) => u.weapon && !this.weapons[u.weapon])
    ) {
      const n = list.find((u) => u.weapon && !this.weapons[u.weapon]);
      if (n) picked[0] = n;
    }
    return picked;
  }
  choose(id: string) {
    if (this.phase !== 'upgrade') return false;
    const u = this.choices.find((c) => c.id === id);
    if (!u) return false;
    if (u.weapon) this.weapons[u.weapon] = (this.weapons[u.weapon] || 0) + 1;
    else if (id === 'damage') this.damage += 0.2;
    else if (id === 'rate') this.rate += 0.15;
    else if (id === 'speed') this.speed = Math.min(330, this.speed * 1.1);
    else if (id === 'health') {
      this.maxHp += 20;
      this.hp = Math.min(this.maxHp, this.hp + 40);
    } else if (id === 'regen') this.regen += 0.5;
    else if (id === 'armor') this.armor = Math.min(0.5, this.armor + 0.08);
    else if (id === 'crit') this.crit = Math.min(0.6, this.crit + 0.1);
    else if (id === 'lifesteal')
      this.lifesteal = Math.min(6, this.lifesteal + 1);
    else if (id === 'xp') this.xpBonus = Math.min(1, this.xpBonus + 0.15);
    this.choices = [];
    this.phase = 'playing';
    this.invuln = Math.max(this.invuln, 0.8);
    this.lastEvent = u.name + ' 획득';
    if (this.xp >= this.needed) this.levelUp();
    return true;
  }
  update(dt: number, dx: number, dy: number, width: number, height: number) {
    if (this.phase !== 'playing') return;
    dt = Math.min(0.04, Math.max(0, dt));
    this.time += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.shake = Math.max(0, this.shake - dt * 20);
    this.hp = Math.min(this.maxHp, this.hp + this.regen * dt);
    const l = Math.hypot(dx, dy) || 1;
    this.x = clamp(this.x + (dx / l) * this.speed * dt, 28, WORLD.w - 28);
    this.y = clamp(this.y + (dy / l) * this.speed * dt, 28, WORLD.h - 28);
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.spawn = Math.max(0.12, 0.95 - this.time * 0.004);
      const n = 1 + Math.floor(this.time / 100);
      for (let i = 0; i < n && this.enemies.length < 340; i++)
        this.spawnEnemy(width, height);
    }
    if (this.time >= this.bossAt) {
      this.spawnEnemy(width, height, true);
      this.bossAt += 30;
      this.lastEvent = '⚠ 경고: 거대 생체 신호 출현';
      this.sound('alert');
    }
    this.crateSpawn -= dt;
    if (this.crateSpawn <= 0 && this.crates.length < 3) {
      this.crateSpawn = 20 + this.random() * 12;
      // 플레이어 위치를 기준으로 근처에 보급 상자를 떨어뜨린다.
      const ca = this.random() * Math.PI * 2,
        cd = 200 + this.random() * 260;
      this.crates.push({
        x: clamp(this.x + Math.cos(ca) * cd, 60, WORLD.w - 60),
        y: clamp(this.y + Math.sin(ca) * cd, 60, WORLD.h - 60),
        age: 0,
      });
    }
    for (const k of Object.keys(this.cooldowns) as WeaponId[])
      this.cooldowns[k] -= dt;
    const rifle = this.weapons.rifle || 1;
    if (this.cooldowns.rifle <= 0) {
      this.cooldowns.rifle = Math.max(0.06, 0.29 - rifle * 0.025) / this.rate;
      const count = rifle >= 4 ? 2 : 1;
      for (let i = 0; i < count; i++)
        this.shoot(
          this.angle + (i - (count - 1) / 2) * 0.09,
          700,
          14 + rifle * 5,
          WEAPONS.rifle.color,
        );
      this.shots++;
      this.sound('shot');
    }
    const sg = this.weapons.shotgun;
    if (sg && this.cooldowns.shotgun <= 0) {
      this.cooldowns.shotgun = 1.35 / (this.rate * (1 + sg * 0.1));
      for (let i = 0; i < 4 + sg; i++)
        this.shoot(
          this.angle + (i - (3 + sg) / 2) * 0.105,
          500,
          10 + sg * 5,
          WEAPONS.shotgun.color,
          3,
        );
      this.sound('shotgun');
    }
    const rail = this.weapons.rail;
    if (rail && this.cooldowns.rail <= 0) {
      this.cooldowns.rail = 1.7 / (this.rate * (1 + rail * 0.12));
      this.shoot(
        this.angle,
        1250,
        50 + rail * 22,
        WEAPONS.rail.color,
        5,
        4 + rail,
      );
      this.sound('rail');
    }
    const drone = this.weapons.drone;
    if (drone && this.cooldowns.drone <= 0) {
      this.cooldowns.drone = 0.7 / (this.rate * (1 + drone * 0.15));
      const pos = this.dronePosition();
      let nearest: Enemy | undefined,
        dist = 750;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - pos.x, e.y - pos.y);
        if (e.hp > 0 && d < dist) {
          nearest = e;
          dist = d;
        }
      }
      if (nearest)
        this.shoot(
          Math.atan2(nearest.y - pos.y, nearest.x - pos.x),
          650,
          17 + drone * 9,
          WEAPONS.drone.color,
          3,
          0,
          pos.x,
          pos.y,
        );
    }
    const orbit = this.weapons.orbit;
    if (orbit && this.cooldowns.orbit <= 0) {
      this.cooldowns.orbit = 0.18 / this.rate;
      for (const p of this.blades()) {
        for (const e of this.enemies)
          if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + 16)
            this.hit(e, (12 + orbit * 7) * this.damage);
      }
    }
    const grid = new Map<string, Enemy[]>();
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      e.flash = Math.max(0, e.flash - dt);
      const a = Math.atan2(this.y - e.y, this.x - e.x);
      e.x += Math.cos(a) * e.speed * dt;
      e.y += Math.sin(a) * e.speed * dt;
      const key = `${Math.floor(e.x / 80)},${Math.floor(e.y / 80)}`;
      const bucket = grid.get(key);
      if (bucket) bucket.push(e);
      else grid.set(key, [e]);
      if (
        Math.hypot(e.x - this.x, e.y - this.y) < e.r + 14 &&
        this.invuln <= 0
      ) {
        this.hp -=
          [12, 9, 22, 35][e.type] * (1 - this.armor) * (1 + this.time / 260);
        this.invuln = 0.7;
        this.shake = 7;
        this.burst(this.x, this.y, '#ee766b', 9);
        this.sound('hurt');
        if (this.hp <= 0) {
          this.hp = 0;
          this.phase = 'dead';
          this.sound('dead');
          return;
        }
      }
    }
    for (const b of this.bullets) {
      const nx = b.x + b.vx * dt,
        ny = b.y + b.vy * dt;
      for (
        let gx = Math.floor((Math.min(b.x, nx) - 50) / 80);
        gx <= Math.floor((Math.max(b.x, nx) + 50) / 80) && b.life > 0;
        gx++
      )
        for (
          let gy = Math.floor((Math.min(b.y, ny) - 50) / 80);
          gy <= Math.floor((Math.max(b.y, ny) + 50) / 80) && b.life > 0;
          gy++
        )
          for (const e of grid.get(`${gx},${gy}`) || []) {
            if (e.hp <= 0 || b.hit.has(e.id)) continue;
            if (segmentDistance(e.x, e.y, b.x, b.y, nx, ny) < e.r + b.r) {
              b.hit.add(e.id);
              this.hit(e, b.damage);
              if (b.pierce-- <= 0) {
                b.life = 0;
                break;
              }
            }
          }
      b.x = nx;
      b.y = ny;
      b.life -= dt;
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);
    if (this.bullets.length > 850)
      this.bullets.splice(0, this.bullets.length - 850);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    let gained = 0;
    this.gems = this.gems.filter((g) => {
      g.age += dt;
      const d = Math.hypot(g.x - this.x, g.y - this.y);
      if (g.age > 0.25) {
        const step = Math.min(d, (350 + g.age * 210) * dt);
        g.x += ((this.x - g.x) / (d || 1)) * step;
        g.y += ((this.y - g.y) / (d || 1)) * step;
      }
      if (d < 22) {
        gained += g.value;
        return false;
      }
      return true;
    });
    let cratePicked = false;
    this.crates = this.crates.filter((cr) => {
      cr.age += dt;
      if (
        !cratePicked &&
        this.phase === 'playing' &&
        Math.hypot(cr.x - this.x, cr.y - this.y) < 30
      ) {
        cratePicked = true;
        this.burst(cr.x, cr.y, '#ffe08a', 14);
        return false;
      }
      return true;
    });
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (gained) this.grantXp(gained);
    if (cratePicked) {
      this.phase = 'upgrade';
      this.choices = this.getChoices();
      this.lastEvent = '보급 상자 회수 · 특성 선택';
      this.sound('level');
    }
  }
  blades() {
    const level = this.weapons.orbit || 0;
    return Array.from({ length: level + 1 }, (_, i) => {
      const a = this.time * 2.5 + (i * Math.PI * 2) / (level + 1);
      return { x: this.x + Math.cos(a) * 83, y: this.y + Math.sin(a) * 83, a };
    });
  }
  dronePosition() {
    return {
      x: this.x + Math.cos(this.time * 1.2) * 54,
      y: this.y + Math.sin(this.time * 1.2) * 54,
    };
  }
  snapshot() {
    return {
      phase: this.phase,
      time: this.time,
      kills: this.kills,
      level: this.level,
      xp: this.xp,
      needed: this.needed,
      hp: this.hp,
      maxHp: this.maxHp,
      weapons: { ...this.weapons },
      choices: this.choices,
      damage: this.damage,
      rate: this.rate,
      speed: this.speed,
      crit: this.crit,
      lifesteal: this.lifesteal,
      xpBonus: this.xpBonus,
      tier: this.tier,
      event: this.lastEvent,
    };
  }
}
