export type WeaponId =
  | 'rifle'
  | 'shotgun'
  | 'rail'
  | 'drone'
  | 'orbit'
  | 'bazooka'
  | 'mine'
  | 'garlic'
  | 'santa'
  | 'axe'
  | 'cross'
  | 'fire';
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
  charge: number; // 점프형/포격형/보스/치유: 다음 특수 행동까지 남은 충전 시간
  dvx: number; // 점프형/돌진 보스: 돌진 속도 X
  dvy: number; // 점프형/돌진 보스: 돌진 속도 Y
  variant?: number; // 보스 특성: 0 포격 · 1 돌진 · 2 소환 · 3 노바
  burn?: number; // 화염봉 화상: 남은 지속 시간(초)
  burnDps?: number; // 화상 초당 피해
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
  blast?: number; // 설정 시 착탄/소멸 지점에서 반경 폭발(광역)
  // 발사 원점(플레이어/드론 중심). 첫 충돌 프레임에만 이 지점부터 판정선을 시작해
  // 총구와 몸 사이에 겹쳐 붙은 적도 맞게 한다. 연출용 좌표(x,y)는 총구 그대로.
  sx?: number;
  sy?: number;
  burn?: number; // 명중 시 부여할 화상 초당 피해(화염봉)
};
// 성수 장판: 바닥에 잠시 남아 안에 들어온 적을 지속 피해.
export type Pool = { x: number; y: number; t: number; max: number; r: number; dps: number };
// 부메랑 십자가: 날아갔다 플레이어에게 돌아오는 관통 투사체.
export type Cross = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number; // 경과 시간
  turn: number; // 되돌아오기 시작하는 시점(초)
  damage: number;
  r: number;
  hit: Set<number>;
};
// 자석 아이템: 회수하면 땅에 떨어진 경험치를 전부 수집.
export type Magnet = { x: number; y: number; age: number };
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
// 적 포격탄: 착탄 지점을 미리 알리는 곡사포 형태의 원거리 공격.
export type Shell = {
  sx: number;
  sy: number; // 발사 지점
  x: number;
  y: number; // 착탄(목표) 지점
  t: number; // 착탄까지 남은 시간
  max: number; // 전체 비행 시간
  r: number; // 폭발 반경
  damage: number;
};
export type Mine = { x: number; y: number; arm: number; level: number };
export type Upgrade = {
  id: string;
  name: string;
  desc: string;
  kind: string;
  icon: string;
  weapon?: WeaponId;
  rarity: number; // 0 일반 · 1 희귀 · 2 영웅 · 3 전설
  value?: number; // 적용 수치(스탯 증가량 또는 무기 부여 레벨)
};
export const RARITIES = [
  { name: '일반', color: '#9fb0a5' },
  { name: '희귀', color: '#5aa9e6' },
  { name: '영웅', color: '#b57bd6' },
  { name: '전설', color: '#e8a13a' },
];
const RMULT = [1, 1.8, 3, 4.5];
export const WORLD = { w: 3600, h: 2600 };
// 최종 붕괴(불사 군체 폭주) 발동 시각. 이 시점부터 사실상 생존 불가.
export const FINALE_AT = 480;
export const WEAPONS: Record<
  WeaponId,
  { name: string; short: string; color: string }
