import { Game, WORLD } from './game';
export function camera(g: Game, w: number, h: number) {
  return { x: g.x - w / 2, y: g.y - h / 2 };
}
// 셀 좌표 기반 결정적 난수(0~1). 구조물 배치·형태를 매 프레임 동일하게 유지한다.
function hash(cx: number, cy: number, salt = 0) {
  const n = Math.sin(cx * 127.1 + cy * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
// 시즌2 배치용 정적 구조물(장식·비충돌): 냉각 격납 포드 / 냉매 파일런 / 선체 잔해.
function drawStructure(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ambient: number,
) {
  const h0 = hash(cx, cy, 1);
  if (h0 < 0.62) return; // 약 38% 셀에만 배치
  // 셀 안에서의 위치(가장자리 회피).
  const px = cx * 480 + 90 + hash(cx, cy, 2) * 300;
  const py = cy * 480 + 90 + hash(cx, cy, 3) * 300;
  const kind = Math.floor(hash(cx, cy, 4) * 2);
  ctx.save();
  ctx.translate(px, py);
  if (kind === 0) {
    // 냉각 격납 포드: 둥근 캡슐 + 청록 코어 글로우.
    const rot = hash(cx, cy, 5) * Math.PI;
    ctx.rotate(rot);
    ctx.fillStyle = '#0a1720';
    ctx.strokeStyle = '#33586a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const pulse = 0.4 + 0.3 * Math.sin(ambient * 2 + cx + cy);
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#5fd6e6';
    ctx.fillStyle = `rgba(120,224,240,${0.3 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // 냉매 파일런: 어두운 기둥 + 세로 냉기 스트립.
    ctx.fillStyle = '#0b1a16';
    ctx.strokeStyle = '#2f5a4e';
    ctx.lineWidth = 2;
    ctx.fillRect(-16, -22, 32, 44);
    ctx.strokeRect(-16, -22, 32, 44);
    const pulse = 0.5 + 0.5 * Math.sin(ambient * 3 + cx);
    ctx.fillStyle = `rgba(120,224,200,${0.3 + pulse * 0.4})`;
    ctx.fillRect(-4, -18, 3, 36);
    ctx.fillRect(2, -18, 3, 36);
  }
  ctx.restore();
}
export function render(
  ctx: CanvasRenderingContext2D,
  g: Game,
  w: number,
  h: number,
  floor: HTMLImageElement | null,
  ambient: number,
) {
  const c = camera(g, w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#080d10';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(-c.x + (g.shake ? Math.sin(ambient * 90) * g.shake : 0), -c.y);
  const left = Math.max(0, Math.floor(c.x / 480) * 480),
    top = Math.max(0, Math.floor(c.y / 480) * 480);
  // 시즌3 냉각 격납 구역: 서리 낀 슬레이트 바닥 + 격납 그리드 + 성에 균열.
  for (let x = left; x < Math.min(WORLD.w, c.x + w + 480); x += 480)
    for (let y = top; y < Math.min(WORLD.h, c.y + h + 480); y += 480) {
      const cxi = x / 480,
        cyi = y / 480;
      ctx.fillStyle = '#16242c';
      ctx.fillRect(x, y, 480, 480);
      if (floor?.complete && floor.naturalWidth) {
        ctx.globalAlpha = 0.5;
        ctx.drawImage(floor, x, y, 480, 480);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#05121c70';
      ctx.fillRect(x, y, 480, 480);
      // 성에 낀 얼음 패치: 타일마다 결정적 위치에 반투명 냉기 얼룩.
      for (let s = 0; s < 2; s++) {
        const px = x + 60 + hash(cxi, cyi, 10 + s) * 360;
        const py = y + 60 + hash(cxi, cyi, 20 + s) * 360;
        const pr = 40 + hash(cxi, cyi, 30 + s) * 70;
        const ice = ctx.createRadialGradient(px, py, 0, px, py, pr);
        ice.addColorStop(0, 'rgba(150,214,232,0.09)');
        ice.addColorStop(1, 'rgba(150,214,232,0)');
        ctx.fillStyle = ice;
        ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      }
      // 격납 그리드: 타일을 4분할하는 기술 라인 + 중앙 잠금 표식.
      ctx.strokeStyle = '#5a86901c';
      ctx.strokeRect(x + 4, y + 4, 472, 472);
      ctx.strokeStyle = '#4a7a881a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 240, y + 30);
      ctx.lineTo(x + 240, y + 450);
      ctx.moveTo(x + 30, y + 240);
      ctx.lineTo(x + 450, y + 240);
      ctx.stroke();
      // 중앙 잠금 노드(냉기 링).
      const lock = 0.3 + 0.3 * Math.sin(ambient * 2 + cxi + cyi);
      ctx.strokeStyle = `rgba(120,216,232,${0.1 + lock * 0.1})`;
      ctx.beginPath();
      ctx.arc(x + 240, y + 240, 16, 0, Math.PI * 2);
      ctx.stroke();
      // 성에 균열: 타일마다 결정적으로 뻗는 금 간 얼음 선.
      ctx.strokeStyle = 'rgba(170,214,224,0.08)';
      ctx.lineWidth = 1;
      const ox = x + 100 + hash(cxi, cyi, 1) * 280;
      const oy = y + 100 + hash(cxi, cyi, 2) * 280;
      for (let k = 0; k < 3; k++) {
        const a = hash(cxi, cyi, 3 + k) * Math.PI * 2;
        const len = 50 + hash(cxi, cyi, 6 + k) * 90;
        const mx = ox + Math.cos(a) * len * 0.5;
        const my = oy + Math.sin(a) * len * 0.5 - 10;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.quadraticCurveTo(mx, my, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
        ctx.stroke();
      }
      if ((cxi + cyi) % 3 === 0) {
        ctx.strokeStyle = '#8fd8f01e';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 40, y + 40, 400, 400);
        ctx.font = 'bold 32px monospace';
        ctx.fillStyle = '#9fdce81c';
        ctx.fillText(
          'CRYO-BAY ' + String(Math.floor(x / 480) + 7).padStart(2, '0'),
          x + 80,
          y + 108,
        );
        ctx.font = '11px monospace';
        ctx.fillText('CONTAINMENT FIELD — LEVEL 3', x + 80, y + 130);
      }
      if (x % 960 === 0) {
        ctx.fillStyle = '#08181a';
        ctx.fillRect(x + 13, y + 22, 7, 160);
        ctx.fillStyle = '#6fd0d660';
        ctx.fillRect(x + 14, y + 23, 3, 156);
      }
      if (y % 960 === 0) {
        // 냉매 라인: 은은하게 흐르는 청록 스트립.
        ctx.fillStyle = '#123038';
        ctx.fillRect(x + 160, y + 8, 120, 5);
        ctx.fillStyle = `rgba(120,216,232,${0.3 + 0.2 * Math.sin(ambient * 2 + x * 0.01)})`;
        ctx.fillRect(x + 176, y + 9, 88, 3);
      }
    }
  // 정적 구조물: 화면에 걸치는 셀 범위만 그린다(장식·비충돌).
  for (
    let cx = Math.floor(c.x / 480) - 1;
    cx <= Math.floor((c.x + w) / 480) + 1;
    cx++
  )
    for (
      let cy = Math.floor(c.y / 480) - 1;
      cy <= Math.floor((c.y + h) / 480) + 1;
      cy++
    ) {
      if (cx < 0 || cy < 0 || cx * 480 > WORLD.w || cy * 480 > WORLD.h) continue;
      drawStructure(ctx, cx, cy, ambient);
    }
  ctx.strokeStyle = '#38525a';
  ctx.lineWidth = 35;
  ctx.strokeRect(-5, -5, WORLD.w + 10, WORLD.h + 10);
  ctx.strokeStyle = '#5fc8d850';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, WORLD.w - 36, WORLD.h - 36);
  // Small pools of emergency lighting belong to the deck; the player remains legible.
  for (let x = Math.floor(c.x / 960) * 960; x < c.x + w + 960; x += 960) {
    const y = Math.floor(g.y / 960) * 960;
    const glow = ctx.createRadialGradient(
      x + 220,
      y + 30,
      0,
      x + 220,
      y + 30,
      240,
    );
    glow.addColorStop(0, '#2e8a9819');
    glow.addColorStop(1, '#2e8a9800');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 30, y - 220, 500, 500);
  }
  for (const gem of g.gems) {
    ctx.save();
    ctx.translate(gem.x, gem.y);
    ctx.rotate(Math.PI / 4);
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#77e9c4';
    ctx.fillStyle = gem.value > 3 ? '#e8c5fc' : '#94ead0';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }
  // 성수/서리 장판: 바닥에 번지는 반투명 웅덩이(사라질수록 옅어짐). 서리는 청록빛+결정 링.
  for (const p of g.pools) {
    const fade = Math.min(1, p.t / 0.6);
    const frost = !!p.slow || !!p.chill;
    ctx.fillStyle = frost
      ? `rgba(143,216,240,${0.16 * fade})`
      : `rgba(127,200,230,${0.12 * fade})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = frost
      ? `rgba(190,238,255,${0.5 * fade})`
      : `rgba(150,214,240,${0.4 * fade})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.8 + 0.2 * Math.sin(ambient * 5 + p.x)), 0, Math.PI * 2);
    ctx.stroke();
    // 서리: 중심에서 뻗는 6방향 결정 침으로 냉기 표현.
    if (frost) {
      ctx.strokeStyle = `rgba(210,244,255,${0.35 * fade})`;
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + ambient * 0.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(a) * p.r * 0.7, p.y + Math.sin(a) * p.r * 0.7);
        ctx.stroke();
      }
    }
  }
  // 중력 우물: 안쪽으로 빨려드는 소용돌이 링.
  for (const wl of g.wells) {
    const fade = Math.min(1, wl.t / 0.5);
    const core = ctx.createRadialGradient(wl.x, wl.y, 0, wl.x, wl.y, wl.r);
    core.addColorStop(0, `rgba(60,30,90,${0.5 * fade})`);
    core.addColorStop(0.5, `rgba(120,90,180,${0.18 * fade})`);
    core.addColorStop(1, 'rgba(120,90,180,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(wl.x, wl.y, wl.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(200,160,240,${0.55 * fade})`;
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const rr = wl.r * (0.3 + 0.22 * k) * (0.9 + 0.1 * Math.sin(ambient * 6 - k));
      ctx.beginPath();
      ctx.arc(wl.x, wl.y, rr, ambient * 3 + k, ambient * 3 + k + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(230,210,255,${0.8 * fade})`;
    ctx.beginPath();
    ctx.arc(wl.x, wl.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 궤도 폭격: 착탄 예고 원(임박할수록 밝고 빠르게 수축) + 조준선.
  for (const st of g.strikes) {
    const prog = 1 - st.t / st.max; // 0→1
    const a = 0.4 + prog * 0.5;
    ctx.strokeStyle = `rgba(240,194,74,${a})`;
    ctx.lineWidth = 2 + prog * 2;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.stroke();
    // 수축하는 조준 원.
    ctx.strokeStyle = `rgba(255,220,120,${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r * (1 - prog), 0, Math.PI * 2);
    ctx.stroke();
    // 십자 조준선.
    ctx.beginPath();
    ctx.moveTo(st.x - st.r, st.y);
    ctx.lineTo(st.x + st.r, st.y);
    ctx.moveTo(st.x, st.y - st.r);
    ctx.lineTo(st.x, st.y + st.r);
    ctx.stroke();
  }
  // 레이저 랜스: 조준 방향으로 뻗는 지속 관통 빔(코어 + 글로우).
  if (g.weapons.laser && g.phase === 'playing') {
    const laser = g.weapons.laser;
    const len = 500 + laser * 55;
    const ex = g.x + Math.cos(g.angle) * len;
    const ey = g.y + Math.sin(g.angle) * len;
    const pulse = 0.7 + 0.3 * Math.sin(ambient * 40);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowBlur = 16;
    ctx.shadowColor = '#ff5f7a';
    ctx.strokeStyle = `rgba(255,120,150,${0.35 * pulse})`;
    ctx.lineWidth = (11 + laser * 2) * 2;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255,240,245,${0.9 * pulse})`;
    ctx.lineWidth = 3 + laser;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.restore();
  }
  // 자석 아이템: 회수하면 땅의 경험치를 전부 수집. U자 자석 모양.
  for (const mg of g.magnets) {
    const bob = Math.sin(ambient * 3 + mg.x) * 3;
    ctx.save();
    ctx.translate(mg.x, mg.y + bob);
    const pulse = 0.5 + 0.5 * Math.sin(ambient * 4 + mg.x);
    ctx.shadowBlur = 14 + pulse * 10;
    ctx.shadowColor = '#7fc8ff';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#5aa9e6';
    ctx.beginPath();
    ctx.arc(0, 0, 9, Math.PI, Math.PI * 2, true);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#e0e8ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-9, 5);
    ctx.moveTo(9, 0);
    ctx.lineTo(9, 5);
    ctx.stroke();
    ctx.restore();
  }
  for (const cr of g.crates) {
    // 보스 상자: 보라색 계열로 구별(효과는 일반 상자와 동일). 일반 상자: 금색.
    const col = cr.boss
      ? { glow: '#c79bff', body: '#7a52c0', lid: '#a382e0', edge: '#241040', mark: '235,220,255' }
      : { glow: '#ffd778', body: '#c9a24a', lid: '#e8c778', edge: '#3a2c10', mark: '255,240,190' };
    const bob = Math.sin(ambient * 3 + cr.x) * 3;
    ctx.save();
    ctx.translate(cr.x, cr.y + bob);
    ctx.fillStyle = '#0008';
    ctx.beginPath();
    ctx.ellipse(0, 16 - bob, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const pulse = 0.5 + 0.5 * Math.sin(ambient * 4 + cr.x);
    ctx.shadowBlur = 16 + pulse * 10;
    ctx.shadowColor = col.glow;
    ctx.fillStyle = col.body;
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = col.lid;
    ctx.fillRect(-14, -14, 28, 8);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = col.edge;
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -14, 28, 28);
    ctx.fillStyle = col.edge;
    ctx.fillRect(-3, -14, 6, 28);
    ctx.fillStyle = `rgba(${col.mark},${0.4 + pulse * 0.5})`;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cr.boss ? '★' : '✦', 0, 5);
    ctx.textAlign = 'left';
    ctx.restore();
  }
  // 힐팩: 초록 캡슐에 흰 십자. 먹으면 체력 50% 회복.
  for (const hp of g.healPacks) {
    const bob = Math.sin(ambient * 3 + hp.x) * 3;
    ctx.save();
    ctx.translate(hp.x, hp.y + bob);
    ctx.fillStyle = '#0008';
    ctx.beginPath();
    ctx.ellipse(0, 15 - bob, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const pulse = 0.5 + 0.5 * Math.sin(ambient * 4 + hp.x);
    ctx.shadowBlur = 14 + pulse * 10;
    ctx.shadowColor = '#6ee88a';
    ctx.fillStyle = '#e8f5ec';
    ctx.fillRect(-12, -12, 24, 24);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#3fae63';
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, -12, 24, 24);
    ctx.fillStyle = '#2fa858';
    ctx.fillRect(-2.5, -8, 5, 16);
    ctx.fillRect(-8, -2.5, 16, 5);
    ctx.restore();
  }
  // 설치된 지뢰: 무장 전엔 흐릿, 무장 후엔 붉게 깜빡인다.
  for (const m of g.mines) {
    const armed = m.arm <= 0;
    const blink = armed ? 0.5 + 0.5 * Math.sin(ambient * 8 + m.x) : 0.3;
    ctx.fillStyle = `rgba(224,104,122,${blink})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(224,104,122,${blink * 0.5})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 적 포격탄(붉은) / 한랭 폭격(파란): 착탄 예고 원 + 곡사로 떨어지는 탄.
  for (const s of g.shells) {
    const prog = 1 - s.t / s.max; // 0→1
    const p = Math.min(1, prog * 1.2);
    if (s.frost) {
      // 한랭 폭격: 파란 냉기 예고 원 + 임박 시 내부 채움.
      ctx.strokeStyle = `rgba(${110 - p * 40},${180 + p * 40},${230 + p * 20},${0.45 + p * 0.4})`;
      ctx.lineWidth = 2 + p * 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(90,170,240,${p * p * 0.3})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * prog, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = `rgba(${120 + p * 135},${120 - p * 90},${90 - p * 60},${0.5 + p * 0.4})`;
      ctx.lineWidth = 2 + p * 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(230,70,50,${p * p * 0.35})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * prog, 0, Math.PI * 2);
      ctx.fill();
    }
    // 떨어지는 탄(발사점 → 착탄점 보간 + 포물선 높이).
    const px = s.sx + (s.x - s.sx) * prog;
    const py = s.sy + (s.y - s.sy) * prog - Math.sin(prog * Math.PI) * 120;
    ctx.fillStyle = s.frost ? '#cfeeff' : '#ffd0a0';
    ctx.shadowBlur = 8;
    ctx.shadowColor = s.frost ? '#7fd0ff' : '#ff9a5c';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // 통과 불가 구조물: 바닥이 뚫린 균열 구멍(심연). 넘어갈 수 없다.
  for (const o of g.obstacles) {
    if (
      o.x < c.x - 80 ||
      o.x > c.x + w + 80 ||
      o.y < c.y - 80 ||
      o.y > c.y + h + 80
    )
      continue;
    const seed = o.x * 0.7 + o.y * 0.31;
    // 들쭉날쭉한 균열 테두리 경로(부서진 바닥 가장자리).
    const segs = 22;
    const rimPath = (scale: number) => {
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const jag = 0.8 + 0.2 * (0.5 + 0.5 * Math.sin(seed + i * 2.7));
        const rr = o.r * scale * jag;
        const px = o.x + Math.cos(a) * rr;
        const py = o.y + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    // 바깥으로 번진 부서진 바닥(밝은 파편 링).
    rimPath(1.14);
    ctx.fillStyle = '#0c151b';
    ctx.fill();
    // 구멍 내부: 중심으로 갈수록 새까만 심연.
    const pit = ctx.createRadialGradient(o.x, o.y, o.r * 0.15, o.x, o.y, o.r);
    pit.addColorStop(0, '#010306');
    pit.addColorStop(0.55, '#040a11');
    pit.addColorStop(1, '#0a1620');
    rimPath(1);
    ctx.fillStyle = pit;
    ctx.fill();
    // 깨진 가장자리 하이라이트(윗면 림).
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#42585f';
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(150,196,206,0.22)';
    ctx.stroke();
    // 바깥으로 뻗어나간 잔균열.
    ctx.strokeStyle = 'rgba(120,150,158,0.28)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      const a = seed + k * 1.7;
      ctx.beginPath();
      ctx.moveTo(o.x + Math.cos(a) * o.r * 1.0, o.y + Math.sin(a) * o.r * 1.0);
      ctx.lineTo(o.x + Math.cos(a) * o.r * 1.32, o.y + Math.sin(a) * o.r * 1.32);
      ctx.stroke();
    }
  }
  for (const e of g.enemies) {
    if (
      e.x < c.x - 60 ||
      e.x > c.x + w + 60 ||
      e.y < c.y - 60 ||
      e.y > c.y + h + 60
    )
      continue;
    ctx.save();
    ctx.translate(e.x, e.y);
    const a = Math.atan2(g.y - e.y, g.x - e.x);
    ctx.rotate(a);
    ctx.fillStyle = '#0008';
    ctx.beginPath();
    ctx.ellipse(0, 5, e.r + 5, e.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    let col = e.flash
      ? '#f5eed8'
      : [
          '#91a17a',
          '#bb826e',
          '#857e95',
          '#a95f57',
          '#c98fe0',
          '#e0d060',
          '#7fd0c0',
          '#a9d15f', // 7 분열체
          '#6fe0a8', // 8 치유
          '#e8823f', // 9 자폭충
          '#8fb4d6', // 10 방패병
          '#e0604a', // 11 광란 유도체
        ][e.type];
    // 보스는 특성별 색으로 구분(0 포격 · 1 돌진 · 2 소환 · 3 노바).
    if (e.type === 3 && !e.flash)
      col = ['#d98a4b', '#d95f57', '#a95fd0', '#4bc9c0'][e.variant ?? 0];
    ctx.strokeStyle = col;
    ctx.lineWidth = e.type === 3 ? 5 : 3;
    for (let k = -1; k <= 1; k += 2) {
      for (let j = 0; j < 3; j++) {
        const wobble = Math.sin(ambient * 10 + e.id + j) * 4;
        ctx.beginPath();
        ctx.moveTo(-e.r * 0.6 + j * e.r * 0.5, k * e.r * 0.4);
        ctx.lineTo(-e.r + j * e.r * 0.6 + wobble, k * (e.r + 5));
        ctx.lineTo(-e.r * 0.5 + j * e.r * 0.5, k * (e.r + 8));
        ctx.stroke();
      }
    }
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.r, e.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#273128';
    ctx.beginPath();
    ctx.ellipse(-e.r * 0.25, 0, e.r * 0.45, e.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = '#fb7f66';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffc29a';
    ctx.fillRect(e.r * 0.5, -5, 4, 3);
    ctx.fillRect(e.r * 0.5, 2, 4, 3);
    ctx.restore();
    if (e.type >= 2 && e.hp < e.maxHp) {
      ctx.fillStyle = '#1a181a';
      ctx.fillRect(e.x - e.r, e.y - e.r - 15, e.r * 2, 3);
      ctx.fillStyle = '#d8867e';
      ctx.fillRect(e.x - e.r, e.y - e.r - 15, (e.r * 2 * e.hp) / e.maxHp, 3);
    }
    if (e.type === 5) {
      // 점프형: 돌진 중엔 잔상 선, 돌진 직전엔 경고 링을 표시한다.
      if (e.dvx !== 0 || e.dvy !== 0) {
        ctx.strokeStyle = '#e0d06077';
        ctx.lineWidth = e.r;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(e.x - e.dvx * 0.035, e.y - e.dvy * 0.035);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();
      } else if (e.charge < 0.5) {
        const p = 0.5 + 0.5 * Math.sin(ambient * 30);
        ctx.strokeStyle = `rgba(224,208,96,${0.35 + p * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 7 + p * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // 치유 군체: 초록빛 회복 오라 + 십자 표식.
    if (e.type === 8) {
      const p = 0.4 + 0.3 * Math.sin(ambient * 4 + e.id);
      ctx.strokeStyle = `rgba(111,224,168,${p})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#d7ffe8';
      ctx.fillRect(e.x - 1, e.y - 5, 2, 10);
      ctx.fillRect(e.x - 5, e.y - 1, 10, 2);
    }
    // 자폭충: 붉은 도화선 경고 링(가까울수록 빠르게 깜빡).
    if (e.type === 9) {
      const near = Math.hypot(e.x - g.x, e.y - g.y) < 140;
      const p = 0.5 + 0.5 * Math.sin(ambient * (near ? 26 : 10) + e.id);
      ctx.strokeStyle = `rgba(232,130,63,${0.3 + p * 0.6})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 5 + p * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 방패병: 플레이어를 향한 정면에 두꺼운 금속 방패 호(차단 각과 동일한 ±57°).
    if (e.type === 10) {
      const face = Math.atan2(g.y - e.y, g.x - e.x);
      ctx.lineCap = 'round';
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#bcd4ee';
      ctx.strokeStyle = '#d3e2f4';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 7, face - 1.0, face + 1.0);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#5f80a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 11, face - 1.0, face + 1.0);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
    // 광란 유도체: 큼직한 붉은 광란 오라 + 십자 코어.
    if (e.type === 11) {
      const p = 0.4 + 0.3 * Math.sin(ambient * 3 + e.id);
      ctx.fillStyle = `rgba(224,96,74,${0.04 + p * 0.03})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 230, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(232,104,80,${0.28 + p * 0.24})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 230, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffb4a4';
      ctx.fillRect(e.x - 1, e.y - 6, 2, 12);
      ctx.fillRect(e.x - 6, e.y - 1, 12, 2);
    }
    // 광란 상태(가속) 표식: 붉은 외곽선.
    if (e.enrage && e.enrage > 0 && e.type !== 11) {
      ctx.strokeStyle = 'rgba(255,92,70,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const b of g.bullets) {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.r;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.017, b.y - b.vy * 0.017);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // 부메랑 십자가: 회전하는 십자 표식.
  for (const cx of g.crosses) {
    ctx.save();
    ctx.translate(cx.x, cx.y);
    ctx.rotate(cx.t * 14);
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#f0d98a';
    ctx.fillStyle = '#f0d98a';
    ctx.fillRect(-3, -cx.r, 6, cx.r * 2);
    ctx.fillRect(-cx.r, -3, cx.r * 2, 6);
    ctx.restore();
    ctx.shadowBlur = 0;
  }
  if (g.weapons.orbit) {
    ctx.strokeStyle = '#89ceae20';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 83, 0, Math.PI * 2);
    ctx.stroke();
    for (const p of g.blades()) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a + Math.PI / 2);
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#98f9c9';
      ctx.fillStyle = '#adebd2';
      ctx.fillRect(-4, -15, 8, 30);
      ctx.fillStyle = '#304d45';
      ctx.fillRect(-2, -6, 4, 12);
      ctx.restore();
    }
  }
  if (g.weapons.drone) {
    const p = g.dronePosition();
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ambient * 1.2);
    ctx.strokeStyle = '#9a8bc4';
    ctx.lineWidth = 3;
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.fillStyle = '#d6c8ff';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  // 궤도 위성포: 플레이어 주위를 공전하는 위성 본체.
  if (g.weapons.satellite) {
    const lvl = g.wlv(g.weapons.satellite);
    const count = 1 + Math.floor(lvl / 2);
    for (let i = 0; i < count; i++) {
      const a = g.time * 1.6 + (i * Math.PI * 2) / count;
      const sx = g.x + Math.cos(a) * 74;
      const sy = g.y + Math.sin(a) * 74;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a);
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#b9a6ff';
      ctx.fillStyle = '#cfc2ff';
      ctx.fillRect(-5, -3, 10, 6);
      ctx.fillStyle = '#7a68c0';
      ctx.fillRect(-8, -1.5, 3, 3);
      ctx.fillRect(5, -1.5, 3, 3);
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }
  // 반사 방벽: 전개(활성) 중일 때만 회전 방벽 링을 표시.
  if (g.weapons.barrier && g.barrierT > 0) {
    const lvl = g.wlv(g.weapons.barrier);
    const br = (90 + lvl * 14) * g.area;
    const p = Math.min(1, g.barrierT / 0.8);
    ctx.save();
    ctx.strokeStyle = `rgba(242,122,154,${0.35 + p * 0.4})`;
    ctx.lineWidth = 4;
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#f27a9a';
    ctx.beginPath();
    ctx.arc(g.x, g.y, br, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255,190,210,${0.4 * p})`;
    ctx.lineWidth = 2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + g.time * 4;
      ctx.beginPath();
      ctx.arc(g.x, g.y, br, a, a + 0.28);
      ctx.stroke();
    }
    ctx.restore();
  }
  // 마늘 오라: 몸 주위 반경의 반투명 원(레벨에 따라 확장).
  if (g.weapons.garlic) {
    const gr = (74 + g.weapons.garlic * 12) * g.area;
    const pulse = 0.5 + 0.5 * Math.sin(ambient * 4);
    ctx.fillStyle = `rgba(223,230,200,${0.06 + pulse * 0.04})`;
    ctx.beginPath();
    ctx.arc(g.x, g.y, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(223,230,200,${0.18 + pulse * 0.12})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(g.x, g.y, gr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.angle);
  if (g.invuln > 0 && Math.floor(ambient * 18) % 2 === 0) ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#0009';
  ctx.beginPath();
  ctx.ellipse(-1, 4, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#526b63';
  ctx.fillRect(-15, -9, 10, 18);
  ctx.fillStyle = '#c8d4bf';
  ctx.beginPath();
  ctx.ellipse(-1, 0, 13, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8caaa0';
  ctx.fillRect(-2, -17, 9, 8);
  ctx.fillRect(-2, 9, 9, 8);
  ctx.fillStyle = '#334944';
  ctx.fillRect(2, -8, 11, 16);
  ctx.fillStyle = '#a2efdc';
  ctx.shadowBlur = 8;
  ctx.shadowColor = '#8affd0';
  ctx.fillRect(9, -6, 4, 12);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#667e72';
  ctx.fillRect(8, 5, 24, 6);
  ctx.fillStyle = '#d9e4cb';
  ctx.fillRect(30, 5, 5, 6);
  if (g.phase === 'playing' && g.cooldowns.rifle > 0.16 / g.rate) {
    ctx.fillStyle = '#fff0b5';
    ctx.beginPath();
    ctx.moveTo(36, 3);
    ctx.lineTo(49, 8);
    ctx.lineTo(36, 13);
    ctx.fill();
  }
  ctx.restore();
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.r, p.r);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  const vignette = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.18,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.65,
  );
  vignette.addColorStop(0, '#02070800');
  vignette.addColorStop(0.7, '#02070855');
  vignette.addColorStop(1, '#020708dd');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  if (g.invuln > 0.45 && g.phase === 'playing') {
    ctx.fillStyle = '#d8483620';
    ctx.fillRect(0, 0, w, h);
  }
  // 부활 플래시: 되살아난 순간 초록빛으로 화면을 번쩍여 확실히 알린다.
  if (g.reviveFlash > 0) {
    ctx.fillStyle = `rgba(140,255,190,${Math.min(0.5, g.reviveFlash * 0.7)})`;
    ctx.fillRect(0, 0, w, h);
  }
  // 한랭 폭격 감속 중: 화면 가장자리에 푸른 냉기 비네트.
  if (g.playerSlow > 0 && g.phase === 'playing') {
    const frostV = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.3,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.6,
    );
    frostV.addColorStop(0, '#5ab0ff00');
    frostV.addColorStop(1, '#5ab0ff33');
    ctx.fillStyle = frostV;
    ctx.fillRect(0, 0, w, h);
  }
}
