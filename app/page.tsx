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
  Snowflake,
  Tornado,
  LocateFixed,
  Radiation,
  Maximize2,
  FlameKindling,
  ShieldAlert,
  Satellite,
  ShieldHalf,
  Ghost,
  Layers,
  Gem,
  Package,
  Home as HomeIcon,
  BookOpen,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Game,
  WEAPONS,
  RARITIES,
  DIFFICULTY,
  type WeaponId,
  type Difficulty,
} from '@/lib/game';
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
    date: '2026-09-11',
    title: '시즌 4 시작',
    items: [
      '시즌 4가 시작되었습니다 — 랭킹이 초기화됩니다(이지·하드 난이도별로 따로 집계).',
      '[신규 무기] 궤도 위성포(SB-4): 주위를 공전하는 위성들이 가까운 적을 자동 사격합니다.',
      '[신규 무기] 반사 방벽(DF-8): 주기적으로 방벽을 전개해 근처 적을 밀어내며 피해를 줍니다.',
      '[신규 특성] 위상 회피: 피격을 일정 확률로 완전 회피합니다(상한 40%).',
      '[신규 특성] 확장 탄창: 연사·산탄·도끼·십자·화염봉의 투사체가 +1 늘어납니다(추가 탄은 60% 피해·최대 2중첩·영웅 이상).',
    ],
  },
  {
    date: '2026-09-11',
    title: '난이도 모드 추가',
    items: [
      '[신규] 이지 / 하드 난이도를 선택할 수 있습니다 — 시작 화면에서 고르세요. 랭킹은 난이도별로 따로 집계됩니다.',
      '[이지] 몬스터 체력·이동속도 20% 감소 · 획득 경험치 1.5배 (입문용).',
      '[하드] 몬스터 체력 10% 증가 · 획득 경험치 배율 1.2배(노멀 1.3배 대비 소폭↓) (도전용).',
      '[후반 난이도] 5분에 “정예 군단” — 다수의 거대 개체가 한 번에 출현합니다.',
      '[환경] 하늘에서 떨어지는 한랭 폭격이 7분 → 6분부터 시작됩니다.',
      '[후반 난이도] 6분 이후 “무리 습격” 웨이브 물량이 강화되었습니다.',
      '[후반 난이도] 7분에 “끝이 다가온다” 경고와 함께 대규모 습격 웨이브가 한 번 더 발생합니다.',
    ],
  },
  {
    date: '2026-09-09',
    title: '시즌 3 핫픽스 2',
    items: [
      '[신규] 힐팩이 1분마다 하나씩 땅에 떨어집니다 — 밟으면 최대 체력의 50%를 즉시 회복합니다.',
      '[신규] 보스를 처치하면 그 자리에 보라색 보급 상자가 떨어집니다 — 효과는 일반 상자와 동일하게 특성·무기 중 하나를 선택합니다.',
    ],
  },
  {
    date: '2026-09-09',
    title: '시즌 3 핫픽스',
    items: [
      '[밸런스] 초반 “무리 습격” 웨이브 물량을 완화했습니다(2분 첫 웨이브 36 → 24마리).',
      '[성장] 경험치 젬이 회수 반경(반경 40) 안에 들어오면 몸쪽으로 빨려들어오고, 몸에 닿는 순간 하나씩 회수됩니다.',
      '[성장] 자석 아이템이 이제 땅의 모든 젬을 몸쪽으로 고속으로 빨아들입니다 — 닿는 순서대로 하나씩 흡수됩니다.',
      '[성장] 기본 경험치 획득량이 1.1배 → 1.3배로 상향되었습니다.',
      '[신규] 업그레이드 다시 뽑기(리롤) 기능이 추가되었습니다 — 한 판에 3회, 선택지 3개를 새로 굴립니다.',
      '[밸런스] 영웅 등급 등장률이 Lv.5~9 구간에서 10%로 고정됩니다(일반에서 차감·희귀 유지).',
      '[밸런스] Lv.10부터 5레벨마다(10·15·20…) 영웅 이상 선택지가 최소 1개 확정으로 등장합니다.',
      '[버그 수정] 해당 등급이 해금되기 전 레벨에서 상위 등급 특성(예: 생체 흡수막)이 등장하던 문제를 고쳤습니다.',
    ],
  },
  {
    date: '2026-09-09',
    title: '시즌 3 패치',
    items: [
      '[신규 무기] 서리 방출기(감속 장판), 중력 우물(적 흡입), 궤도 폭격(조준 지점 낙하), 레이저 랜스(지속 관통 빔) 4종이 추가되었습니다.',
      '[신규 특성] 증폭 코일(범위↑), 연소 촉매(화상 강화), 가시 반사(접촉 피해 반사) 3종이 추가되었습니다.',
      '[후반 난이도] 적에게 파묻혀 버티면 압사 피해를 입습니다 — 4마리 이상 겹칠수록 초당 피해가 커집니다.',
      '[후반 난이도] 흡혈 회복에 초당 상한이 생겼습니다 — 무한 회복은 막히되, 스택이 높을수록 상한도 커집니다(1·2·3스택 = 초당 최대체력의 8·12·16%).',
      '[후반 난이도] 4~8분 구간 특수 개체 비중이 크게 늘고, 6분에 “격납 붕괴”가 발생해 군체가 대규모로 밀려듭니다.',
      '[환경] 7분부터 하늘에서 넓은 범위의 파란 한랭 폭격이 매우 잦게 쏟아집니다 — 맞으면 몇 초간 이동속도가 느려집니다(피해는 없음).',
      '[신규 적] 방패병(1분~): 정면 방패로 직사 투사체를 막습니다 — 측면·후면이나 광역기로 처치하세요.',
      '[신규 적] 광란 유도체(2분~, 희소): 큰 오라로 주변 적들의 이동속도를 끌어올립니다 — 먼저 처치하는 게 좋습니다.',
      '[적] 포격 보스의 원거리 공격이 냉기(파란색)로 바뀌어, 착탄 지점에 잠시 이동속도를 늦추는 발판을 남깁니다.',
      '[밸런스] 부활의 티라미수가 항상 전설 등급으로 등장합니다.',
      '[밸런스] 생체 흡수막을 쌓을수록 다음 단계가 나올 확률이 줄어들고, 이제 등급별로 회복량이 다릅니다 (영웅 +1 · 전설 +2).',
      '[환경] 냉각 격납 구역으로 바닥·구조물이 새단장되었습니다.',
    ],
  },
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
  frost: Snowflake,
  well: Tornado,
  strike: LocateFixed,
  laser: Radiation,
  area: Maximize2,
  burn: FlameKindling,
  thorns: ShieldAlert,
  satellite: Satellite,
  barrier: ShieldHalf,
  dodge: Ghost,
  magazine: Layers,
  gem: Gem,
  magnet: Magnet,
  crate: Package,
  heal: Heart,
};
// 도감: 어떤 무기/특성이 있는지 한눈에(구체 수치 없이 개념만).
const WEAPON_DEX: { id: string; desc: string }[] = [
  { id: 'rifle', desc: '마우스 방향으로 빠르게 연사하는 기본 무기.' },
  { id: 'shotgun', desc: '넓게 퍼지는 파편을 뿌리는 근접 산탄.' },
  { id: 'rail', desc: '적을 꿰뚫는 고속 관통탄.' },
  { id: 'drone', desc: '함께 날며 가까운 적을 자동 공격하는 드론.' },
  { id: 'orbit', desc: '몸 주위를 도는 회전 칼날.' },
  { id: 'bazooka', desc: '착탄 지점에 광역 폭발을 일으키는 로켓.' },
  { id: 'mine', desc: '지나온 자리에 지뢰를 설치.' },
  { id: 'garlic', desc: '몸 주위 지속 피해 오라 + 적 밀어내기.' },
  { id: 'santa', desc: '바닥에 지속 피해 장판을 살포.' },
  { id: 'axe', desc: '고피해 관통 도끼를 던진다.' },
  { id: 'cross', desc: '날아갔다 되돌아오는 관통 십자가.' },
  { id: 'fire', desc: '관통 화염탄으로 적을 태워 화상.' },
  { id: 'frost', desc: '적을 느리게 만드는 감속 장판. (군중 제어)' },
  { id: 'well', desc: '적을 한곳으로 빨아들이는 중력장.' },
  { id: 'strike', desc: '조준한 지점에 지연 폭격을 내리꽂음.' },
  { id: 'laser', desc: '조준 방향으로 뻗는 지속 관통 빔.' },
  { id: 'satellite', desc: '주위를 공전하는 위성들이 가까운 적을 자동 사격.' },
  { id: 'barrier', desc: '주기적으로 전개되는 방벽으로 적을 밀어내며 피해.' },
];
const TRAIT_DEX: { id: string; name: string; desc: string }[] = [
  { id: 'damage', name: '고출력 탄약', desc: '모든 무기의 피해량 증가.' },
  { id: 'rate', name: '가속 장전', desc: '공격 속도 증가.' },
  { id: 'health', name: '응급 생체 복구', desc: '최대 체력 증가 + 즉시 회복.' },
  { id: 'health', name: '재생 나노봇', desc: '체력이 서서히 자동 재생.' },
  { id: 'speed', name: '추진 부츠', desc: '이동 속도 증가.' },
  { id: 'armor', name: '복합 장갑', desc: '받는 피해 감소.' },
  { id: 'crit', name: '치명타 조준기', desc: '치명타 확률 증가.' },
  { id: 'lifesteal', name: '생체 흡수막', desc: '적 처치 시 체력 회복.' },
  { id: 'xp', name: '신경 동기화', desc: '획득 경험치 증가.' },
  { id: 'bracer', name: '팔찌', desc: '투사체 속도 증가.' },
  { id: 'pickup', name: '자기장 코어', desc: '경험치 회수 반경 증가.' },
  { id: 'area', name: '증폭 코일', desc: '폭발·장판·오라 범위 증가.' },
  { id: 'burn', name: '연소 촉매', desc: '화상 피해·지속 강화.' },
  { id: 'thorns', name: '가시 반사', desc: '접촉 피해의 일부를 적에게 반사.' },
  { id: 'dodge', name: '위상 회피', desc: '피격을 확률로 완전 회피 (상한 40%).' },
  { id: 'magazine', name: '확장 탄창', desc: '다발 무기 투사체 +1 (추가 탄은 감쇠 피해).' },
  { id: 'revive', name: '부활의 티라미수', desc: '사망 시 1회 부활 (한 판 1회·전설).' },
];
// 도감: 전투 중 땅에 떨어지는 보급 아이템(무기/특성과 별개).
const ITEM_DEX: { id: string; name: string; desc: string }[] = [
  {
    id: 'gem',
    name: '경험치 결정',
    desc: '적을 처치하면 떨어집니다. 직접 다가가 회수 반경 안에 들어오면 몸쪽으로 빨려와 경험치가 됩니다. (강한 적일수록 큰 결정)',
  },
  {
    id: 'magnet',
    name: '자석',
    desc: '약 1분마다 근처에 떨어집니다. 회수하면 땅에 흩어진 모든 경험치 결정을 한 번에 빨아들입니다.',
  },
  {
    id: 'crate',
    name: '보급 상자',
    desc: '주기적으로 근처에 투하됩니다. 회수하면 특성·무기 중 하나를 즉시 선택합니다. 보스를 처치하면 보라색 상자도 떨어집니다(효과 동일).',
  },
  {
    id: 'heal',
    name: '힐팩',
    desc: '약 1분마다 하나씩 떨어집니다. 밟으면 최대 체력의 50%를 즉시 회복합니다.',
  },
];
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
  // 밸런스 분석용 특성 픽 로깅: 한 판(runId) 동안 고른 업그레이드를 모아 사망 시 전송.
  const runId = useRef(''),
    picks = useRef<
      {
        pickId: string;
        pickKind: string;
        rarity: number;
        level: number;
        gameTime: number;
      }[]
    >([]);
  const viewRange = useRef(1);
  const touchRef = useRef(false); // tick 루프에서 최신 모바일 여부 읽기용(isTouch 미러)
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
    const update = () => {
      touchRef.current = mq.matches;
      setIsTouch(mq.matches);
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  // 시즌 황제 헌정 문구를 DB에서 불러온다(없거나 실패하면 기본값 유지).
  useEffect(() => {
    fetch('/api/settings')
      .then(
        (r) =>
          r.json() as Promise<{
            emperor?: { name: string; title: string; quote: string };
          }>,
      )
      .then((d) => {
        if (d.emperor?.name && d.emperor.quote) setEmperor(d.emperor);
      })
      .catch(() => {});
  }, []);
  const [view, setView] = useState(() => new Game().snapshot()),
    [muted, setMuted] = useState(false),
    [best, setBest] = useState(0),
    [event, setEvent] = useState('');
  const [nickname, setNickname] = useState(''),
    [rankOpen, setRankOpen] = useState(false),
    [hofOpen, setHofOpen] = useState(false),
    [dexOpen, setDexOpen] = useState(false),
    [patchOpen, setPatchOpen] = useState(false),
    [isTouch, setIsTouch] = useState(false), // 터치(모바일) 기기 여부
    [knob, setKnob] = useState({ x: 0, y: 0 }), // 이동 조이스틱 노브 위치
    [aimKnob, setAimKnob] = useState({ x: 0, y: 0 }), // 조준 조이스틱 노브 위치
    [ranks, setRanks] = useState<ScoreRow[] | null>(null),
    [rankLoading, setRankLoading] = useState(false),
    [rankError, setRankError] = useState(''),
    [rankSeason, setRankSeason] = useState(4), // 랭킹 조회 중인 시즌(현재=4)
    [difficulty, setDifficulty] = useState<Difficulty>('hard'), // 시작 화면에서 고른 난이도
    [rankMode, setRankMode] = useState<Difficulty | null>('hard'), // 랭킹 조회 중인 난이도
    [myDifficulty, setMyDifficulty] = useState<Difficulty | null>(null), // 내 기록의 난이도(하이라이트용)
    [myRank, setMyRank] = useState<number | null>(null),
    // 시즌 황제 헌정 문구(DB에서 로드, 배포 없이 변경 가능). 로드 실패 시 기본값 유지.
    [emperor, setEmperor] = useState({
      name: 'hoho',
      title: '시즌 2의 황제',
      quote: '태양은 하나다.\n그게 바로 나, hoho다.',
    });
  // 시즌 3은 난이도별(이지/하드)로 분리 조회하고, 지난 시즌(시즌 2)은 난이도 구분 없이 전체 조회한다.
  const loadRanks = async (season = 4, mode: Difficulty | null = 'hard') => {
    setRankSeason(season);
    setRankMode(mode);
    setRanks(null);
    setRankLoading(true);
    setRankError('');
    try {
      const q = mode
        ? `?season=${season}&difficulty=${mode}`
        : `?season=${season}`;
      const res = await fetch(`/api/ranking${q}`);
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
    void loadRanks(4, difficulty);
  };
  // 난이도 선택(다음 판에 적용) + 기기에 저장해 다음 접속에도 유지.
  const pickDifficulty = (m: Difficulty) => {
    setDifficulty(m);
    try {
      localStorage.setItem('void-survivor-difficulty', m);
    } catch {}
  };
  const sync = () => {
    if (game.current) setView(game.current.snapshot());
  };
  const start = () => {
    const name = nickname.trim() || '익명 생존자';
    nameRef.current = name;
    submitted.current = false;
    runId.current =
      Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    picks.current = [];
    setMyRank(null);
    try {
      localStorage.setItem('void-survivor-name', name);
    } catch {}
    sound.current?.unlock();
    const g = new Game(undefined, difficulty);
    g.sound = sound.current?.play || (() => {});
    game.current = g;
    keys.current.clear();
    g.start();
    // 첫 플레이에 한해, 마우스 휠로 시야(줌)를 조절할 수 있다는 안내를 토스트로 1회 표시.
    try {
      if (!localStorage.getItem('void-survivor-zoomhint')) {
        g.lastEvent = '🖱 마우스 휠로 시야(줌)를 조절할 수 있어요';
        localStorage.setItem('void-survivor-zoomhint', '1');
      }
    } catch {}
    setEvent('');
    sync();
  };
  // 메인 화면으로: 현재 판을 버리고 메뉴 상태의 새 게임으로 교체(배경 애니메이션은 계속).
  const toMenu = () => {
    const g = new Game();
    g.sound = sound.current?.play || (() => {});
    game.current = g;
    keys.current.clear();
    submitted.current = false;
    setMyRank(null);
    setEvent('');
    sync();
  };
  const pause = () => {
    game.current?.pause();
    keys.current.clear();
    sync();
  };
  const choose = (id: string) => {
    const g = game.current;
    if (g) {
      // 선택한 업그레이드 정보를 픽 로그에 기록(g.choose가 choices를 비우기 전에).
      const picked = g.choices.find((c) => c.id === id);
      if (picked && picks.current.length < 400)
        picks.current.push({
          pickId: picked.id,
          pickKind: picked.weapon ? 'weapon' : 'stat',
          rarity: picked.rarity,
          level: g.level,
          gameTime: g.time,
        });
    }
    g?.choose(id);
    keys.current.clear();
    sync();
  };
  const reroll = () => {
    game.current?.reroll();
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
      const savedDiff = localStorage.getItem('void-survivor-difficulty');
      if (savedDiff === 'easy' || savedDiff === 'hard') {
        setDifficulty(savedDiff);
        setRankMode(savedDiff);
      }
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
      // 휠 줌은 플레이 중에만. 메뉴/사망 화면에선 가로채지 않아 페이지가 정상 스크롤된다.
      if (
        e.ctrlKey ||
        e.metaKey ||
        !e.deltaY ||
        game.current!.phase !== 'playing'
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
      // 모바일(터치)에서는 화면을 2배 더 축소해 시야를 넓힌다.
      const scale = viewRange.current * (touchRef.current ? 2 : 1);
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
      // 조준: 오른쪽 조준 스틱 우선 → 없으면 포인터(마우스). 이동 방향과는 무관하게,
      // 조준을 놓으면 마지막으로 조준한 방향(g.angle)을 그대로 유지한다.
      const aim = aimStick.current;
      if (aim.active && (aim.x || aim.y)) g.angle = Math.atan2(aim.y, aim.x);
      else if (pointer.current.active)
        g.angle = Math.atan2(
          pointer.current.y * scale + c.y - g.y,
          pointer.current.x * scale + c.x - g.x,
        );
      // 조준 월드 좌표(궤도 폭격 등 지점 타격용): 마우스면 커서 지점, 아니면 조준 방향 앞.
      if (pointer.current.active && !aim.active) {
        g.aimX = pointer.current.x * scale + c.x;
        g.aimY = pointer.current.y * scale + c.y;
      } else {
        g.aimX = g.x + Math.cos(g.angle) * 260;
        g.aimY = g.y + Math.sin(g.angle) * 260;
      }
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
          // 밸런스 분석용 픽 로그 전송(실패 무시). keepalive로 탭 종료에도 최대한 전달.
          if (picks.current.length && runId.current) {
            fetch('/api/picks', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                runId: runId.current,
                picks: picks.current,
              }),
              keepalive: true,
            }).catch(() => {});
            picks.current = [];
          }
          const playedMode: Difficulty = g.difficulty ?? 'hard';
          fetch('/api/ranking', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              name: nameRef.current,
              seconds: g.time,
              kills: g.kills,
              level: g.level,
              difficulty: playedMode,
            }),
          })
            .then(
              (r) =>
                r.json() as Promise<{
                  scores?: ScoreRow[];
                  rank?: number | null;
                  difficulty?: Difficulty;
                }>,
            )
            .then((d) => {
              if (d.scores) {
                const mode = d.difficulty ?? playedMode;
                setRanks(d.scores);
                setMyRank(d.rank ?? null);
                setMyDifficulty(mode);
                setRankMode(mode);
                setRankSeason(4);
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
            <div className="season-launch">
              <strong>🎉 시즌 4가 시작됐습니다!</strong>
              <span>시즌 4 랭킹이 새로 집계됩니다.</span>
            </div>
            <div className="start-screen">
              <div className="eyebrow">
                <span /> 생존 프로토콜 활성화
              </div>
              <h1>
                VOID
                <br />
                <span>SURVIVOR</span>
              </h1>
              <div className="season-badge">SEASON 4 · 시즌 4</div>
              <p className="intro">
                냉각 격납이 붕괴했다.
                <br />
                이 심연에서 살아남는 건, 오직 너뿐.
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
              <div className="mode-field">
                <span className="mode-label">난이도</span>
                <div className="mode-toggle">
                  {(['easy', 'hard'] as Difficulty[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={difficulty === m ? 'active' : ''}
                      onClick={() => pickDifficulty(m)}
                      aria-pressed={difficulty === m}
                    >
                      {DIFFICULTY[m].label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="start-actions">
                <button
                  className="start-button"
                  onClick={start}
                  disabled={!nickname.trim()}
                >
                  생존 시작 · {DIFFICULTY[difficulty].label} <ArrowUpRight size={22} />
                </button>
                <button className="ghost-button" onClick={openRanking}>
                  <Trophy size={18} /> 랭킹 보기
                </button>
                <button className="ghost-button" onClick={() => setHofOpen(true)}>
                  <Crown size={18} /> 명예의 전당
                </button>
                <button className="ghost-button" onClick={() => setDexOpen(true)}>
                  <BookOpen size={18} /> 무기 · 특성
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
            <div className="hoho-tribute">
              <div className="hoho-tag">
                <Crown size={13} /> {emperor.title}
              </div>
              <p className="hoho-quote">
                “
                {emperor.quote.split('\n').map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
                ”
              </p>
              <span className="hoho-sign">— {emperor.name}</span>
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
                        <em>{'▯'.repeat(8 - level)}</em>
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
            : '경험치 결정에 직접 다가가 회수하고, 구조물을 엄폐물로 활용하세요.'}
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
              <div className="reroll-line">
                <button
                  className="ghost-button reroll-button"
                  onClick={reroll}
                  disabled={view.rerolls <= 0}
                >
                  <RotateCcw size={16} /> 다시 뽑기 · 남은 {view.rerolls}회
                </button>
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
                    <Trophy size={13} />{' '}
                    {myDifficulty ? `${DIFFICULTY[myDifficulty].label} ` : ''}
                    {myRank}위
                  </span>
                )}
              </p>
              <div className="start-actions">
                <button className="start-button" onClick={start}>
                  다시 도전 <RotateCcw size={18} />
                </button>
                <button className="ghost-button" onClick={toMenu}>
                  <HomeIcon size={18} /> 메인화면으로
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
          <div className="dialog-eyebrow">
            시즌 4{rankMode ? ` · ${DIFFICULTY[rankMode].label}` : ''} · 리더보드
          </div>
          <DialogTitle className="dialog-title">
            <Trophy size={22} /> 생존자 랭킹
          </DialogTitle>
          <DialogDescription>
            시즌 4 · {rankMode ? DIFFICULTY[rankMode].label + ' 난이도 · ' : ''}가장
            오래 버틴 생존자들의 기록입니다.
          </DialogDescription>
          <div className="season-toggle">
            <button
              className={rankMode === 'easy' ? 'active' : ''}
              onClick={() => void loadRanks(4, 'easy')}
            >
              이지
            </button>
            <button
              className={rankMode === 'hard' ? 'active' : ''}
              onClick={() => void loadRanks(4, 'hard')}
            >
              하드
            </button>
          </div>
          {rankLoading ? (
            <p className="rank-status">불러오는 중…</p>
          ) : rankError ? (
            <p className="rank-status rank-error">{rankError}</p>
          ) : (
            <ol className="rank-list">
              {ranks && ranks.length > 0 ? (
                ranks.map((s, i) => (
                  <li
                    key={s.id}
                    className={
                      rankSeason === 4 &&
                      rankMode === myDifficulty &&
                      myRank === i + 1
                        ? 'me'
                        : ''
                    }
                  >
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
                <strong className="hof-name">hoho</strong>
                <span className="hof-title">시즌 2의 황제</span>
              </div>
            </li>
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
        open={dexOpen}
        onOpenChange={(open) => {
          if (!open) setDexOpen(false);
        }}
      >
        <DialogContent showCloseButton={false} className="game-dialog ranking-dialog">
          <div className="dialog-eyebrow">장비 개요</div>
          <DialogTitle className="dialog-title">
            <BookOpen size={22} /> 무기 · 특성 도감
          </DialogTitle>
          <DialogDescription>
            무기 · 특성 · 땅에 떨어지는 보급 아이템을 한눈에.
          </DialogDescription>
          <div className="dex-scroll">
            <div className="dex-section-title">무기</div>
            <ul className="dex-list">
              {WEAPON_DEX.map((wpn) => {
                const Icon = icons[wpn.id] ?? BookOpen;
                return (
                  <li className="dex-entry" key={wpn.id}>
                    <span
                      className="dex-icon"
                      style={{ color: WEAPONS[wpn.id as WeaponId]?.color }}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="dex-body">
                      <strong>{WEAPONS[wpn.id as WeaponId]?.name ?? wpn.id}</strong>
                      <span>{wpn.desc}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="dex-section-title">특성</div>
            <ul className="dex-list">
              {TRAIT_DEX.map((tr, i) => {
                const Icon = icons[tr.id] ?? BookOpen;
                return (
                  <li className="dex-entry" key={`${tr.id}-${i}`}>
                    <span className="dex-icon dex-icon-trait">
                      <Icon size={18} />
                    </span>
                    <div className="dex-body">
                      <strong>{tr.name}</strong>
                      <span>{tr.desc}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="dex-section-title">아이템 · 땅에 떨어지는 보급</div>
            <ul className="dex-list">
              {ITEM_DEX.map((it) => {
                const Icon = icons[it.id] ?? BookOpen;
                return (
                  <li className="dex-entry" key={it.id}>
                    <span className="dex-icon dex-icon-trait">
                      <Icon size={18} />
                    </span>
                    <div className="dex-body">
                      <strong>{it.name}</strong>
                      <span>{it.desc}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <button className="start-button" onClick={() => setDexOpen(false)}>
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
