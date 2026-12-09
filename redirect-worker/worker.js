// 옛 워커(sites-project)를 덮어씌우는 "서버 이전 안내" 페이지.
// 게임 본체는 새 워커(void-survivor)로 이전했으므로, 모든 요청에 안내 HTML을 반환한다.
const NEW_URL = 'https://void-survivor.vtr1844.workers.dev';

const HTML = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>VOID SURVIVOR — 서버 이전 안내</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; }
  body {
    font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
    background: radial-gradient(1200px 600px at 50% -10%, #0f2029 0%, #080d10 60%, #05090b 100%);
    color: #d6e8c5;
    display: flex; align-items: center; justify-content: center;
    min-height: 100dvh; padding: 24px; text-align: center;
  }
  .card {
    max-width: 460px; width: 100%;
    border: 1px solid #2c3f37; border-radius: 14px;
    background: #0d1614cc; backdrop-filter: blur(4px);
    padding: 40px 30px; box-shadow: 0 20px 60px #0009, 0 0 40px #5fc8a018;
  }
  .eyebrow {
    font: 11px ui-monospace, monospace; letter-spacing: 3px;
    color: #5fc8a0; text-transform: uppercase; margin-bottom: 14px;
  }
  h1 { font-size: 26px; line-height: 1.3; color: #eaf4e2; margin-bottom: 12px; letter-spacing: -0.5px; }
  h1 span { color: #8affd0; }
  p { font-size: 15px; line-height: 1.6; color: #9db0a8; margin-bottom: 26px; }
  a.btn {
    display: inline-flex; align-items: center; gap: 8px;
    background: #1f3a30; border: 1px solid #5fc8a0; color: #d6f0e0;
    text-decoration: none; font-weight: 700; font-size: 16px;
    padding: 15px 26px; border-radius: 8px;
    box-shadow: 0 0 22px #5fc8a033; transition: transform .12s, background .12s;
  }
  a.btn:hover { background: #275042; transform: translateY(-1px); }
  .url { margin-top: 18px; font: 12px ui-monospace, monospace; color: #6f8a7e; word-break: break-all; }
  .count { margin-top: 22px; font-size: 12px; color: #7f978c; }
  .count b { color: #8affd0; }
</style>
</head>
<body>
  <div class="card">
    <div class="eyebrow">◈ VOID SURVIVOR</div>
    <h1>서버가 <span>새 주소</span>로<br />이전했습니다</h1>
    <p>이 주소는 더 이상 업데이트되지 않습니다.<br />새 주소에서 <b>시즌 4</b>를 즐겨주세요.</p>
    <a class="btn" href="${NEW_URL}">새 서버로 이동 →</a>
    <div class="url">${NEW_URL}</div>
    <div class="count"><b id="n">8</b>초 후 자동으로 이동합니다.</div>
  </div>
  <script>
    var n = 8;
    var el = document.getElementById('n');
    var t = setInterval(function () {
      n -= 1;
      if (el) el.textContent = n;
      if (n <= 0) { clearInterval(t); location.replace('${NEW_URL}'); }
    }, 1000);
  </script>
</body>
</html>`;

export default {
  fetch() {
    return new Response(HTML, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        // 안내 페이지가 오래 캐시되지 않도록(추후 주소 변경 대비).
        'cache-control': 'public, max-age=300',
      },
    });
  },
};
