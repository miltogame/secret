// ===== script.js (토리의 비밀 일기 - GitHub Pages용 SPA) =====
const $ = (sel) => document.querySelector(sel);

/* 배포 경로 자동 감지 (ex. /secret) */
function detectBasePath() {
  try {
    const scripts = document.getElementsByTagName('script');
    const thisScript = scripts[scripts.length - 1];
    const url = new URL(thisScript.src);
    const p = url.pathname;
    const base = p.replace(/\/script\.js$/i, '');
    return base === '' ? '' : base;
  } catch {
    return '';
  }
}
const BASE = detectBasePath();

/* /secret 같은 BASE 제거 */
function stripBase(pathname) {
  if (!BASE) return pathname;
  return pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
}

/* 입력 정규화 */
function slugify(s) {
  return s.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\uAC00-\uD7A3\w\-]/g, '');
}

/* base64 decode */
function b64d(s) {
  return decodeURIComponent(escape(atob(s)));
}

/* ===== 스토리 & 단계들 ===== */
const LEVELS = [
  // 🎴 Cover
  {
    slug: "home",
    riddle: `
      <div class="logo">토리의 비밀 일기</div>
      <button class="start-btn" onclick="goTo('start')">시작하기</button>
    `,
  },

  // 1
  {
    slug: "start",
    riddle: `
      <p><strong>토리의 비밀 일기</strong></p>
      <p>아무도 읽지 말 것</p>
    `,
    answer_b64: "cmVhZA==", // read
    next: "p2",
  },

  // 2  (정답: peace)
  {
    slug: "p2",
    riddle: `
      <p>나는 사실 아주 오래전에 산속에 살던 호랑이였다.</p>
      <p>나는 나뭇잎 냄새를 좋아하는 평화주의자였지만,<br>
      인간들은 날 두려워했다.</p>
    `,
    answer_b64: "cGVhY2U=", // peace
    next: "p3",
  },

  // 3  (힌트: syndrome / 정답: alice)
  {
    slug: "p3",
    riddle: `
      <p>어느 날, 이상한 마법사 하나가 나타나서<br>
      “조금만 작아지면 인간들이 널 덜 무서워할 거야.”<br>
      라고 말하더니<br>
      정말 작게 만들어버렸다.</p>
      <p>너무 작게.</p>
      <p class="hint">힌트: syndrome</p>
    `,
    answer_b64: "YWxpY2U=", // alice
    next: "p4",
  },

  // 4  (정답: qja)
  {
    slug: "p4",
    riddle: `
      <p>사람들은 나를 귀여워한다.</p>
      <p>내가 귀엽다니.<br>
      나는 <strong>'호랑이'</strong>인데!</p>
    `,
    answer_b64: "cWph", // qja
    next: "p5",
  },

  // 5  (힌트: store / 정답: rmsrlsp)
  {
    slug: "p5",
    riddle: `
      <p>근기는 매일 고기를 먹는다.</p>
      <p>호랑이였을 때는 나도 근기처럼 하루에 <strong>'113kg'</strong>쯤은 먹었는데<br>
      지금은 참치캔 반 개로 만족해야 한다.</p>
      <p>고양이의 삶이란..</p>
      <p class="hint">힌트: store</p>
    `,
    answer_b64: "cm1zcmxzcA==", // rmsrlsp
    next: "p6",
  },

  // 6  (힌트: WT2I/10154 / 정답: thinking)
  {
    slug: "p6",
    riddle: `
      <p>이상하게도 보름달이 뜨는 날에는<br>
      내 안에서 뭔가가 깨어난다.</p>
      <p>발톱이 조금 더 날카로워지고,<br>
      꼬리가 스스로 흔들린다.</p>
      <p class="hint">힌트: WT2I/10154</p>
    `,
    answer_b64: "dGhpbmtpbmc=", // thinking
    next: "p7",
  },

  // 7  (정답: didhd)
  {
    slug: "p7",
    riddle: `
      <p>밀리가 장난칠 때마다<br>
      내 가슴속 어딘가가 으르렁거린다.<br>
      하지만 ‘야옹’밖에 할 수 없다.</p>
    `,
    answer_b64: "ZGlkaGQ=", // didhd
    next: "p8",
  },

  // 8  (정답: daily)
  {
    slug: "p8",
    riddle: `
      <p>그래도 뭐, 나쁘진 않다.<br>
      근기는 매일 내 머리를 쓰다듬고,<br>
      밀리는 장난을 친다.</p>
    `,
    answer_b64: "ZGFpbHk=", // daily
    next: "p9",
  },

  // 9  (힌트: you / 정답: ehrrl)
  {
    slug: "p9",
    riddle: `
      <p>산엔 없던 게 여기엔 있다.<br>
      다정하고 따뜻한 것들.</p>
      <p class="hint">힌트: you</p>
    `,
    answer_b64: "ZWhycmw=", // ehrrl
    next: "p10",
  },

  // 10 (힌트: 19200125 / 정답: stay)
  {
    slug: "p10",
    riddle: `
      <p>…굳이 다시 호랑이로 돌아갈 필요는 없을지도 모르겠다.</p>
      <p class="hint">힌트: 19200125</p>
    `,
    answer_b64: "c3RheQ==", // stay
    next: "end",
  },

  // END
  {
    slug: "end",
    riddle: `
      <h2>토리의 비밀일기 끝.</h2>
      <p>🐾</p>
    `,
  },
];

const LEVEL_MAP = Object.fromEntries(LEVELS.map(l => [l.slug, l]));

/* 경로 만들기 */
function pathFor(slug) {
  const clean = slug ? (slug.startsWith('/') ? slug : '/' + slug) : '/';
  return (BASE || '') + clean;
}

/* 라우팅 */
function goTo(slug) {
  history.pushState({}, '', pathFor(slug));
  render();
}

/* 현재 경로 → slug */
function findLevelByPath(pathname) {
  const rawPath = stripBase(decodeURIComponent(pathname));
  const slug = rawPath.replace(/^\/+/, '') || 'home'; // ✅ 기본 커버
  return LEVEL_MAP[slug] || LEVEL_MAP['home'];
}

/* 뷰 템플릿 */
function viewFor(level) {
  const formHtml = level.next
    ? `
      <form id="answer-form" autocomplete="off">
        <input id="answer" type="text" placeholder="정답 입력..." required />
        <button type="submit">확인</button>
      </form>`
    : `<p><a href="${pathFor('/home')}" onclick="event.preventDefault(); goTo('home');">처음으로</a></p>`;

  return `
    <section class="card">
      ${level.riddle}
      ${formHtml}
    </section>
  `;
}

/* 렌더 */
function render() {
  const level = findLevelByPath(location.pathname);
  $("#app").innerHTML = viewFor(level);

  const form = document.getElementById("answer-form");
  if (form && level.next) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("answer").value;
      const normalizedInput = slugify(input);
      const correct = slugify(b64d(level.answer_b64));
      if (normalizedInput === correct) {
        goTo(level.next);
      } else {
        form.classList.remove('shake');
        void form.offsetWidth; // reflow
        form.classList.add('shake');
      }
    });
  }
}

/* ✅ 첫 진입: 루트(/secret/)면 자동으로 home으로 이동 */
window.addEventListener("DOMContentLoaded", () => {
  const raw = stripBase(location.pathname).replace(/^\/+/, '');
  if (!raw) goTo('home');
  render();
});

window.addEventListener("popstate", render);