> = {
  rifle: { name: '펄스 소총', short: 'P-01', color: '#e8dfb4' },
  shotgun: { name: '파편 산탄총', short: 'SG-8', color: '#f0aa76' },
  rail: { name: '관통 레일건', short: 'R-09', color: '#87e7f5' },
  drone: { name: '추적 드론', short: 'D-02', color: '#baaffb' },
  orbit: { name: '궤도 절단기', short: 'O-03', color: '#96ebc4' },
  bazooka: { name: '광역 바주카', short: 'BZ-6', color: '#f2a65a' },
  mine: { name: '점착 지뢰', short: 'MN-4', color: '#e0687a' },
  garlic: { name: '마늘 오라', short: 'GA-1', color: '#dfe6c8' },
  santa: { name: '성수 살포기', short: 'SW-2', color: '#7fc8e6' },
  axe: { name: '회전 도끼', short: 'AX-4', color: '#c9b08a' },
  cross: { name: '부메랑 십자', short: 'CR-7', color: '#f0d98a' },
  fire: { name: '화염봉', short: 'FW-3', color: '#f2803a' },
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
  projSpeed = 1; // 팔찌: 투사체 속도 배율
  revives = 0; // 부활의 티라미수: 남은 부활 횟수
  reviveTaken = false; // 부활은 한 판에 딱 1회만 등장(획득 후 재등장 금지)
  pickup = 20; // 자기장 코어: 경험치 젬 회수 반경(px)
  invuln = 0;
  x = WORLD.w / 2;
  y = WORLD.h / 2;
  angle = 0;
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  gems: Gem[] = [];
  crates: Crate[] = [];
  mines: Mine[] = [];
  shells: Shell[] = [];
  pools: Pool[] = []; // 성수 장판
  crosses: Cross[] = []; // 부메랑 십자가
  magnets: Magnet[] = []; // 경험치 전체 수집 아이템
  spawnQueue: Enemy[] = []; // 분열체 등 hit() 중 생성된 적 — update 말미에 합류
  particles: Particle[] = [];
  choices: Upgrade[] = [];
  weapons: Partial<Record<WeaponId, number>> = { rifle: 1 };
  cooldowns: Record<WeaponId, number> = {
    rifle: 0,
    shotgun: 0,
    rail: 0,
    drone: 0,
    orbit: 0,
    bazooka: 0,
    mine: 0,
    garlic: 0,
    santa: 0,
    axe: 0,
    cross: 0,
    fire: 0,
  };
  magnetSpawn = 60; // 자석 아이템 낙하 타이머(약 1분 간격)
  spawn = 0;
  bossAt = 30;
  bossCount = 0; // 소환된 보스 수 — 특성을 순환시키는 데 사용
  waveAt = 120; // 2분부터 매 분마다 몰려오는 웨이브 위기
  crateSpawn = 16;
  finaleWarned = false;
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
  // 일시정지 중 자결: 현재 기록을 남긴 채 즉시 사망 처리한다.
  surrender() {
    if (this.phase !== 'paused') return;
    this.phase = 'dead';
    this.sound('dead');
  }
  get tier() {
    return 1 + Math.floor(this.time / 30);
  }
  // 1분 이후 30초마다 계단식으로 강해지는 체력 배율. 10분(step 18)에서 상한.
  hpScale() {
    const t = this.time;
    if (t < 60) return 1 + t / 60; // 0→60초: 1.0 → 2.0로 완만히 상승
    const step = Math.min(18, Math.floor((t - 60) / 30));
    return step === 0 ? 2 : step === 1 ? 2.5 : 3.05 + (step - 2) * 0.5;
  }
  // 일반 개체의 단계별 실속도. 1:00=150, 1:30=170, 2:00=200, 이후 +25/30초, 10분에서 상한.
  stepSpeed() {
    const t = this.time;
    if (t < 60) return 90 + t; // 0→60초: 90 → 150
    const step = Math.min(18, Math.floor((t - 60) / 30));
    return step === 0 ? 150 : step === 1 ? 170 : 200 + (step - 2) * 25;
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
    // 유형 선택: 보스(3)/거미(4)/점프형(5)/포격형(6)/자폭충(9)/분열체(7)/치유(8)/일반(0~2)
    const rr = this.random();
    let t: number;
    if (boss) t = 3;
    else if (this.time > 25 && rr < 0.1)
      t = 4; // 거미: 체력 낮고 아주 빠르게 달려든다
    else if (this.time > 45 && rr < 0.18)
      t = 9; // 자폭충: 빠르게 접근 후 폭발
    else if (this.time > 35 && rr < 0.26)
      t = 5; // 점프형: 멈춰 있다 갑자기 돌진
    else if (this.time > 60 && rr < 0.33)
      t = 7; // 분열체: 죽으면 소형 개체로 분열
    else if (this.time > 50 && rr < 0.4)
      t = 6; // 포격형: 원거리에서 곡사 포격
    else if (this.time > 90 && rr < 0.45)
      t = 8; // 치유 군체: 주변 적 체력 회복
    else {
      const r2 = this.random();
      t =
        this.time > 40 && r2 < 0.1 + Math.min(0.3, this.time / 400)
          ? 2
          : this.time > 15 && r2 < 0.28 + Math.min(0.32, this.time / 260)
            ? 1
            : 0;
    }
    // 8분(480초) 최종 붕괴: 플레이어에게 달라붙는 극강·초고속 군체만 등장.
    const finale = !boss && this.time >= FINALE_AT;
    if (finale) t = this.random() < 0.6 ? 4 : this.random() < 0.6 ? 1 : 0;
    let hp = [20, 13, 75, 240, 8, 30, 45, 22, 40, 14][t] * this.hpScale();
    // 일반은 단계별 실속도, 거미는 초고속, 점프형은 돌진식(0), 포격형은 저속 유지,
    // 치유는 저속 후열, 자폭충은 빠른 돌입, 분열체·기타는 기본 속도.
    const base = this.stepSpeed();
    let speed =
      t === 3
        ? (47 + Math.min(220, this.time * 0.3)) * 1.5
        : t === 4
          ? Math.min(480, base * 1.7)
          : t === 5
            ? 0
            : t === 6
              ? base * 0.55
              : t === 8
                ? base * 0.7
                : t === 9
                  ? base * 1.2
                  : base;
    if (finale) {
      // 불사: 체력을 무한대로 설정해 어떤 화력으로도 처치 불가.
      // 초고속으로 계속 가속하며 대량으로 쏟아져 사실상 회피·생존 불가.
      hp = Infinity;
      speed = Math.max(speed, 720) + (this.time - FINALE_AT) * 6;
    }
    this.enemies.push({
      id: this.nextId++,
      x,
      y,
      r: [14, 10, 24, 42, 9, 16, 20, 15, 13, 12][t],
      hp,
      maxHp: hp,
      speed,
      type: t,
      flash: 0,
      touch: 0,
      charge:
        t === 5
          ? 0.9 + this.random() * 0.6
          : t === 6
            ? 2 + this.random() * 2
            : t === 8
              ? 1.5 + this.random() // 치유: 첫 치유까지의 유예
              : boss
                ? 1.8 // 보스: 소환 후 첫 특수 행동까지의 유예
                : 0,
      dvx: 0,
      dvy: 0,
      // 보스마다 특성을 순환 배정(0 포격 · 1 돌진 · 2 소환 · 3 노바).
      variant: boss ? this.bossCount++ % 4 : undefined,
    });
  }
  // 보스 이동 + 특성별 특수 공격. 소환물은 summoned에 모아 순회 후 추가한다.
  updateBoss(e: Enemy, dt: number, summoned: Enemy[]) {
    const v = e.variant ?? 0;
    // 돌진 보스가 대시 중이면 대시 이동/감속, 그 외에는 플레이어를 추격.
    if (v === 1 && (e.dvx !== 0 || e.dvy !== 0)) {
      e.x = clamp(e.x + e.dvx * dt, 20, WORLD.w - 20);
      e.y = clamp(e.y + e.dvy * dt, 20, WORLD.h - 20);
      const decay = Math.pow(0.03, dt);
      e.dvx *= decay;
      e.dvy *= decay;
      if (Math.hypot(e.dvx, e.dvy) < 60) {
        e.dvx = 0;
        e.dvy = 0;
      }
    } else {
      const a = Math.atan2(this.y - e.y, this.x - e.x);
      e.x += Math.cos(a) * e.speed * dt;
      e.y += Math.sin(a) * e.speed * dt;
    }
    if ((e.charge -= dt) > 0) return;
    if (v === 0) {
      // 포격 보스: 플레이어를 향해 3발 확산 곡사.
      e.charge = 2.2;
      const flight = 1.5;
      for (let s = -1; s <= 1; s++)
        this.shells.push({
          sx: e.x,
          sy: e.y,
          x: clamp(this.x + s * 95 + (this.random() - 0.5) * 30, 20, WORLD.w - 20),
          y: clamp(this.y + s * 60 + (this.random() - 0.5) * 30, 20, WORLD.h - 20),
          t: flight,
          max: flight,
          r: 78,
          damage: 30 + this.time * 0.05,
        });
      this.sound('alert');
    } else if (v === 1) {
      // 돌진 보스: 플레이어 방향으로 고속 대시.
      e.charge = 2.6;
      const a = Math.atan2(this.y - e.y, this.x - e.x);
      const lunge = 900;
      e.dvx = Math.cos(a) * lunge;
      e.dvy = Math.sin(a) * lunge;
      this.sound('alert');
    } else if (v === 2) {
      // 소환 보스: 자기 주위에 거미(type 4)를 소환.
      e.charge = 3.4;
      if (this.enemies.length + summoned.length < 340)
        for (let s = 0; s < 3; s++) {
          const aa = this.random() * Math.PI * 2,
            rr = 40 + this.random() * 30;
          const hp = 8 * this.hpScale();
          summoned.push({
            id: this.nextId++,
            x: clamp(e.x + Math.cos(aa) * rr, 45, WORLD.w - 45),
            y: clamp(e.y + Math.sin(aa) * rr, 45, WORLD.h - 45),
            r: 9,
            hp,
            maxHp: hp,
            speed: Math.min(480, this.stepSpeed() * 1.7),
            type: 4,
            flash: 0,
            touch: 0,
            charge: 0,
            dvx: 0,
            dvy: 0,
          });
        }
      this.sound('alert');
    } else {
      // 노바 보스: 자기 주위 8방향으로 원형 포격.
      e.charge = 2.8;
      const flight = 1.4,
        ring = 250;
      for (let s = 0; s < 8; s++) {
        const aa = (s / 8) * Math.PI * 2;
        this.shells.push({
          sx: e.x,
          sy: e.y,
          x: clamp(e.x + Math.cos(aa) * ring, 20, WORLD.w - 20),
          y: clamp(e.y + Math.sin(aa) * ring, 20, WORLD.h - 20),
          t: flight,
          max: flight,
          r: 70,
          damage: 28 + this.time * 0.05,
        });
      }
      this.sound('alert');
    }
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
  // 광역 폭발: 반경 내 모든 적에게 피해(바주카·지뢰용).
  blast(x: number, y: number, radius: number, damage: number, color: string) {
    for (const e of this.enemies)
      if (e.hp > 0 && Math.hypot(e.x - x, e.y - y) < radius + e.r)
        this.hit(e, damage);
    this.burst(x, y, color, 18);
    this.shake = Math.max(this.shake, 4);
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
        value:
          e.type === 3
            ? 30
            : e.type === 2 || e.type === 6 || e.type === 8
              ? 3
              : e.type === 5 || e.type === 9
                ? 2
                : 1,
        age: 0,
      });
      this.burst(
        e.x,
        e.y,
        e.type === 3 ? '#ff9984' : '#91b787',
        e.type === 3 ? 30 : 6,
      );
      // 분열체: 죽으면 소형 거미(4)로 분열해 압박한다.
      if (e.type === 7) this.splitInto(e);
      if (e.type === 3) {
        this.hp = Math.min(this.maxHp, this.hp + 10);
        this.lastEvent = '거대 개체 제거 · 체력 +10';
        this.sound('boss');
      } else if (this.random() < 0.12) this.sound('kill');
    }
  }
  // 분열체 사망 시 소형 개체 3마리 생성(재분열 방지 위해 거미형으로).
  splitInto(e: Enemy) {
    const childHp = Math.max(4, 8 * this.hpScale() * 0.5);
    const base = this.stepSpeed();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + this.random();
      this.spawnQueue.push({
        id: this.nextId++,
        x: e.x + Math.cos(a) * 12,
        y: e.y + Math.sin(a) * 12,
        r: 9,
        hp: childHp,
        maxHp: childHp,
        speed: Math.min(480, base * 1.7),
        type: 4,
        flash: 0,
        touch: 0,
        charge: 0,
        dvx: 0,
        dvy: 0,
      });
    }
  }
  // 치명타 피격 시 호출. 부활 잔여가 있으면 되살리고 false, 없으면 사망 처리 후 true.
  onLethal(): boolean {
    if (this.revives > 0) {
      this.revives--;
      this.hp = this.maxHp * 0.5;
      this.invuln = 2.5;
      // 즉사 방지: 주변 적을 정리한다(불사 군체는 제외 — 무한 체력).
      for (const e of this.enemies)
        if (e.hp !== Infinity && Math.hypot(e.x - this.x, e.y - this.y) < 170)
          e.hp = 0;
      this.burst(this.x, this.y, '#bff2d4', 30);
      this.shake = 10;
      this.lastEvent = '부활의 티라미수 — 생체 재구성';
      this.sound('level');
      return false;
    }
    this.hp = 0;
    this.phase = 'dead';
    this.sound('dead');
    return true;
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
    burn = 0,
  ) {
    const sp = speed * this.projSpeed; // 팔찌: 투사체 속도 배율
    this.bullets.push({
      // 연출: 총알은 총구(23px 앞)에서 나가는 것처럼 그린다. 근접 명중은 아래 sx/sy가
      // 몸 중심부터 판정하므로, 몸에 붙은 적도 조준 방향과 무관하게 맞는다.
      x: x + Math.cos(angle) * 23,
      y: y + Math.sin(angle) * 23,
      vx: Math.cos(angle) * sp,
      vy: Math.sin(angle) * sp,
      life: 1.8,
      damage: damage * this.damage,
      r,
      color,
      pierce,
      hit: new Set(),
      sx: x,
      sy: y,
      burn: burn || undefined,
    });
  }
  grantXp(value: number) {
    // 기본 획득 경험치 1.1배(난이도 소폭 완화) × 신경 동기화 보너스.
    this.xp += value * 1.1 * (1 + this.xpBonus);
    if (this.phase === 'playing' && this.xp >= this.needed) this.levelUp();
  }
  levelUp() {
    this.xp -= this.needed;
    this.level++;
    // 초반은 빠르게, 레벨이 오를수록 요구 경험치가 가속(2차항)되어 성장 속도가 느려진다.
    this.needed = Math.round(6 + this.level * 3 + this.level * this.level * 0.9);
    this.phase = 'upgrade';
    this.choices = this.getChoices();
    this.sound('level');
  }
  // 레벨 게이트 + 가중치로 희귀도를 굴린다. 레벨이 오를수록 상위 등급 확률↑.
  rollRarity(min = 0) {
    const lv = this.level;
    let max = 0;
    if (lv >= 3) max = 1; // 희귀: Lv.3+
    if (lv >= 8) max = 2; // 영웅: Lv.8+
    if (lv >= 15) max = 3; // 전설: Lv.15+
    max = Math.max(max, min);
    const p = Math.min(1, lv / 28);
    const w = [
      Math.max(0.08, 0.72 - p * 0.55),
      0.24 + p * 0.06,
      0.04 + p * 0.28,
      p * 0.2,
    ];
    let total = 0;
    const eff = w.map((x, i) => {
      const v = i < min || i > max ? 0 : x;
      total += v;
      return v;
    });
    let roll = this.random() * (total || 1);
    for (let i = 0; i < 4; i++) {
      roll -= eff[i];
      if (roll <= 0) return i;
    }
    return Math.min(max, min);
  }
  // 현재 상태에서 획득 가능한 스탯 특성 후보(희귀도에 따라 수치 차등).
  statPerks() {
    const perks: { id: string; minRarity: number; make: (r: number) => Upgrade }[] =
      [];
    const pct = (x: number) => Math.round(x * 100);
    const add = (
      id: string,
      name: string,
      kind: string,
      icon: string,
      minRarity: number,
      value: (r: number) => number,
      desc: (v: number) => string,
    ) =>
      perks.push({
        id,
        minRarity,
        make: (r) => {
          const v = value(r);
          return { id, name, kind, icon, rarity: r, value: v, desc: desc(v) };
        },
      });
    add('damage', '고출력 탄약', '화력 강화', 'damage', 0,
      (r) => 0.15 * RMULT[r], (v) => `모든 무기 피해량 +${pct(v)}%`);
    if (this.rate < 3)
      add('rate', '가속 장전', '공격 속도', 'rate', 0,
        (r) => 0.08 * RMULT[r], (v) => `공격 속도 +${pct(v)}%`);
    add('health', '응급 생체 복구', '생존 강화', 'health', 0,
      (r) => Math.round(15 * RMULT[r]), (v) => `최대 체력 +${v} · ${v * 2} 회복`);
    if (this.speed < 330)
      add('speed', '추진 부츠', '기동력', 'speed', 0,
        (r) => 0.06 * RMULT[r], (v) => `이동 속도 +${pct(v)}%`);
    if (this.regen < 0.06)
      add('regen', '재생 나노봇', '생존 강화', 'health', 0,
        (r) => 0.008 * RMULT[r],
        (v) => `초당 최대 체력 ${(v * 100).toFixed(1)}% 회복`);
    if (this.armor < 0.5)
      add('armor', '복합 장갑', '생존 강화', 'armor', 0,
        (r) => 0.05 * RMULT[r], (v) => `받는 피해 ${pct(v)}%p 감소`);
    if (this.crit < 1)
      add('crit', '치명타 조준기', '화력 강화', 'crit', 1,
        (r) => 0.07 * RMULT[r],
        (v) => `치명타 확률 +${pct(v)}% · ${this.critMult}배 피해`);
    if (this.lifesteal < 3)
      add('lifesteal', '생체 흡수막', '생존 강화', 'lifesteal', 2,
        () => 1, () => `적 처치 시 체력 +1 (상한 3)`);
    if (this.xpBonus < 2)
      add('xp', '신경 동기화', '성장 강화', 'xp', 0,
        (r) => 0.12 * RMULT[r], (v) => `획득 경험치 +${pct(v)}%`);
    if (this.projSpeed < 2)
      add('bracer', '팔찌', '화력 강화', 'bracer', 0,
        (r) => 0.1 * RMULT[r], (v) => `투사체 속도 +${pct(v)}%`);
    if (this.pickup < 120)
      add('pickup', '자기장 코어', '성장 강화', 'pickup', 0,
        (r) => 12 * RMULT[r], (v) => `경험치 회수 반경 +${Math.round(v)} (자동 회수 아님)`);
    if (!this.reviveTaken)
      add('revive', '부활의 티라미수', '생존 강화', 'revive', 1,
        () => 1, () => `사망 시 1회 부활 (체력 50%·주변 정리) · 한 판에 1회`);
    return perks;
  }
  getChoices() {
    const weaponLevels = [1, 1, 2, 3]; // 희귀도별 무기 부여 레벨
    const newDesc: Record<WeaponId, string> = {
      rifle: '마우스 방향으로 빠르게 연사합니다.',
      shotgun: '마우스 방향으로 넓게 파편을 발사합니다.',
      rail: '적 무리를 꿰뚫는 관통탄을 발사합니다.',
      drone: '함께 비행하며 가까운 적을 자동 공격합니다.',
      orbit: '회전하는 칼날이 주변의 적을 절단합니다.',
      bazooka: '착탄 지점에 광역 폭발을 일으킵니다 (넓은 범위·낮은 피해).',
      mine: '지나온 자리에 지뢰를 설치해 접근하는 적을 폭발시킵니다.',
      garlic: '몸 주위에 지속 피해 오라를 두르고 적을 밀어냅니다.',
      santa: '주기적으로 바닥에 성수 장판을 뿌려 지역을 태웁니다.',
      axe: '고피해 도끼를 관통하도록 던집니다.',
      cross: '날아갔다 되돌아오는 십자가를 던져 관통 타격합니다.',
      fire: '무작위 적에게 큰 화염탄을 쏘아 관통·화상시킵니다.',
    };
    const pool: { id: string; weapon: boolean; roll: () => Upgrade }[] =
      this.statPerks().map((p) => ({
        id: p.id,
        weapon: false,
        roll: () => p.make(this.rollRarity(p.minRarity)),
      }));
    for (const wid of Object.keys(WEAPONS) as WeaponId[]) {
      const lv = this.weapons[wid] || 0;
      if (lv >= 5) continue;
      pool.push({
        id: wid,
        weapon: true,
        roll: () => {
          const r = this.rollRarity(0);
          const gain = Math.min(weaponLevels[r], 5 - lv);
          return {
            id: wid,
            weapon: wid,
            name: WEAPONS[wid].name,
            kind: lv ? '무기 강화' : '새 무기',
            icon: wid,
            rarity: r,
            value: gain,
            desc: lv
              ? `Lv.${lv} → Lv.${lv + gain}${gain > 1 ? ` (+${gain})` : ''} · 성능 강화`
              : newDesc[wid] + (gain > 1 ? ` (즉시 Lv.${gain})` : ''),
          };
        },
      });
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, 3).map((p) => p.roll());
    // 초반 4레벨까진 아직 없는 무기가 최소 하나 포함되게 보정
    if (
      this.level <= 4 &&
      !picked.some((u) => u.weapon && !this.weapons[u.weapon])
    ) {
      const n = pool.find((p) => p.weapon && !this.weapons[p.id as WeaponId]);
      if (n) picked[0] = n.roll();
    }
    return picked;
  }
  choose(id: string) {
    if (this.phase !== 'upgrade') return false;
    const u = this.choices.find((c) => c.id === id);
    if (!u) return false;
    const v = u.value ?? 0;
    if (u.weapon)
      this.weapons[u.weapon] = Math.min(
        5,
        (this.weapons[u.weapon] || 0) + (v || 1),
      );
    else if (id === 'damage') this.damage *= 1 + v; // 곱연산: 후반에도 유효
    else if (id === 'rate') this.rate = Math.min(3, this.rate + v);
    else if (id === 'speed') this.speed = Math.min(330, this.speed * (1 + v));
    else if (id === 'health') {
      this.maxHp += v;
      this.hp = Math.min(this.maxHp, this.hp + v * 2);
    } else if (id === 'regen') this.regen = Math.min(0.06, this.regen + v);
    else if (id === 'armor') this.armor = Math.min(0.5, this.armor + v);
    else if (id === 'crit') this.crit = Math.min(1, this.crit + v);
    else if (id === 'lifesteal') this.lifesteal = Math.min(3, this.lifesteal + 1);
    else if (id === 'xp') this.xpBonus = Math.min(2, this.xpBonus + v);
    else if (id === 'bracer') this.projSpeed = Math.min(2, this.projSpeed + v);
    else if (id === 'pickup') this.pickup = Math.min(120, this.pickup + v);
    else if (id === 'revive') {
      this.revives += 1;
      this.reviveTaken = true; // 획득 표시 → 이후 업그레이드 후보에서 영구 제외
    }
    this.choices = [];
    this.phase = 'playing';
    this.invuln = Math.max(this.invuln, 0.8);
    this.lastEvent = `[${RARITIES[u.rarity]?.name ?? ''}] ${u.name} 획득`;
    if (this.xp >= this.needed) this.levelUp();
    return true;
  }
  update(dt: number, dx: number, dy: number, width: number, height: number) {
    if (this.phase !== 'playing') return;
    dt = Math.min(0.04, Math.max(0, dt));
    this.time += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.shake = Math.max(0, this.shake - dt * 20);
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.regen * dt);
    const l = Math.hypot(dx, dy) || 1;
    this.x = clamp(this.x + (dx / l) * this.speed * dt, 28, WORLD.w - 28);
    this.y = clamp(this.y + (dy / l) * this.speed * dt, 28, WORLD.h - 28);
    this.spawn -= dt;
    if (this.spawn <= 0) {
      if (this.time >= FINALE_AT) {
        // 최종 붕괴: 불사 군체를 초고속·초대량으로 쏟아부어 화면을 뒤덮는다.
        this.spawn = 0.045;
        const n = 14 + Math.floor((this.time - FINALE_AT) / 2.5);
        for (let i = 0; i < n && this.enemies.length < 750; i++)
          this.spawnEnemy(width, height);
      } else {
        this.spawn = Math.max(0.12, 0.95 - this.time * 0.004);
        const n = 1 + Math.floor(this.time / 100);
        for (let i = 0; i < n && this.enemies.length < 340; i++)
          this.spawnEnemy(width, height);
      }
    }
    if (this.time >= this.bossAt) {
      this.spawnEnemy(width, height, true);
      this.bossAt += 30;
      this.lastEvent = '⚠ 경고: 거대 생체 신호 출현';
      this.sound('alert');
    }
    // 매 분 웨이브: 플레이어를 에워싸듯 다수를 순간 소환해 1분 주기 위기를 만든다.
    if (this.time >= this.waveAt && this.time < FINALE_AT) {
      const minute = Math.round(this.waveAt / 60);
      const burst = 20 + minute * 8;
      for (let i = 0; i < burst && this.enemies.length < 340; i++)
        this.spawnEnemy(width, height);
      this.waveAt += 60;
      this.lastEvent = `⚠ 무리 습격 — ${minute}분 웨이브`;
      this.sound('alert');
    }
    if (this.time >= FINALE_AT && !this.finaleWarned) {
      this.finaleWarned = true;
      this.lastEvent = '☠ 최종 붕괴 — 불사 군체 폭주. 살아남을 수 없다.';
      this.sound('alert');
    }
    // 자석 아이템: 약 1분마다 낮은 확률로 플레이어 근처에 낙하(경험치 전체 수집).
    this.magnetSpawn -= dt;
    if (this.magnetSpawn <= 0) {
      this.magnetSpawn = 60;
      if (this.magnets.length < 2 && this.random() < 0.75) {
        const ma = this.random() * Math.PI * 2,
          md = 180 + this.random() * 240;
        this.magnets.push({
          x: clamp(this.x + Math.cos(ma) * md, 60, WORLD.w - 60),
          y: clamp(this.y + Math.sin(ma) * md, 60, WORLD.h - 60),
          age: 0,
        });
      } else this.magnetSpawn = 12; // 이번엔 안 떨궜으면 곧 재시도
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
    const bazooka = this.weapons.bazooka;
    if (bazooka && this.cooldowns.bazooka <= 0) {
      this.cooldowns.bazooka = 1.7 / (this.rate * (1 + bazooka * 0.08));
      // 느린 로켓 → 착탄 시 광역 폭발. 광역이라 단일 피해는 낮게.
      this.bullets.push({
        x: this.x + Math.cos(this.angle) * 23,
        y: this.y + Math.sin(this.angle) * 23,
        vx: Math.cos(this.angle) * 430,
        vy: Math.sin(this.angle) * 430,
        life: 1.5,
        damage: (9 + bazooka * 4) * this.damage,
        r: 6,
        color: WEAPONS.bazooka.color,
        pierce: 0,
        hit: new Set(),
        blast: 72 + bazooka * 14,
        sx: this.x,
        sy: this.y,
      });
      this.sound('shotgun');
    }
    const mine = this.weapons.mine;
    if (mine && this.cooldowns.mine <= 0) {
      this.cooldowns.mine = 1.3 / (this.rate * (1 + mine * 0.1));
      if (this.mines.length < 10 + mine * 3)
        this.mines.push({ x: this.x, y: this.y, arm: 0.35, level: mine });
    }
    // 마늘 오라: 몸 주위 반경 안의 적에게 지속 피해 + 넉백(보스 제외).
    const garlic = this.weapons.garlic;
    if (garlic && this.cooldowns.garlic <= 0) {
      this.cooldowns.garlic = 0.55 / this.rate;
      const gr = 74 + garlic * 12;
      const gd = (6 + garlic * 4) * this.damage;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - this.x, e.y - this.y);
        if (d < gr + e.r) {
          this.hit(e, gd);
          if (e.type !== 3) {
            e.x += ((e.x - this.x) / (d || 1)) * 14;
            e.y += ((e.y - this.y) / (d || 1)) * 14;
          }
        }
      }
    }
    // 성수 살포기: 무작위 적(없으면 근처) 위치에 지속 피해 장판을 뿌린다.
    const santa = this.weapons.santa;
    if (santa && this.cooldowns.santa <= 0) {
      this.cooldowns.santa = 2.2 / (this.rate * (1 + santa * 0.08));
      const count = 1 + Math.floor(santa / 2);
      for (let i = 0; i < count; i++) {
        const target = this.enemies.length
          ? this.enemies[Math.floor(this.random() * this.enemies.length)]
          : null;
        const px = target
          ? target.x + (this.random() - 0.5) * 40
          : this.x + (this.random() - 0.5) * 200;
        const py = target
          ? target.y + (this.random() - 0.5) * 40
          : this.y + (this.random() - 0.5) * 200;
        this.pools.push({
          x: clamp(px, 20, WORLD.w - 20),
          y: clamp(py, 20, WORLD.h - 20),
          t: 3,
          max: 3,
          r: 48 + santa * 6,
          dps: (8 + santa * 4) * this.damage,
        });
      }
    }
    // 회전 도끼: 고피해 관통 투사체를 조준 방향으로 던진다.
    const axe = this.weapons.axe;
    if (axe && this.cooldowns.axe <= 0) {
      this.cooldowns.axe = 1.5 / (this.rate * (1 + axe * 0.1));
      const count = 1 + Math.floor(axe / 2);
      for (let i = 0; i < count; i++)
        this.shoot(
          this.angle + (i - (count - 1) / 2) * 0.14,
          520,
          30 + axe * 12,
          WEAPONS.axe.color,
          7,
          2 + axe,
        );
    }
    // 부메랑 십자가: 날아갔다 되돌아오는 관통 투사체.
    const cross = this.weapons.cross;
    if (cross && this.cooldowns.cross <= 0) {
      this.cooldowns.cross = 1.4 / (this.rate * (1 + cross * 0.08));
      const count = 1 + Math.floor(cross / 2);
      for (let i = 0; i < count; i++) {
        const ang = this.angle + (i - (count - 1) / 2) * 0.3;
        const sp = 430 * this.projSpeed;
        this.crosses.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          t: 0,
          turn: 0.5,
          damage: (16 + cross * 7) * this.damage,
          r: 12,
          hit: new Set(),
        });
      }
    }
    // 화염봉: 무작위 적에게 관통 화염탄 발사(명중 시 화상 도트).
    const fire = this.weapons.fire;
    if (fire && this.cooldowns.fire <= 0) {
      this.cooldowns.fire = 1.6 / (this.rate * (1 + fire * 0.09));
      const shots = 1 + Math.floor(fire / 2);
      for (let i = 0; i < shots && this.enemies.length; i++) {
        const target =
          this.enemies[Math.floor(this.random() * this.enemies.length)];
        const ang = Math.atan2(target.y - this.y, target.x - this.x);
        this.shoot(
          ang,
          360,
          10 + fire * 5,
          WEAPONS.fire.color,
          6,
          2 + fire,
          this.x,
          this.y,
          (5 + fire * 3) * this.damage,
        );
      }
    }
    const grid = new Map<string, Enemy[]>();
    const summoned: Enemy[] = []; // 소환 보스가 만든 적 — 순회 후 일괄 추가
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      e.flash = Math.max(0, e.flash - dt);
      // 화염봉 화상: 남은 시간 동안 초당 피해(도트).
      if (e.burn && e.burn > 0) {
        e.burn -= dt;
        this.hit(e, (e.burnDps ?? 0) * dt);
        if (e.hp <= 0) continue;
      }
      if (e.type === 3) {
        this.updateBoss(e, dt, summoned);
      } else if (e.type === 5) {
        // 점프형: 멈춰 있다가 충전이 끝나면 플레이어 방향으로 강하게 돌진 후 감속·재충전.
        if (e.dvx !== 0 || e.dvy !== 0) {
          e.x = clamp(e.x + e.dvx * dt, 20, WORLD.w - 20);
          e.y = clamp(e.y + e.dvy * dt, 20, WORLD.h - 20);
          const decay = Math.pow(0.02, dt);
          e.dvx *= decay;
          e.dvy *= decay;
          if (Math.hypot(e.dvx, e.dvy) < 40) {
            e.dvx = 0;
            e.dvy = 0;
            e.charge = 1.1 + this.random() * 0.8;
          }
        } else if ((e.charge -= dt) <= 0) {
          const a = Math.atan2(this.y - e.y, this.x - e.x);
          const lunge = 620 + this.stepSpeed() * 0.6;
          e.dvx = Math.cos(a) * lunge;
          e.dvy = Math.sin(a) * lunge;
        }
      } else if (e.type === 6) {
        // 포격형: 사거리(380)를 유지하며 주기적으로 곡사 포격을 쏜다.
        const d = Math.hypot(this.x - e.x, this.y - e.y) || 1;
        const dir = d < 340 ? -1 : d > 420 ? 1 : 0;
        if (dir) {
          e.x = clamp(e.x + ((this.x - e.x) / d) * e.speed * dir * dt, 20, WORLD.w - 20);
          e.y = clamp(e.y + ((this.y - e.y) / d) * e.speed * dir * dt, 20, WORLD.h - 20);
        }
        if ((e.charge -= dt) <= 0) {
          e.charge = 3 + this.random() * 1.5;
          const flight = 1.7;
          this.shells.push({
            sx: e.x,
            sy: e.y,
            x: clamp(this.x + (this.random() - 0.5) * 40, 20, WORLD.w - 20),
            y: clamp(this.y + (this.random() - 0.5) * 40, 20, WORLD.h - 20),
            t: flight,
            max: flight,
            r: 70,
            damage: 38 + this.time * 0.05, // 고데미지(장갑은 착탄 시 적용)
          });
        }
      } else if (e.type === 8) {
        // 치유 군체: 저속으로 접근하며 주기적으로 주변 적 체력을 회복.
        const a = Math.atan2(this.y - e.y, this.x - e.x);
        e.x += Math.cos(a) * e.speed * dt;
        e.y += Math.sin(a) * e.speed * dt;
        if ((e.charge -= dt) <= 0) {
          e.charge = 1.6;
          for (const o of this.enemies) {
            if (o.hp <= 0 || o === e) continue;
            if (Math.hypot(o.x - e.x, o.y - e.y) < 170)
              o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.1);
          }
          this.burst(e.x, e.y, '#7be0a0', 8);
        }
      } else if (e.type === 9) {
        // 자폭충: 빠르게 접근하다 근접하면 폭발(광역 피해 후 사망).
        const a = Math.atan2(this.y - e.y, this.x - e.x);
        e.x += Math.cos(a) * e.speed * dt;
        e.y += Math.sin(a) * e.speed * dt;
        const d = Math.hypot(this.x - e.x, this.y - e.y);
        if (d < e.r + 24) {
          e.hp = 0; // 자폭(젬 없음)
          this.burst(e.x, e.y, '#ff8a4a', 26);
          this.shake = Math.max(this.shake, 8);
          this.sound('shotgun');
          if (d < 92 && this.invuln <= 0) {
            this.hp -= (24 + this.time * 0.05) * (1 - this.armor);
            this.invuln = 0.7;
            if (this.hp <= 0 && this.onLethal()) return;
          }
        }
      } else {
        const a = Math.atan2(this.y - e.y, this.x - e.x);
        e.x += Math.cos(a) * e.speed * dt;
        e.y += Math.sin(a) * e.speed * dt;
      }
      const key = `${Math.floor(e.x / 80)},${Math.floor(e.y / 80)}`;
      const bucket = grid.get(key);
      if (bucket) bucket.push(e);
      else grid.set(key, [e]);
      if (
        e.hp > 0 &&
        Math.hypot(e.x - this.x, e.y - this.y) < e.r + 14 &&
        this.invuln <= 0
      ) {
        this.hp -=
          [12, 9, 22, 35, 8, 26, 10, 12, 6, 8][e.type] *
          // 최종 붕괴 군체는 접촉 피해가 폭증 — 스치기만 해도 치명적.
          (this.time >= FINALE_AT ? 12 : 1) *
          (1 - this.armor) *
          (1 + this.time / 260);
        this.invuln = 0.7;
        this.shake = 7;
        this.burst(this.x, this.y, '#ee766b', 9);
        this.sound('hurt');
        if (this.hp <= 0 && this.onLethal()) return;
      }
    }
    if (summoned.length) this.enemies.push(...summoned);
    if (this.spawnQueue.length) {
      this.enemies.push(...this.spawnQueue);
      this.spawnQueue = [];
    }
    for (const b of this.bullets) {
      const nx = b.x + b.vx * dt,
        ny = b.y + b.vy * dt;
      // 판정선 시작점: 첫 프레임엔 발사 원점(몸 중심)까지 뒤로 늘려 총구~몸 사이에
      // 겹친 적도 잡는다. 이후 프레임은 총알 현재 위치. (연출 좌표 b.x/b.y는 총구 유지)
      const ox = b.sx ?? b.x,
        oy = b.sy ?? b.y;
      b.sx = b.sy = undefined;
      for (
        let gx = Math.floor((Math.min(ox, nx) - 50) / 80);
        gx <= Math.floor((Math.max(ox, nx) + 50) / 80) && b.life > 0;
        gx++
      )
        for (
          let gy = Math.floor((Math.min(oy, ny) - 50) / 80);
          gy <= Math.floor((Math.max(oy, ny) + 50) / 80) && b.life > 0;
          gy++
        )
          for (const e of grid.get(`${gx},${gy}`) || []) {
            if (e.hp <= 0 || b.hit.has(e.id)) continue;
            if (segmentDistance(e.x, e.y, ox, oy, nx, ny) < e.r + b.r) {
              if (b.blast) {
                this.blast(b.x, b.y, b.blast, b.damage, b.color);
                b.blast = 0;
                b.life = 0;
                break;
              }
              b.hit.add(e.id);
              this.hit(e, b.damage);
              // 화염봉: 명중 시 화상(2초) 부여.
              if (b.burn && e.hp > 0) {
                e.burn = 2;
                e.burnDps = b.burn;
              }
              if (b.pierce-- <= 0) {
                b.life = 0;
                break;
              }
            }
          }
      b.x = nx;
      b.y = ny;
      b.life -= dt;
      // 광역탄이 아무것도 못 맞히고 소멸하면 그 자리에서 폭발.
      if (b.blast && b.life <= 0) {
        this.blast(b.x, b.y, b.blast, b.damage, b.color);
        b.blast = 0;
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);
    if (this.bullets.length > 850)
      this.bullets.splice(0, this.bullets.length - 850);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    // 지뢰: 무장 후 접근한 적이 있으면 폭발(광역·저피해).
    this.mines = this.mines.filter((m) => {
      m.arm -= dt;
      if (m.arm > 0) return true;
      for (const e of this.enemies)
        if (e.hp > 0 && Math.hypot(e.x - m.x, e.y - m.y) < 42 + e.r) {
          this.blast(
            m.x,
            m.y,
            60 + m.level * 12,
            (11 + m.level * 5) * this.damage,
            WEAPONS.mine.color,
          );
          this.sound('shotgun');
          return false;
        }
      return true;
    });
    // 적 포격탄: 착탄까지 카운트다운 후 범위 폭발(플레이어에게 큰 피해).
    this.shells = this.shells.filter((s) => {
      s.t -= dt;
      if (s.t > 0) return true;
      this.burst(s.x, s.y, '#ff7a5c', 22);
      this.shake = Math.max(this.shake, 6);
      if (
        Math.hypot(s.x - this.x, s.y - this.y) < s.r + 14 &&
        this.invuln <= 0
      ) {
        this.hp -= s.damage * (1 - this.armor);
        this.invuln = 0.6;
        this.sound('hurt');
        if (this.hp <= 0) this.onLethal();
      }
      return false;
    });
    // 성수 장판: 지속 시간 동안 안에 들어온 적에게 초당 피해.
    this.pools = this.pools.filter((p) => {
      p.t -= dt;
      for (const e of this.enemies)
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r)
          this.hit(e, p.dps * dt);
      return p.t > 0;
    });
    // 부메랑 십자가: 전반엔 바깥으로, turn 이후엔 플레이어에게 되돌아온다. 관통 다중 타격.
    this.crosses = this.crosses.filter((cx) => {
      cx.t += dt;
      if (cx.t > cx.turn) {
        // 되돌아오기: 플레이어 방향으로 가속. 왕복하며 다시 맞도록 명중 기록을 비운다.
        const a = Math.atan2(this.y - cx.y, this.x - cx.x);
        const back = (430 + cx.t * 260) * this.projSpeed;
        cx.vx += (Math.cos(a) * back - cx.vx) * Math.min(1, dt * 6);
        cx.vy += (Math.sin(a) * back - cx.vy) * Math.min(1, dt * 6);
        if (cx.hit.size && Math.floor(cx.t * 8) % 2 === 0) cx.hit.clear();
      }
      cx.x += cx.vx * dt;
      cx.y += cx.vy * dt;
      for (const e of this.enemies)
        if (e.hp > 0 && !cx.hit.has(e.id) && Math.hypot(e.x - cx.x, e.y - cx.y) < e.r + cx.r) {
          cx.hit.add(e.id);
          this.hit(e, cx.damage);
        }
      // 되돌아온 뒤 플레이어에 가까워지면 회수(안전상 최대 4초).
      if (cx.t > 4) return false;
      return !(cx.t > cx.turn && Math.hypot(cx.x - this.x, cx.y - this.y) < 24);
    });
    let gained = 0;
    // 경험치 젬: 자동으로 빨려오지 않고, 플레이어가 직접 회수 반경(자기장 코어로 확장) 안에 들어와야 회수된다.
    this.gems = this.gems.filter((g) => {
      g.age += dt;
      if (Math.hypot(g.x - this.x, g.y - this.y) < this.pickup) {
        gained += g.value;
        return false;
      }
      return true;
    });
    // 자석 아이템: 회수하면 땅에 떨어진 모든 젬을 즉시 수집.
    this.magnets = this.magnets.filter((mg) => {
      mg.age += dt;
      if (this.phase === 'playing' && Math.hypot(mg.x - this.x, mg.y - this.y) < 28) {
        for (const g of this.gems) gained += g.value;
        this.gems = [];
        this.burst(mg.x, mg.y, '#8fd0ff', 22);
        this.lastEvent = '자석 회수 · 경험치 전체 수집';
        this.sound('level');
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
