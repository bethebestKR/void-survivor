import { Game, WORLD } from './game';
export function camera(g: Game, w: number, h: number) {
  return { x: g.x - w / 2, y: g.y - h / 2 };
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
  for (let x = left; x < Math.min(WORLD.w, c.x + w + 480); x += 480)
    for (let y = top; y < Math.min(WORLD.h, c.y + h + 480); y += 480) {
      ctx.fillStyle = '#202c2e';
      ctx.fillRect(x, y, 480, 480);
      if (floor?.complete && floor.naturalWidth)
        ctx.drawImage(floor, x, y, 480, 480);
      ctx.fillStyle = '#040c1160';
      ctx.fillRect(x, y, 480, 480);
      ctx.strokeStyle = '#6b898015';
      ctx.strokeRect(x + 4, y + 4, 472, 472);
      if ((x / 480 + y / 480) % 3 === 0) {
        ctx.strokeStyle = '#b3b69d20';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 40, y + 40, 400, 400);
        ctx.font = 'bold 32px monospace';
        ctx.fillStyle = '#aec4b21a';
        ctx.fillText(
          'SECTOR ' + String(Math.floor(x / 480) + 7).padStart(2, '0'),
          x + 80,
          y + 108,
        );
        ctx.font = '11px monospace';
        ctx.fillText('EMERGENCY ACCESS — KEEP CLEAR', x + 80, y + 130);
      }
      if (x % 960 === 0) {
        ctx.fillStyle = '#071010';
        ctx.fillRect(x + 13, y + 22, 7, 160);
        ctx.fillStyle = '#75bda660';
        ctx.fillRect(x + 14, y + 23, 3, 156);
      }
      if (y % 960 === 0) {
        ctx.fillStyle = '#3d2422';
        ctx.fillRect(x + 160, y + 8, 120, 5);
        ctx.fillStyle = `rgba(234,94,76,${0.35 + 0.2 * Math.sin(ambient * 2)})`;
        ctx.fillRect(x + 176, y + 9, 88, 3);
      }
    }
  ctx.strokeStyle = '#405151';
  ctx.lineWidth = 35;
  ctx.strokeRect(-5, -5, WORLD.w + 10, WORLD.h + 10);
  ctx.strokeStyle = '#cc775850';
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
    glow.addColorStop(0, '#b7322819');
    glow.addColorStop(1, '#b7322800');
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
  // 성수 장판: 바닥에 번지는 반투명 웅덩이(사라질수록 옅어짐).
  for (const p of g.pools) {
    const fade = Math.min(1, p.t / 0.6);
    ctx.fillStyle = `rgba(127,200,230,${0.12 * fade})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(150,214,240,${0.4 * fade})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.8 + 0.2 * Math.sin(ambient * 5 + p.x)), 0, Math.PI * 2);
    ctx.stroke();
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
    const bob = Math.sin(ambient * 3 + cr.x) * 3;
    ctx.save();
    ctx.translate(cr.x, cr.y + bob);
    ctx.fillStyle = '#0008';
    ctx.beginPath();
    ctx.ellipse(0, 16 - bob, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const pulse = 0.5 + 0.5 * Math.sin(ambient * 4 + cr.x);
    ctx.shadowBlur = 16 + pulse * 10;
    ctx.shadowColor = '#ffd778';
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = '#e8c778';
    ctx.fillRect(-14, -14, 28, 8);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#3a2c10';
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -14, 28, 28);
    ctx.fillStyle = '#2a2008';
    ctx.fillRect(-3, -14, 6, 28);
    ctx.fillStyle = `rgba(255,240,190,${0.4 + pulse * 0.5})`;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✦', 0, 5);
    ctx.textAlign = 'left';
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
  // 적 포격탄: 착탄 원(가까울수록 붉게) + 곡사로 날아오는 포탄.
  for (const s of g.shells) {
    const prog = 1 - s.t / s.max; // 0→1
    const red = Math.min(1, prog * 1.2);
    ctx.strokeStyle = `rgba(${120 + red * 135},${120 - red * 90},${90 - red * 60},${0.5 + red * 0.4})`;
    ctx.lineWidth = 2 + red * 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.stroke();
    // 착탄 임박 시 내부를 붉게 채운다.
    ctx.fillStyle = `rgba(230,70,50,${red * red * 0.35})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * prog, 0, Math.PI * 2);
    ctx.fill();
    // 곡사 포탄(발사점 → 착탄점 보간 + 포물선 높이).
    const px = s.sx + (s.x - s.sx) * prog;
    const py = s.sy + (s.y - s.sy) * prog - Math.sin(prog * Math.PI) * 120;
    ctx.fillStyle = '#ffd0a0';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ff9a5c';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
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
  // 마늘 오라: 몸 주위 반경의 반투명 원(레벨에 따라 확장).
  if (g.weapons.garlic) {
    const gr = 74 + g.weapons.garlic * 12;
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
}
