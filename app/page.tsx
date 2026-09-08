'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  ArrowUpRight,
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Heart,
  Zap,
  Orbit,
  Target,
  Flame,
  Rocket,
  Swords,
  Skull,
  Focus,
  Droplets,
  Sparkles,
  Trophy,
  Crown,
  Bomb,
  CircleDot,
  ScrollText,
  Axe,
  Wand2,
  Waves,
  CircleDashed,
  Plus,
  FastForward,
  HeartPulse,
  Magnet,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Game, WEAPONS, RARITIES, type WeaponId } from '@/lib/game';
import { render, camera } from '@/lib/render';
import { Sound } from '@/lib/sound';
const formatTime = (s: number) =>
  `${Math.floor(s / 60)
    .toString()
    .padStart(2, '0')}:${Math.floor(s % 60)
    .toString()
    .padStart(2, '0')}`;
// 패치노트: 최신 항목을 맨 위에 추가한다.
const PATCH_NOTES: { date: string; title: string; items: string[] }[] = [
  {
    date: '2026-09-08',
    title: '시즌 2 시작',
    items: [
      '시즌 2가 시작되었습니다 — 랭킹이 초기화됩니다.',
      '경험치가 더 이상 자동으로 획득되지 않습니다 — 직접 다가가 주우세요.',
      '새로운 무기 · 새로운 적 · 새로운 특성이 추가되었습니다.',
    ],
  },
  {
    date: '2026-09-08',
    title: '버그 수정',
    items: ['몸에 붙었을 때 총에 안 맞는 버그 수정'],
  },
];
const icons: Record<string, typeof Target> = {
  rifle: Crosshair,
  shotgun: Flame,
  rail: Zap,
  drone: Target,
  orbit: Orbit,
  damage: Swords,
  rate: Zap,
  speed: Rocket,
  health: Heart,
  armor: Shield,
  crit: Focus,
  lifesteal: Droplets,
  xp: Sparkles,
  bazooka: Bomb,
  mine: CircleDot,
  garlic: CircleDashed,
  santa: Waves,
  axe: Axe,
  cross: Plus,
  fire: Wand2,
  bracer: FastForward,
  revive: HeartPulse,
  pickup: Magnet,
};
type ScoreRow = {
  id: number;
  name: string;
  seconds: number;
  kills: number;
  level: number;
  created_at: number;
};
type ModelContext = {
  registerTool: (
    tool: {
      name: string;
      description: string;
      inputSchema: object;
      annotations: { readOnlyHint: boolean };
      execute: (input: unknown) => unknown;
    },
    options: { signal: AbortSignal },
  ) => void | Promise<void>;
};
export default function Home() {
  const canvas = useRef<HTMLCanvasElement>(null),
    game = useRef<Game | null>(null),
    sound = useRef<Sound | null>(null),
    keys = useRef(new Set<string>()),
    pointer = useRef({ x: 0, y: 0, active: false }),
    stick = useRef({ x: 0, y: 0, active: false }), // 왼쪽: 이동 조이스틱
    aimStick = useRef({ x: 0, y: 0, active: false }); // 오른쪽: 조준 조이스틱
  const nameRef = useRef(''),
    submitted = useRef(false);
  const viewRange = useRef(1);
  const [range, setRange] = useState(100);
  const changeRange = (value: number) => {
    const next = Math.max(80, Math.min(200, value));
    if (!Number.isFinite(next)) return;
    viewRange.current = next / 100;
    setRange(next);
    try {
      localStorage.setItem('void-survivor-view', String(next));
    } catch {}
  };
  // 마우스 없는(coarse pointer) 터치 기기 감지 — 모바일 전용 UI 표시 여부.
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouch(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  const [view, setView] = useState(() => new Game().snapshot()),
    [muted, setMuted] = useState(false),
    [best, setBest] = useState(0),
    [event, setEvent] = useState('');
  const [nickname, setNickname] = useState(''),
    [rankOpen, setRankOpen] = useState(false),
    [hofOpen, setHofOpen] = useState(false),
    [patchOpen, setPatchOpen] = useState(false),
    [isTouch, setIsTouch] = useState(false), // 터치(모바일) 기기 여부
    [knob, setKnob] = useState({ x: 0, y: 0 }), // 이동 조이스틱 노브 위치
    [aimKnob, setAimKnob] = useState({ x: 0, y: 0 }), // 조준 조이스틱 노브 위치
    [ranks, setRanks] = useState<ScoreRow[] | null>(null),
    [rankLoading, setRankLoading] = useState(false),
    [rankError, setRankError] = useState(''),
    [myRank, setMyRank] = useState<number | null>(null);
  const loadRanks = async () => {
    setRankLoading(true);
    setRankError('');
    try {
      const res = await fetch('/api/ranking');
      const data = (await res.json()) as { scores?: ScoreRow[]; error?: string };
      if (!res.ok) throw new Error(data.error || '랭킹을 불러오지 못했습니다.');
      setRanks(data.scores || []);
    } catch (e) {
      setRankError((e as Error).message);
    } finally {
      setRankLoading(false);
    }
  };
  const openRanking = () => {
    setRankOpen(true);
    void loadRanks();
  };
  const sync = () => {
    if (game.current) setView(game.current.snapshot());
  };
  const start = () => {
    const name = nickname.trim() || '익명 생존자';
    nameRef.current = name;
    submitted.current = false;
    setMyRank(null);
    try {
      localStorage.setItem('void-survivor-name', name);
    } catch {}
    sound.current?.unlock();
    const g = new Game();
    g.sound = sound.current?.play || (() => {});
    game.current = g;
    keys.current.clear();
    g.start();
    setEvent('');
    sync();
  };
  const pause = () => {
    game.current?.pause();
    keys.current.clear();
    sync();
  };
  const choose = (id: string) => {
    game.current?.choose(id);
    keys.current.clear();
    sync();
  };
  const surrender = () => {
    game.current?.surrender();
    keys.current.clear();
    sync();
  };
  // 가상 조이스틱: 중심 기준 벡터를 정규화해 이동/조준에 사용. 이동·조준 스틱이 공유.
  const stickMax = 46;
  const makeStick = (
    ref: React.MutableRefObject<{ x: number; y: number; active: boolean }>,
    setK: (v: { x: number; y: number }) => void,
  ) => {
    const move = (e: React.PointerEvent) => {
      const b = e.currentTarget.getBoundingClientRect();
      const cx = b.left + b.width / 2,
        cy = b.top + b.height / 2;
      let dx = e.clientX - cx,
        dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > stickMax) {
        dx = (dx / d) * stickMax;
        dy = (dy / d) * stickMax;
      }
      setK({ x: dx, y: dy });
      ref.current = { x: dx / stickMax, y: dy / stickMax, active: true };
    };
    return {
      onPointerDown: (e: React.PointerEvent) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (ref.current.active) move(e);
      },
      onPointerUp: (e: React.PointerEvent) => {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {}
        setK({ x: 0, y: 0 });
        ref.current = { x: 0, y: 0, active: false };
      },
    };
  };
  const moveStickHandlers = makeStick(stick, setKnob);
  const aimStickHandlers = makeStick(aimStick, setAimKnob);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const ctx = node.getContext('2d');
    if (!ctx) return;
    let g = new Game();
    game.current = g;
    const s = new Sound();
    sound.current = s;
    g.sound = s.play;
    let raf = 0,
      last = performance.now(),
      hud = 0,
      w = 0,
      h = 0,
      lastEvent = '',
      eventTimeout: ReturnType<typeof setTimeout>;
    const floor = new Image();
    floor.src = '/deck.png';
    let savedBest = 0;
    try {
      savedBest = Number(localStorage.getItem('void-survivor-best')) || 0;
      setBest(savedBest);
      const savedName = localStorage.getItem('void-survivor-name');
      if (savedName) setNickname(savedName);
      const savedRange = Number(localStorage.getItem('void-survivor-view'));
      if (savedRange >= 80 && savedRange <= 200) {
        viewRange.current = savedRange / 100;
        setRange(savedRange);
      }
    } catch {}
    const resize = () => {
      const box = node.getBoundingClientRect();
      w = box.width;
      h = box.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      node.width = Math.round(w * dpr);
      node.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    const arena = node.parentElement!;
    let wheelRemainder = 0;
    const onWheel = (e: WheelEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        !e.deltaY ||
        !['menu', 'playing'].includes(game.current!.phase)
      )
        return;
      e.preventDefault();
      const pixels =
        e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1);
      if (Math.sign(pixels) !== Math.sign(wheelRemainder)) wheelRemainder = 0;
      wheelRemainder += Math.max(-120, Math.min(120, pixels));
      const steps = Math.trunc(wheelRemainder / 40);
      if (steps) {
        changeRange(Math.round(viewRange.current * 100) + steps * 5);
        wheelRemainder -= steps * 40;
      }
    };
    arena.addEventListener('wheel', onWheel, { passive: false });
    const onKey = (e: KeyboardEvent) => {
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowLeft',
          'ArrowDown',
          'ArrowRight',
          'Escape',
        ].includes(e.code)
      ) {
        e.preventDefault();
        if (e.code === 'Escape') {
          if (
            !e.repeat &&
            !(e.target instanceof Element && e.target.closest('[role=dialog]'))
          )
            pause();
          return;
        }
        keys.current.add(e.code);
      }
    };
    const onUp = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => {
      keys.current.clear();
      if (game.current?.phase === 'playing') {
        game.current.pause();
        setView(game.current.snapshot());
      }
    };
    const visibility = () => {
      if (document.hidden) blur();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', visibility);
    const tick = (now: number) => {
      g = game.current!;
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const scale = viewRange.current;
      const worldW = w * scale,
        worldH = h * scale;
      const c = camera(g, worldW, worldH);
      const k = keys.current;
      const st = stick.current;
      const kx =
        Number(k.has('KeyD') || k.has('ArrowRight')) -
        Number(k.has('KeyA') || k.has('ArrowLeft'));
      const ky =
        Number(k.has('KeyS') || k.has('ArrowDown')) -
        Number(k.has('KeyW') || k.has('ArrowUp'));
      // 이동: 키보드 우선, 없으면 왼쪽 조이스틱 벡터.
      const mx = kx || st.x;
      const my = ky || st.y;
      // 조준: 오른쪽 조준 스틱 우선 → 없으면 이동 방향 → 없으면 포인터(마우스).
      const aim = aimStick.current;
      if (aim.active && (aim.x || aim.y)) g.angle = Math.atan2(aim.y, aim.x);
      else if (st.active && (st.x || st.y)) g.angle = Math.atan2(st.y, st.x);
      else if (pointer.current.active)
        g.angle = Math.atan2(
          pointer.current.y * scale + c.y - g.y,
          pointer.current.x * scale + c.x - g.x,
        );
      g.update(dt, mx, my, worldW, worldH);
      ctx.save();
      ctx.scale(1 / scale, 1 / scale);
      render(ctx, g, worldW, worldH, floor, now / 1000);
      ctx.restore();
      if (g.phase === 'playing' && pointer.current.active) {
        const p = pointer.current;
        ctx.strokeStyle = '#d6e8c5';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.moveTo(p.x - 12, p.y);
        ctx.lineTo(p.x - 4, p.y);
        ctx.moveTo(p.x + 4, p.y);
        ctx.lineTo(p.x + 12, p.y);
        ctx.moveTo(p.x, p.y - 12);
        ctx.lineTo(p.x, p.y - 4);
        ctx.moveTo(p.x, p.y + 4);
        ctx.lineTo(p.x, p.y + 12);
        ctx.stroke();
      }
      if (now - hud > 90) {
        setView(g.snapshot());
        hud = now;
        if (g.lastEvent && g.lastEvent !== lastEvent) {
          lastEvent = g.lastEvent;
          setEvent(lastEvent);
          clearTimeout(eventTimeout);
          eventTimeout = setTimeout(() => setEvent(''), 3000);
        }
        if (g.phase === 'dead' && g.time > savedBest) {
          savedBest = g.time;
          setBest(savedBest);
          try {
            localStorage.setItem('void-survivor-best', String(savedBest));
          } catch {}
        }
        if (g.phase === 'dead' && !submitted.current) {
          submitted.current = true;
          fetch('/api/ranking', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              name: nameRef.current,
              seconds: g.time,
              kills: g.kills,
              level: g.level,
            }),
          })
            .then(
              (r) =>
                r.json() as Promise<{
                  scores?: ScoreRow[];
                  rank?: number | null;
                }>,
            )
            .then((d) => {
              if (d.scores) {
                setRanks(d.scores);
                setMyRank(d.rank ?? null);
              }
            })
            .catch(() => {});
        }
      }
      if ((g.phase === 'playing' || g.phase === 'upgrade') && !s.muted)
        s.startMusic();
      else s.stopMusic();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const context = (document as Document & { modelContext?: ModelContext })
      .modelContext;
    const lifecycle = new AbortController();
    if (context?.registerTool) {
      const register = (tool: Parameters<ModelContext['registerTool']>[0]) => {
        try {
          void Promise.resolve(
            context.registerTool(tool, { signal: lifecycle.signal }),
          ).catch(() => {});
        } catch {}
      };
      register({
        name: 'get_survival_status',
        description:
          'Read current game status, statistics, weapons, and offered level-up traits.',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        execute: () => game.current?.snapshot(),
      });
      register({
        name: 'set_survival_paused',
        description:
          'Pause or resume an active survival run. Does not start or restart a run.',
        inputSchema: {
          type: 'object',
          properties: { paused: { type: 'boolean' } },
          required: ['paused'],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: false },
        execute: (input) => {
          if (
            !input ||
            typeof input !== 'object' ||
            typeof (input as { paused?: unknown }).paused !== 'boolean'
          )
            throw new Error('paused must be boolean');
          const desired = (input as { paused: boolean }).paused,
            active = game.current!;
          if (!['playing', 'paused'].includes(active.phase))
            throw new Error('No active run to pause or resume');
          if ((active.phase === 'paused') !== desired) active.pause();
          keys.current.clear();
          setView(active.snapshot());
          return active.snapshot();
        },
      });
    }
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      arena.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
      clearTimeout(eventTimeout);
      s.close();
      lifecycle.abort();
    };
  }, []);
  const playing = view.phase !== 'menu',
    modal = ['paused', 'upgrade', 'dead'].includes(view.phase);
  return (
    <main className="game-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="VOID SURVIVOR 홈">
          V<span> / </span>S
        </a>
        <span className="ship-name">
          USCSS EREBUS <i /> 격리 구역 07
        </span>
        <div className="top-actions">
          <div className="view-control">
            <span
              className="view-label"
              title="게임 화면에서 휠 위: 가까이 · 휠 아래: 넓게 (80~200%)"
            >
              휠로 시야 <output>{range}%</output>
            </span>
            <button
              className="view-reset"
              onClick={() => changeRange(100)}
              title="기본 시야로 복원"
              aria-label="기본 시야 100%로 복원"
            >
              <RotateCcw size={14} />
            </button>
          </div>
          {playing && (
            <button
              className="icon-button"
              onClick={pause}
              aria-label="일시정지"
              disabled={view.phase === 'upgrade' || view.phase === 'dead'}
            >
              <Pause size={17} />
            </button>
          )}
          <button
            className="icon-button"
            onClick={() => {
              sound.current?.unlock();
              if (sound.current) sound.current.muted = !muted;
              setMuted(!muted);
            }}
            aria-label={muted ? '사운드 켜기' : '사운드 끄기'}
            aria-pressed={muted}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </header>
      <section className={`arena ${playing ? 'active' : ''}`}>
        <canvas
          ref={canvas}
          aria-label="우주선 생존 게임. WASD 이동, 마우스 조준, 자동 사격."
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            pointer.current = {
              x: e.clientX - b.left,
              y: e.clientY - b.top,
              active: true,
            };
          }}
        />
        {!playing ? (
          <>
            <div className="menu-shade" />
            <div className="start-screen">
              <div className="eyebrow">
                <span /> 생존 프로토콜 활성화
              </div>
              <h1>
                VOID
                <br />
                <span>SURVIVOR</span>
              </h1>
              <div className="season-badge">SEASON 2 · 시즌 2</div>
              <p className="intro">
                구조 신호는 끊겼다.
                <br />
                남은 건 탄약과, 당신뿐.
              </p>
              <div className="nick-field">
                <label htmlFor="nick">생존자 식별 코드</label>
                <input
                  id="nick"
                  type="text"
                  value={nickname}
                  maxLength={16}
                  placeholder="닉네임 입력"
                  autoComplete="off"
                  onChange={(e) => setNickname(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && nickname.trim()) start();
                  }}
                />
              </div>
              <div className="start-actions">
                <button
                  className="start-button"
                  onClick={start}
                  disabled={!nickname.trim()}
                >
                  생존 시작 <ArrowUpRight size={22} />
                </button>
                <button className="ghost-button" onClick={openRanking}>
                  <Trophy size={18} /> 랭킹 보기
                </button>
                <button className="ghost-button" onClick={() => setHofOpen(true)}>
                  <Crown size={18} /> 명예의 전당
                </button>
              </div>
              <div className="controls">
                <div>
                  <kbd>W</kbd>
                  <kbd>A</kbd>
                  <kbd>S</kbd>
                  <kbd>D</kbd>
                  <span>이동</span>
                </div>
                <div>
                  <Crosshair size={18} />
                  <span>마우스 조준 · 자동 사격 · 휠 시야 조절</span>
                </div>
                <div>
                  <kbd>ESC</kbd>
                  <span>일시정지</span>
                </div>
              </div>
              {best > 0 && (
                <p className="best-record">
                  이 기기 최고 기록 <strong>{formatTime(best)}</strong>
                </p>
              )}
              <p className="mobile-note">
                PC에서 키보드와 마우스로 플레이하세요.
              </p>
            </div>
            <button
              className="patch-tab"
              onClick={() => setPatchOpen(true)}
              aria-label="패치노트 열기"
            >
              <ScrollText size={18} />
              <span>패치노트</span>
            </button>
            <div className="sector-mark">
              07<span>CONTAINMENT DECK</span>
            </div>
            <div className="arena-caption">
              <span>EREBUS // DEEP SPACE</span>
              <span className="danger">● 생체 신호 다수 감지</span>
            </div>
          </>
        ) : (
          <>
            <div className="hud">
              <div className="health-box">
                <div>
                  <Heart size={14} />
                  <span>생명 유지</span>
                  <strong>
                    {Math.ceil(view.hp)} <small>/ {view.maxHp}</small>
                  </strong>
                </div>
                <div
                  className="health-track"
                  role="meter"
                  aria-label="체력"
                  aria-valuemin={0}
                  aria-valuemax={view.maxHp}
                  aria-valuenow={Math.ceil(view.hp)}
                >
                  <span style={{ width: `${(view.hp / view.maxHp) * 100}%` }} />
                </div>
              </div>
              <div className="timer">
                <span>생존 시간</span>
                <strong>{formatTime(view.time)}</strong>
              </div>
              <div className="kill-box">
                <span>
                  <Skull size={14} /> 처치
                </span>
                <strong>{view.kills.toLocaleString()}</strong>
              </div>
            </div>
            <div className="xp-hud">
              <span>LV. {view.level.toString().padStart(2, '0')}</span>
              <div
                className="xp-track"
                role="meter"
                aria-label="경험치"
                aria-valuemin={0}
                aria-valuemax={view.needed}
                aria-valuenow={Math.min(view.xp, view.needed)}
              >
                <i
                  style={{
                    width: `${Math.min(100, (view.xp / view.needed) * 100)}%`,
                  }}
                />
              </div>
              <small>
                {view.xp} / {view.needed} XP
              </small>
            </div>
            <div className="loadout">
              {(Object.entries(view.weapons) as [WeaponId, number][]).map(
                ([id, level]) => {
                  const Icon = icons[id];
                  return (
                    <div
                      key={id}
                      title={`${WEAPONS[id].name} Lv.${level}`}
                      className="weapon-slot"
                      style={{ color: WEAPONS[id].color }}
                    >
                      <Icon size={22} />
                      <span>{WEAPONS[id].short}</span>
                      <small>
                        {'▮'.repeat(level)}
                        <em>{'▯'.repeat(5 - level)}</em>
                      </small>
                    </div>
                  );
                },
              )}
              <div className="loadout-label">
                장착 무기<span>동시 작동 중</span>
              </div>
            </div>
            <div className="threat">
              위협 단계 <strong>{view.tier.toString().padStart(2, '0')}</strong>
              <span>다음 거대 개체 {30 - Math.floor(view.time % 30)}초</span>
            </div>
            {event && (
              <div className="event-toast" role="status">
                {event}
              </div>
            )}
            {isTouch && view.phase === 'playing' && (
              <>
                <div
                  className="touch-stick move"
                  {...moveStickHandlers}
                  onPointerCancel={moveStickHandlers.onPointerUp}
                >
                  <span className="touch-stick-label">이동</span>
                  <div
                    className="touch-knob"
                    style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
                  />
                </div>
                <div
                  className="touch-stick aim"
                  {...aimStickHandlers}
                  onPointerCancel={aimStickHandlers.onPointerUp}
                >
                  <span className="touch-stick-label">조준</span>
                  <div
                    className="touch-knob"
                    style={{
                      transform: `translate(${aimKnob.x}px, ${aimKnob.y}px)`,
                    }}
                  />
                </div>
                <div className="touch-zoom">
                  <span>확대</span>
                  <input
                    type="range"
                    min={80}
                    max={200}
                    step={5}
                    value={range}
                    onChange={(e) => changeRange(Number(e.target.value))}
                    aria-label="화면 확대/축소"
                  />
                  <span>축소</span>
                </div>
              </>
            )}
          </>
        )}
      </section>
      <footer>
        <span>
          {playing
            ? 'WASD 이동 · 마우스 조준 · 휠 시야 조절 · ESC 일시정지'
            : '끝없이 생존하세요. 경험치는 자동으로 회수됩니다.'}
        </span>
        <span>{playing ? '자동 사격 활성화' : 'PC · 키보드 + 마우스'}</span>
      </footer>
      <Dialog
        open={modal}
        disablePointerDismissal
        onOpenChange={(open, details) => {
          if (!open && view.phase === 'paused') pause();
          else details.cancel();
        }}
      >
        <DialogContent
          showCloseButton={false}
          className={`game-dialog ${view.phase === 'upgrade' ? 'upgrade-dialog' : ''}`}
        >
          {view.phase === 'upgrade' ? (
            <>
              <div className="dialog-eyebrow">
                생존 프로토콜 업데이트 · LV. {view.level}
              </div>
              <DialogTitle className="dialog-title">
                진화를 선택하세요.
              </DialogTitle>
              <DialogDescription>
                특성 하나를 선택하면 전투가 재개됩니다. 모든 무기는 함께
                작동합니다.
              </DialogDescription>
              <div className="upgrade-grid">
                {view.choices.map((u, i) => {
                  const Icon = icons[u.icon] || Heart;
                  const rar = RARITIES[u.rarity] ?? RARITIES[0];
                  return (
                    <button
                      className={`upgrade-card ${u.kind === '새 무기' ? 'new-weapon' : ''}`}
                      style={{
                        borderColor: rar.color,
                        boxShadow: `0 0 22px ${rar.color}33, 0 12px 30px #0006`,
                      }}
                      onClick={() => choose(u.id)}
                      key={u.id}
                    >
                      <div className="card-top">
                        <span style={{ color: rar.color, fontWeight: 700 }}>
                          {rar.name} · {u.kind}
                        </span>
                        <small>0{i + 1}</small>
                      </div>
                      <Icon size={32} strokeWidth={1.5} style={{ color: rar.color }} />
                      <strong>{u.name}</strong>
                      <p>{u.desc}</p>
                      <span className="card-select">
                        선택하기 <ArrowUpRight size={17} />
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="stats-line">
                피해량 ×{view.damage.toFixed(1)} <span /> 공격 속도 ×
                {view.rate.toFixed(2)} <span /> 이동 속도{' '}
                {Math.round(view.speed)}
              </div>
            </>
          ) : view.phase === 'paused' ? (
            <>
              <div className="dialog-eyebrow">신호 일시 중단</div>
              <DialogTitle className="dialog-title">숨을 고르세요.</DialogTitle>
              <DialogDescription>
                전투가 일시정지되었습니다. 준비되면 계속하세요.
              </DialogDescription>
              <div className="pause-time">{formatTime(view.time)}</div>
              <div className="start-actions">
                <button className="start-button" onClick={pause}>
                  계속 생존하기 <Play size={18} />
                </button>
                <button className="ghost-button danger" onClick={surrender}>
                  <Skull size={18} /> 송신 종료 (기록 남기고 나가기)
                </button>
              </div>
              <div className="pause-controls">
                WASD 이동 · 마우스 조준 · 자동 사격
              </div>
            </>
          ) : (
            <>
              <div className="dialog-eyebrow death-eyebrow">생체 신호 소실</div>
              <DialogTitle className="dialog-title">
                통신이 끊겼습니다.
              </DialogTitle>
              <DialogDescription>
                함선은 당신의 마지막 신호를 기록했습니다.
              </DialogDescription>
              <div className="death-stats">
                <div>
                  <span>생존 시간</span>
                  <strong>{formatTime(view.time)}</strong>
                </div>
                <div>
                  <span>처치</span>
                  <strong>{view.kills}</strong>
                </div>
                <div>
                  <span>레벨</span>
                  <strong>{view.level}</strong>
                </div>
              </div>
              <p className="record-line">
                이 기기 최고 기록{' '}
                <strong>{formatTime(Math.max(best, view.time))}</strong>
                {myRank && (
                  <span className="rank-badge">
                    <Trophy size={13} /> 전체 {myRank}위
                  </span>
                )}
              </p>
              <div className="start-actions">
                <button className="start-button" onClick={start}>
                  다시 도전 <RotateCcw size={18} />
                </button>
                <button className="ghost-button" onClick={openRanking}>
                  <Trophy size={18} /> 랭킹 보기
                </button>
                <button className="ghost-button" onClick={() => setHofOpen(true)}>
                  <Crown size={18} /> 명예의 전당
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={rankOpen}
        onOpenChange={(open) => {
          if (!open) setRankOpen(false);
        }}
      >
        <DialogContent showCloseButton={false} className="game-dialog ranking-dialog">
          <div className="dialog-eyebrow">시즌 2 · 리더보드</div>
          <DialogTitle className="dialog-title">
            <Trophy size={22} /> 생존자 랭킹
          </DialogTitle>
          <DialogDescription>
            시즌 2 · 가장 오래 버틴 생존자들의 기록입니다.
          </DialogDescription>
          {rankLoading ? (
            <p className="rank-status">불러오는 중…</p>
          ) : rankError ? (
            <p className="rank-status rank-error">{rankError}</p>
          ) : (
            <ol className="rank-list">
              {ranks && ranks.length > 0 ? (
                ranks.map((s, i) => (
                  <li key={s.id} className={myRank === i + 1 ? 'me' : ''}>
                    <span className="rank-pos">{i + 1}</span>
                    <span className="rank-name">{s.name}</span>
                    <span className="rank-meta">Lv.{s.level}</span>
                    <span className="rank-time">{formatTime(s.seconds)}</span>
                  </li>
                ))
              ) : (
                <li className="rank-empty">아직 기록이 없습니다. 첫 생존자가 되어보세요.</li>
              )}
            </ol>
          )}
          <button className="start-button" onClick={() => setRankOpen(false)}>
            닫기
          </button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={hofOpen}
        onOpenChange={(open) => {
          if (!open) setHofOpen(false);
        }}
      >
        <DialogContent showCloseButton={false} className="game-dialog ranking-dialog">
          <div className="dialog-eyebrow">전설로 남은 생존자</div>
          <DialogTitle className="dialog-title">
            <Crown size={22} /> 명예의 전당
          </DialogTitle>
          <DialogDescription>
            함선의 역사에 이름을 새긴 이들.
          </DialogDescription>
          <ul className="hof-list">
            <li className="hof-entry">
              <Crown className="hof-crown" size={30} />
              <div className="hof-body">
                <strong className="hof-name">통킴</strong>
                <span className="hof-title">처음으로 끝까지 간자.</span>
              </div>
            </li>
            <li className="hof-entry">
              <Crown className="hof-crown" size={30} />
              <div className="hof-body">
                <strong className="hof-name">통킴</strong>
                <span className="hof-title">시즌 1의 최강자</span>
              </div>
            </li>
          </ul>
          <button className="start-button" onClick={() => setHofOpen(false)}>
            닫기
          </button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={patchOpen}
        onOpenChange={(open) => {
          if (!open) setPatchOpen(false);
        }}
      >
        <DialogContent showCloseButton={false} className="game-dialog ranking-dialog">
          <div className="dialog-eyebrow">업데이트 기록</div>
          <DialogTitle className="dialog-title">
            <ScrollText size={22} /> 패치노트
          </DialogTitle>
          <DialogDescription>최근 변경 사항입니다.</DialogDescription>
          <ul className="patch-list">
            {PATCH_NOTES.map((p) => (
              <li key={p.date} className="patch-entry">
                <div className="patch-head">
                  <strong className="patch-title">{p.title}</strong>
                  <span className="patch-date">{p.date}</span>
                </div>
                <ul className="patch-items">
                  {p.items.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <button className="start-button" onClick={() => setPatchOpen(false)}>
            닫기
          </button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
