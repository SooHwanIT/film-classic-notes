/* 영화 속 클래식 — 기말 키워드 노트 (화면 로직) */
(function () {
  "use strict";
  const W = window;
  const EXAM = W.EXAM, ERAS = W.ERAS, COMPOSERS = W.COMPOSERS, PEOPLE = W.PEOPLE, KEYWORDS = W.KEYWORDS,
    WORKS = W.WORKS, ALIASES = W.ALIASES, COMPARE = W.COMPARE, TRAPS = W.TRAPS, TOPICS = W.TOPICS,
    ROUTE = W.STUDY_ROUTE, ESSAY = W.ESSAY;

  /* ───────── 도우미 ───────── */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = s => esc(s).replace(/==(.+?)==/g, "<mark>$1</mark>").replace(/\{\{(.+?)\}\}/g, '<span class="k">$1</span>').replace(/\n/g, "<br>");
  const strip = s => String(s == null ? "" : s).replace(/==|\{\{|\}\}/g, "");
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pad = n => String(n).padStart(2, "0");
  const mmss = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
  const norm = s => String(s || "").toLowerCase().replace(/[\s·\-‘’'"“”.,()\[\]{}~!?/]/g, "");
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const dayOff = k => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() - k); };
  const whenStr = ts => { const t = ymd(new Date(ts)); const d = new Date(ts); return (t === ymd() ? "오늘" : t === ymd(dayOff(1)) ? "어제" : `${d.getMonth() + 1}/${d.getDate()}`) + " " + hm(ts); };
  const nowStr = () => { const d = new Date(); return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

  const LS = {
    ok: (() => { try { localStorage.setItem("ycl__t", "1"); localStorage.removeItem("ycl__t"); return true; } catch (e) { return false; } })(),
    get(k, d) { try { const v = localStorage.getItem("ycl_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("ycl_" + k, JSON.stringify(v)); } catch (e) { if (!LS.warned) { LS.warned = true; setTimeout(() => toast("⚠ 기록을 저장하지 못했어요 — 풀이 기록 탭에서 파일로 백업해 두세요"), 0); } } }
  };
  const S = {
    set: Object.assign({ night: false, cover: false, hl: true, font: 17, exam: "" }, LS.get("set", {})),
    star: LS.get("star", {}), memo: LS.get("memo", {}), wrong: LS.get("wrong", {}), done: LS.get("done", {}),
    tstat: LS.get("tstat", {}), hist: LS.get("hist", []), route: LS.get("route", {}), known: LS.get("known", {}),
    essay: LS.get("essay", ""),
    bm: LS.get("bm", {}), sess: LS.get("sess", null), mocksv: LS.get("mocksv", null), logs: LS.get("logs", []), days: LS.get("days", {}), cmem: LS.get("cmem", {}), req: LS.get("req", {})
  };
  const save = k => LS.set(k, S[k]);

  const ERA = {}; ERAS.forEach(e => { ERA[e.id] = e; });
  const COMP = {}, COMPN = {}; COMPOSERS.forEach(c => { COMP[c.id] = c; COMPN[c.n] = c; });
  const ERA_SHORT = { medieval: "중세", renaissance: "르네상스", baroque: "바로크", classical: "고전주의", romantic: "낭만주의", post: "포스트낭만", gen: "공통" };
  const KW_ERAS = ["medieval", "renaissance", "baroque", "classical", "romantic", "post", "gen"];
  const TOPIC_COLOR = { gen: "#7d7d7d", med: ERA.medieval.color, bar: ERA.baroque.color, cla: ERA.classical.color, rom: ERA.romantic.color, ope: "#d4813a", pos: ERA.post.color };
  const NAT_COLOR = { "이탈리아": "#2e8b57", "독일": "#4a4a4a", "오스트리아": "#c0392b", "프랑스": "#2c5ea8", "영국": "#7b3fa0", "폴란드": "#d35400", "헝가리": "#16a085", "체코": "#a77d00", "러시아": "#8e44ad", "노르웨이": "#2980b9" };
  const NAT_ORDER = ["이탈리아", "독일", "오스트리아", "프랑스", "영국", "폴란드", "헝가리", "체코", "러시아", "노르웨이"];
  const TYPE_NAME = { ox: "정오형(O/X)", short: "단답형", multi: "복수선다형", order: "순서 맞추기" };

  const eb = id => `<span class="eb" style="--c:${(ERA[id] || {}).color || "#7d7d7d"}">${ERA_SHORT[id] || esc(id)}</span>`;
  const tb = t => `<span class="eb" style="--c:${TOPIC_COLOR[t] || "#7d7d7d"}">${esc(TOPICS[t] || t)}</span>`;
  const natb = (n, cover) => `<span class="nat" style="--c:${NAT_COLOR[n] || "#777"}"><span class="${cover ? "kc" : ""}">${esc(n)}</span></span>`;
  const pagehead = (t, s) => `<div class="pagehead"><h1>${t}</h1>${s ? `<p class="subt">${s}</p>` : ""}</div>`;
  const qbtn = (go, t, s, extra) => `<button class="qbtn" data-go="${go}" ${extra || ""}><b>${t}</b><span>${s}</span></button>`;
  const starBtn = key => `<button class="starbtn ${S.star[key] ? "on" : ""}" data-star="${esc(key)}" title="별표 (중요 표시)" aria-label="별표">${S.star[key] ? "★" : "☆"}</button>`;
  const memoBox = key => `<details class="memo" ${S.memo[key] ? "open" : ""}><summary>✍ 내 메모</summary><textarea data-memo="${esc(key)}" placeholder="여기에 적은 내용은 이 브라우저에 저장돼요">${esc(S.memo[key] || "")}</textarea></details>`;
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", CHO_MAP = { "ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ" };
  const cho = s => { const c = s.trim().charCodeAt(0) - 0xac00; if (c < 0 || c > 11171) return "A·1"; const ch = CHO[Math.floor(c / 588)]; return CHO_MAP[ch] || ch; };
  const compText = c => strip([c.n, c.en, c.nat, c.birth || "", c.act || "", ERA_SHORT[c.era], ...c.aka, ...c.works, ...c.facts, c.trap || ""].join(" ")).toLowerCase();

  let toastT;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1700); }
  function jump(id) {
    setTimeout(() => {
      const el = document.getElementById(id); if (!el) return;
      if (el.tagName === "DETAILS") el.open = true;
      if (el.classList.contains("trap-card")) el.classList.add("open");
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("blink"); void el.offsetWidth; el.classList.add("blink");
      setTimeout(() => el.classList.remove("blink"), 2600);
    }, 30);
  }

  /* ───────── 문제 데이터 ───────── */
  const Q = {
    ox: W.OX.map((o, i) => ({ id: "ox:" + i, type: "ox", q: o[0], a: o[1], exp: o[2], t: o[3], eta: o[4] === 1, hl: o[4] === 2 })),
    short: W.SHORT.map((o, i) => ({ id: "short:" + i, type: "short", q: o[0], a: o[1], acc: o[2] || [], exp: o[3], t: o[4], eta: o[5] === 1, hl: o[5] === 2 })),
    multi: W.MULTI.map((o, i) => ({ id: "multi:" + i, type: "multi", q: o[0], opts: o[1], a: o[2], exp: o[3], t: o[4], eta: o[5] === 1, hl: o[5] === 2 })),
    order: W.ORDER.map((o, i) => ({ id: "order:" + i, type: "order", q: o.q, items: o.items }))
  };
  const QBYID = id => { const p = String(id).split(":"); return Q[p[0]] && Q[p[0]][+p[1]]; };
  function record(it, ok) {
    if (ok) { S.done[it.id] = 1; delete S.wrong[it.id]; }
    else S.wrong[it.id] = (S.wrong[it.id] || 0) + 1;
    if (it.t) { const ts = S.tstat[it.t] || [0, 0]; ts[1]++; if (ok) ts[0]++; S.tstat[it.t] = ts; }
    const dv = S.days[ymd()] || [0, 0]; dv[0]++; if (ok) dv[1]++; S.days[ymd()] = dv;
    save("done"); save("wrong"); save("tstat"); save("days");
  }
  function fixRight(it) { /* 틀림으로 기록한 것을 정답으로 고침 */
    delete S.wrong[it.id]; S.done[it.id] = 1;
    if (it.t && S.tstat[it.t]) S.tstat[it.t][0]++;
    const dv = S.days[ymd()]; if (dv) dv[1]++;
    save("done"); save("wrong"); save("tstat"); save("days");
  }
  const shortOk = (it, v) => !!norm(v) && [it.a].concat(it.acc).some(a => norm(a) === norm(v));
  function answerText(it) {
    if (it.type === "ox") return it.a ? "O" : "X";
    if (it.type === "short") return it.a;
    if (it.type === "multi") return it.a.map(j => it.opts[j]).join(", ");
    return it.items.slice().sort((a, b) => a[1] - b[1]).map(x => x[1] >= 100 ? `${x[0]}(${x[1]})` : x[0]).join(" → ");
  }
  /* ───────── 북마크 · 이어 풀기 · 풀이 기록 ───────── */
  const bmLabel = (on, sm) => on ? "🔖 북마크됨" : sm ? "🔖" : "🔖 북마크";
  const bmBtn = (id, sm) => `<button type="button" class="bmbtn${sm ? " sm" : ""}${S.bm[id] ? " on" : ""}" data-bm="${esc(id)}" title="북마크 — 찍었거나 헷갈린 문제를 표시해 두고 나중에 다시 보기" aria-pressed="${S.bm[id] ? "true" : "false"}">${bmLabel(!!S.bm[id], sm)}</button>`;
  const bmCount = () => Object.keys(S.bm).filter(QBYID).length;
  function toggleBm(id) {
    if (S.bm[id]) delete S.bm[id]; else S.bm[id] = Date.now();
    save("bm");
    const on = !!S.bm[id];
    $$("[data-bm]").filter(b => b.dataset.bm === id).forEach(b => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = bmLabel(on, b.classList.contains("sm")); });
    $$("[data-bmcount]").forEach(x => { x.textContent = bmCount() || ""; });
    toast(on ? "🔖 북마크했어요 — ‘문제 풀기 → 북마크’에서 다시 볼 수 있어요" : "북마크를 뺐어요");
  }
  function addLog(e) { e.at = Date.now(); S.logs.push(e); if (S.logs.length > 80) S.logs = S.logs.slice(-80); save("logs"); }
  function archiveSess() { /* 끝내지 않은 세션: 푼 만큼 풀이 기록에 남기고 지움 */
    const s = S.sess; if (!s) return;
    if (s.log && s.log.length) addLog({ kind: "q", title: s.title + (s.ids && s.i >= s.ids.length ? "" : " (중간까지)"), n: s.log.length, right: s.right || 0, items: s.log });
    S.sess = null; save("sess");
  }
  const mockResumeCard = () => {
    const m = S.mocksv, n = m.ox.length + m.sh.length + m.mu.length;
    return `<div class="resume"><span>📝 풀던 <b>${m.kind === "hl" ? "강조 단어 모의고사" : "모의고사"}</b>가 있어요 — ${Object.keys(m.a || {}).length} / ${n} 답함 · ⏱ ${mmss(m.el || 0)} <small>(${whenStr(m.at)} 저장)</small></span><span><button class="btn" data-resume="mock">이어서 풀기 ▶</button><button class="btn ghost" data-resume-drop="mock">버리기</button></span></div>`;
  };
  function resumeCard(withMock) {
    let h = "";
    const s = S.sess;
    if (s && s.ids && s.i >= s.ids.length) archiveSess(); /* 다 풀고 결과만 안 본 경우 */
    else if (s && s.ids) h += `<div class="resume"><span>📌 풀던 문제가 있어요 — <b>${esc(s.title)}</b> · ${s.i} / ${s.ids.length} 풀었음 · 맞힘 ${s.right} <small>(${whenStr(s.at)} 저장)</small></span><span><button class="btn" data-resume="sess">이어서 풀기 ▶</button><button class="btn ghost" data-resume-drop="sess">그만두기</button></span></div>`;
    if (withMock && S.mocksv) h += mockResumeCard();
    return h;
  }
  const reviewInner = it => `<p class="rq">${bmBtn(it.id, true)}<span class="tag">${TYPE_NAME[it.type]}</span> ${esc(it.q)}</p>${it.type === "multi" ? `<p class="small muted">보기: ${esc(it.opts.join(" / "))}</p>` : ""}<p class="ansline">정답: <span class="okc kc">${esc(answerText(it))}</span></p>${it.exp ? `<div class="exp">${fmt(it.exp)}</div>` : ""}`;
  const comment = pct => pct >= 90 ? "완벽해요! 이대로만 가면 A+ 👏" : pct >= 75 ? "좋아요! 틀린 문제만 다시 보면 돼요." : pct >= 55 ? "절반은 넘었어요. 오답노트를 꼭 한 번 더 돌려 보세요." : "아직 괜찮아요. 노트를 한 번 더 읽고 다시 도전해요!";

  /* ───────── 탭 · 이동 ───────── */
  const TABS = [
    ["home", "홈", "#ffd86b", "🏠"], ["review", "Review 따라가기", "#b8c4ff", "📋"], ["eras", "시대 노트", "#ffbf8a", "📜"], ["composers", "음악가 노트", "#ffa3bd", "🎻"], ["map", "음악가 맵", "#f8ade0", "🗺️"],
    ["nations", "나라·출생순", "#dcb8ff", "🌍"], ["keywords", "키워드 일람", "#bcc6ff", "🔑"], ["compare", "비교·함정", "#a3d8ff", "⚖️"],
    ["eta", "에타 기출", "#94e2d5", "💬"], ["quiz", "문제 풀기", "#abe5a3", "✏️"], ["flash", "플래시카드", "#dcee93", "🃏"], ["play", "자동 카드", "#c9b6ff", "▶"], ["essay", "서술형(참고)", "#ffcfae", "🖋️"]
  ];
  /* 홈 첫 줄 안내 (누르면 다른 공부 팁) */
  const CHEERS = ["오늘도 한 곡씩 외워 볼까요? ♪", "가리개를 켜고 빨간 글씨 맞히기, 어때요?", "헷갈리는 건 ★ 눌러 두면 나중에 모아 볼 수 있어요!", "자동 카드 틀어 두고 누워서 들어도 공부예요 🎧", "나라부터 잡으면 작곡가가 쉽게 외워져요 🌍", "조금씩 자주 보는 게 제일 오래 남아요 ✨", "틀린 문제는 오답노트에 모여 있어요. 한 번 더 풀어 봐요!", "듣고 맞히기로 귀도 같이 공부해요 🎶"];
  const greet = () => { const h = new Date().getHours(); return h < 5 ? "늦게까지 공부하네요!" : h < 11 ? "좋은 아침이에요!" : h < 18 ? "안녕하세요!" : "오늘도 수고했어요!"; };
  let cheerI = Math.floor(Math.random() * CHEERS.length);
  const cheerHtml = () => { const d = dday(); return `<div class="cheer" role="button" tabindex="0" title="눌러서 다른 팁 보기"><p class="cheer-b"><b>${greet()}</b> ${d && /^D-\d/.test(d) ? `시험까지 <span class="cheer-d">${d}</span> · ` : ""}<span class="cheer-t">${CHEERS[cheerI]}</span></p></div>`; };
  const R = {};
  let cur = "home", keyH = null, mockTimer = null;

  function renderTabs() {
    const wn = Object.keys(S.wrong).length;
    $("#tabs").innerHTML = TABS.map(([id, name, color, ic]) => `<a href="#${id}" class="tab ${id === cur ? "on" : ""}" style="--c:${color}"><i class="ti" aria-hidden="true">${ic}</i>${name}${id === "quiz" && wn ? ` <i class="dot" title="오답노트">${wn}</i>` : ""}</a>`).join("");
  }
  function route() {
    const h = decodeURIComponent(location.hash.replace(/^#/, "")) || "home";
    const parts = h.split("/");
    cur = R[parts[0]] ? parts[0] : "home";
    keyH = null;
    if (PV) playStop(true);
    AP.leave();
    mapFsExit = null;
    if (cur !== "map" && document.body.classList.contains("mapfull")) { document.body.classList.remove("mapfull"); fsExit(); }
    if (mockTimer) { clearInterval(mockTimer); mockTimer = null; }
    renderTabs();
    window.scrollTo(0, 0);
    R[cur]($("#page"), parts[1], parts[2]);
    AP.sync();
    document.title = `${TABS.find(t => t[0] === cur)[1]} · 영화 속 클래식 기말 노트`;
  }
  function go(h) { if (location.hash.replace(/^#/, "") === h) route(); else location.hash = h; }

  /* ───────── 설정 ───────── */
  function dday() {
    const ex = S.set.exam || (EXAM.notice && EXAM.notice.date);
    if (!ex) return "";
    const d = new Date(ex + "T00:00:00"), t = new Date(); t.setHours(0, 0, 0, 0);
    const n = Math.round((d - t) / 86400000);
    return n > 0 ? `D-${n}` : n === 0 ? "D-day" : `D+${-n}`;
  }
  function applySet() {
    const b = document.body;
    b.classList.toggle("night", !!S.set.night);
    b.classList.toggle("cover", !!S.set.cover);
    b.classList.toggle("nohl", !S.set.hl);
    document.documentElement.style.setProperty("--fs", S.set.font + "px");
    $("#tCover").classList.toggle("on", !!S.set.cover);
    $("#tHl").classList.toggle("on", !!S.set.hl);
    $("#tNight").classList.toggle("on", !!S.set.night);
    $("#ddayBadge").textContent = dday() ? `시험 ${dday()}` : "";
  }
  function toggleSet(k) {
    S.set[k] = !S.set[k]; save("set");
    if (k === "cover") $$(".k.show, .kc.show").forEach(x => x.classList.remove("show"));
    applySet();
    const msg = { cover: S.set.cover ? "가리개 ON — 빨간 칸을 누르면 하나씩 보여요 (H)" : "가리개 OFF", hl: S.set.hl ? "형광펜 표시 ON" : "형광펜 표시 OFF", night: S.set.night ? "야간 모드" : "낮 모드" };
    toast(msg[k]);
    if (cur === "keywords" && k === "cover" && $("#kf")) drawKwFilters();
  }
  function toggleStar(key, btn) {
    if (S.star[key]) delete S.star[key]; else S.star[key] = 1;
    save("star");
    $$("[data-star]").filter(b => b.dataset.star === key).forEach(b => { b.classList.toggle("on", !!S.star[key]); b.textContent = S.star[key] ? "★" : "☆"; });
    toast(S.star[key] ? "별표 했어요 ★" : "별표를 뺐어요");
  }

  /* ═════════ 홈 ═════════ */
  R.home = p => {
    const tot = Q.ox.length + Q.short.length + Q.multi.length + Q.order.length;
    const done = Object.keys(S.done).filter(QBYID).length, wrongN = Object.keys(S.wrong).length, starN = Object.keys(S.star).length;
    const routeDone = ROUTE.filter((r, i) => S.route[i]).length;
    const maxT = Math.max(...EXAM.trends.map(t => t[1]));
    const fsum = EXAM.format.reduce((a, f) => a + f.n, 0), N = EXAM.notice;
    const etaN = t => Q[t].filter(q => q.eta).length;
    const routeGo = t => ({ ox: "quiz/ox", short: "quiz/short", multi: "quiz/multi", mock: "quiz/mock", wrong: "quiz/wrong" }[t] || t);
    const td = S.days[ymd()] || [0, 0], yd = S.days[ymd(dayOff(1))] || [0, 0], bmN = bmCount();
    p.innerHTML = `${pagehead("기말고사 한눈에 보기", "영화 속으로 들어간 클래식음악 (김상림 교수) · 에타 시험정보 캡처 16장 + 14주차 Review 노트 취합")}
    ${cheerHtml()}
    ${resumeCard(true)}
    <section class="card notice tape"><h2>📢 기말고사 공지 <small>교수님 공지 내용</small></h2>
      <div class="nrow"><span class="nbig">🗓 ${esc(N.when)}</span><span class="nbig">📍 ${esc(N.where)}</span><span class="nbig dd" id="ddayNotice">${dday()}</span></div>
      <p class="line">💺 ${fmt(N.seat)}</p>
      <ul class="rules">${N.rules.map(r => `<li>${fmt(r)}</li>`).join("")}</ul>
    </section>
    <div class="grid2">
      <section class="card"><h2>📝 시험 형식 <small>이번 공지 기준</small></h2>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>유형</th><th>문항</th></tr></thead><tbody>
        ${EXAM.format.map(f => `<tr><td><b>${esc(f.type)}</b><div class="small muted">${fmt(f.note)}</div></td><td><b>${f.n}</b></td></tr>`).join("")}
        <tr class="sum"><td>합계</td><td>${fsum}</td></tr></tbody></table></div>
        <p class="small">⚠ ${fmt(EXAM.formatNote)}</p><p class="small muted">${esc(EXAM.prev)}</p>
      </section>
      <section class="sticky"><h2>📌 시험 범위</h2><ul>${EXAM.range.map(r => `<li>${fmt(r)}</li>`).join("")}</ul><p class="warn">⚠ ${fmt(EXAM.warn)}</p></section>
    </div>
    <section class="card"><h2>🚀 바로 시작</h2><div class="quick" style="margin:0">
      ${qbtn("review", "📋 Review 따라가기", "교수님 Review PPT 순서대로 · 시대 구분 → 특징 → 음악가 · 확인 문제")}
      ${qbtn("play", "▶ 자동 넘김 카드", "태블릿에 틀어 놓기 · 나라별 · 태어난 순 · 노래와 함께")}
      ${qbtn("quiz/song", "🎬 필수 23곡 → 작곡가", "곡·영화 보고 작곡가 고르기 · 유튜브로 듣기")}
      ${qbtn("quiz/song/listen", "🎧 필수곡 듣고 맞히기", "음원을 듣고 곡·작곡가 고르기 · 이어 듣기")}
      ${qbtn("quiz/region", "🗺 작곡가 나라 맞히기", "유럽 지도에서 나라 누르기 · 필수 17명 / 전체 33명")}
      ${qbtn("quiz/mock", "실전 모의고사", "공지 형식 그대로 · 정오형 33 · 단답형 5 · 복수선다형 4")}
      ${qbtn("quiz/mock/hl", "강조 단어 모의고사", "강의자료 색깔 글씨로 만든 문제 · 33 · 5 · 4")}
      ${qbtn("quiz/ox/eta", "에타 기출 정오형", `${etaN("ox")}문제 · 원문 그대로`)}
      ${qbtn("quiz/ox/hl", "강의자료 강조 정오형", `${Q.ox.filter(q => q.hl).length}문제 중 33문제 · 함정 위주`)}
      ${qbtn("quiz/short", "단답형 연습", `${Q.short.length}문제 · 용어를 정확한 글자로`)}
      ${qbtn("quiz/short/eta", "에타 단답형", "네우마 · 평균율 · 카스트라토 · 벨칸토")}
      ${qbtn("quiz/short/hl", "강의자료 강조 단답형", `${Q.short.filter(q => q.hl).length}문제 · 인물 · 용어 · 장소`)}
      ${qbtn("quiz/multi/eta", "에타 복수선다형", "모두 고르기 · 부분점수 없음 대비")}
      ${qbtn("map//full", "🗺 음악가 맵", "시대별 페이지 · 태어난 순 · 화면 가득")}
      ${qbtn("nations", "나라·출생순", "이탈리아 출신 · 파리 활동 · 출생 순서")}
      ${qbtn("keywords/terms", "가리개로 키워드 외우기", "빨간 칸을 누르면 정답", 'data-cover="1"')}
      ${qbtn("flash/nat", "국적 맞히기 카드", `${COMPOSERS.length}명 · 알아요/몰라요`)}
      ${qbtn("compare/traps", "함정 모음", `헷갈리는 것 ${TRAPS.length}개`)}
      ${qbtn("quiz/wrong", "오답노트", wrongN ? `${wrongN}문제 남음` : "아직 비어 있어요")}
      ${qbtn("quiz/bm", "🔖 북마크한 문제", bmN ? `${bmN}문제 · 찍었거나 헷갈린 문제` : "풀다가 B 키로 표시")}
      ${qbtn("quiz/log", "풀이 기록", td[0] ? `오늘 ${td[0]}문제 풀었어요` : "날짜별로 푼 문제 다시 보기")}
    </div></section>
    <section class="card"><h2>🔥 에타 기출 빈도 <small>누르면 관련 노트로 이동</small></h2>
      <div class="bars">${EXAM.trends.map(t => `<button class="barrow" data-go="${t[2]}"><span>${esc(t[0])}</span><span class="bt"><i style="width:${t[1] / maxT * 100}%"></i></span><span class="bn">${t[1]}회</span></button>`).join("")}</div>
      <p class="small muted">숫자 = 에타 시험정보 캡처 16장에서 같은 내용이 언급된 횟수(대략). 여러 학기에 걸쳐 반복된 문제일수록 다시 나올 확률이 높아요.</p>
    </section>
    <div class="grid2">
      <section class="card"><h2>💡 공부 요령 <small>선배 후기 정리</small></h2><ul>${EXAM.tips.map(t => `<li>${fmt(t)}</li>`).join("")}</ul></section>
      <section class="card"><h2>📊 내 진도</h2>
        <div class="dday-row"><label>시험 날짜 <input type="date" id="examDate" value="${esc(S.set.exam || N.date)}"></label><span class="dday" id="ddayHome">${dday() || ""}</span></div>
        <div class="prog"><span>맞혀 본 문제</span><div class="pbar"><i style="width:${done / tot * 100}%"></i></div><span class="pgv">${done} / ${tot}</span></div>
        <div class="prog"><span>공부 순서</span><div class="pbar"><i style="width:${routeDone / ROUTE.length * 100}%"></i></div><span class="pgv">${routeDone} / ${ROUTE.length}</span></div>
        <p>❌ 오답노트 <b>${wrongN}</b>문제 · ★ 별표 <b>${starN}</b>개 · 📝 모의고사 <b>${S.hist.length}</b>회${S.hist.length ? ` (최근 ${S.hist[S.hist.length - 1].s}점)` : ""}</p>
        <p>📅 오늘 <b>${td[0]}</b>문제 (맞힘 ${td[1]}) · 어제 <b>${yd[0]}</b>문제 · 🔖 북마크 <b>${bmN}</b>개</p>
        <p class="small muted">기록은 이 브라우저에 자동 저장돼서 창을 닫거나 컴퓨터를 꺼도 남아요. <a href="#quiz/log">풀이 기록 · 백업</a></p>
      </section>
    </div>
    <section class="card"><h2>🧭 추천 공부 순서 <small>체크하면 저장돼요</small></h2>
      <ol class="route">${ROUTE.map((r, i) => `<li class="${S.route[i] ? "done" : ""}"><input type="checkbox" id="rt${i}" data-route="${i}" ${S.route[i] ? "checked" : ""}><label for="rt${i}"><span class="phase">${esc(r[0])}</span>${esc(r[1])}</label><a class="golink" href="#${routeGo(r[2])}">바로가기 →</a></li>`).join("")}</ol>
    </section>`;
    $("#examDate").addEventListener("change", e => { S.set.exam = e.target.value; save("set"); applySet(); $("#ddayHome").textContent = dday(); $("#ddayNotice").textContent = dday(); });
    p.querySelector(".route").addEventListener("change", e => {
      const c = e.target.closest("[data-route]"); if (!c) return;
      if (c.checked) S.route[c.dataset.route] = 1; else delete S.route[c.dataset.route];
      save("route"); c.closest("li").classList.toggle("done", c.checked);
    });
  };

  /* ═════════ 시대 노트 ═════════ */
  R.eras = (p, sub) => {
    p.innerHTML = `${pagehead("시대 노트", `순서: 중세 → 르네상스 → 바로크 → 고전주의 → 낭만주의 → 포스트낭만주의 &nbsp;<span class="k">“중 · 르 · 바 · 고 · 낭 · 포”</span>`)}
    <div class="eraline">${ERAS.map(e => `<button data-jump="era-${e.id}" style="--c:${e.color}"><b>${e.name.replace(" 음악", "")}</b><small>${esc(e.period)}</small></button>`).join("")}</div>
    ${ERAS.map(e => `<section class="card era" id="era-${e.id}" style="--c:${e.color}">
      <div class="era-head"><h2>${e.name}</h2><span class="period">${esc(e.period)}</span><span class="wk">${esc(e.weeks)}</span></div>
      <p class="line">📍 ${fmt(e.bounds)}</p><p class="line">🌍 ${fmt(e.mood)}</p>
      <h3>${esc(e.ftitle)}</h3><ol class="feat">${e.features.map(f => `<li>${fmt(f)}</li>`).join("")}</ol>
      <h3>꼭 알아둘 것</h3><ul class="pts">${e.points.map(f => `<li>${fmt(f)}</li>`).join("")}</ul>
      <div class="sticky pink">✏️ 암기 팁: ${fmt(e.tip)}</div>
      ${e.who.length ? `<div class="who"><b>이 시대 음악가</b> ${e.who.filter(id => COMP[id]).map(id => `<a class="chip" href="#composers/${id}">${COMP[id].n}</a>`).join("")}</div>` : ""}
      ${memoBox("era:" + e.id)}
    </section>`).join("")}`;
    if (sub) jump("era-" + sub);
  };

  const CS = { era: "all", nat: "all", mem: "all", sort: "birth", view: "card", star: false, q: "" };
  /* ═════════ 음악가 노트 · 음악가 맵 공통 데이터 ═════════ */
  const AT = W.ATLAS || { REG: {}, X: {}, PEOPLE: [], RELS: [], GROUPS: [], MOVES: [], IMG: {}, TYPES: {}, NAT_REG: {} };
  const ERA_ROWS = ["medieval", "baroque", "classical", "romantic", "post"];
  const NODES = [], NODE = {};
  COMPOSERS.forEach(c => { const x = AT.X[c.id] || {}; const n = { id: c.id, n: c.n, en: c.en, comp: 1, c, reg: AT.NAT_REG[c.nat] || "de", era: c.era, y: c.y, one: x.fam || "", img: AT.IMG[c.id], listen: x.listen || [] }; NODES.push(n); NODE[c.id] = n; });
  /* 맵에는 외워야 할 강의 음악가만 — 주변 인물(니체 · 코지마 · 괴테 등)은 넣지 않음. 다시 넣으려면 SHOW_PEOPLE = true */
  const SHOW_PEOPLE = false;
  const PNODE = {};   // 주변 인물 — 음악가 노트 카드의 관계 목록에서만 씀
  AT.PEOPLE.forEach(p => { if (NODE[p.id] || PNODE[p.id]) return; const n = Object.assign({ comp: 0, img: AT.IMG[p.id], listen: [] }, p); PNODE[p.id] = n; if (SHOW_PEOPLE) { NODES.push(n); NODE[p.id] = n; } });
  const anyNode = id => NODE[id] || PNODE[id];
  /* 같은 해에 태어난 사람은 생일(월일) 순 — 헨델(2.23) → 바흐(3.21), 쇼팽(3.1) → 슈만(6.8), 바그너(5.22) → 베르디(10.10) */
  const BORN_MD = { handel: 223, bach: 321, scarlatti: 1026, corelli: 217, cristofori: 504, cpebach: 308, gluck: 702, beaumarchais: 124, haydn: 331, schubert: 131, donizetti: 1129, heine: 1213, chopin: 301, schumann: 608, wagner: 522, verdi: 1010, offenbach: 620, clara: 913, moreschi: 1111, puccini: 1222, stravinsky: 617, kodaly: 1216 };
  const bkey = (id, y) => y * 10000 + (BORN_MD[id] || 0);
  const byBirth = (a, b) => bkey(a.id, a.y[0]) - bkey(b.id, b.y[0]) || (b.comp || 0) - (a.comp || 0);
  /* 강의 음악가 출생 순번 (시대 → 태어난 순) */
  const ORD = {};
  NODES.filter(n => n.comp).sort((a, b) => ERA_ROWS.indexOf(a.era) - ERA_ROWS.indexOf(b.era) || byBirth(a, b)).forEach((n, i) => { ORD[n.id] = i + 1; });
  const RELS = AT.RELS.filter(r => NODE[r[0]] && NODE[r[1]]);
  const relsOf = id => RELS.filter(r => r[0] === id || r[1] === id);                 // 맵: 강의 음악가끼리만
  const RELS_ALL = AT.RELS.filter(r => anyNode(r[0]) && anyNode(r[1]));
  const relsAllOf = id => RELS_ALL.filter(r => r[0] === id || r[1] === id);         // 음악가 노트 카드: 주변 인물 포함
  const movesOf = id => AT.MOVES.filter(m => m[0] === id && AT.REG[m[1]]);
  const regColor = n => (AT.REG[n.reg] || {}).c || "#777";
  const regName = n => (AT.REG[n.reg] || {}).n || "";
  const eraColor = e => (ERA[e] || {}).color || "#888";
  const yrs = n => n.ys || `${n.y[0]}–${n.y[1] == null ? "" : n.y[1]}`;
  const age = n => (n.y[1] ? n.y[1] - n.y[0] : null);
  const ini = n => n.n.replace(/[^가-힣A-Za-z]/g, "").slice(0, 2);
  const ava = (n, cls) => `<span class="ava ${cls || ""}" style="--rc:${regColor(n)};--ec:${eraColor(n.era)}">${n.img ? `<img src="${esc(n.img)}" alt="${esc(n.n)} 초상" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<b>${esc(ini(n))}</b></span>`;
  const unq = a => String(a).replace(/^["'“]+|["'”]+$/g, "");
  const jo = (w, p) => { const ch = w.charCodeAt(w.length - 1); const bat = ch >= 0xAC00 && ch <= 0xD7A3 && (ch - 0xAC00) % 28 !== 0; return w + (bat ? p[0] : p[1]); };
  const ytUrl = q => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
  const listenRow = l => `<li><span class="lt">${esc(l[0])}${l[2] ? ' <small class="muted">자료 외</small>' : ""}</span><a class="ytb" href="${ytUrl(l[1])}" target="_blank" rel="noopener">▶ 유튜브에서 듣기</a></li>`;
  /* 이름이 다른 낱말 속에 섞이지 않게 (몬테‘베르디’, 솔‘리스트’ 등) */
  const COMP_RE = { verdi: /(?<!몬테)베르디/, liszt: /(?<!솔)리스트(?!마니아)/, rstrauss: /R\.\s?슈트라우스|리하르트 슈트라우스/, strauss2: /요한 슈트라우스/, clara: /클라라/, bach: /(?<!C\.P\.E\. )바흐/ };
  const compRe = c => COMP_RE[c.id] || new RegExp(c.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const compItems = c => { const re = compRe(c); return ["ox", "short", "multi"].flatMap(t => Q[t].filter(q => re.test([q.q, q.exp || "", q.opts ? q.opts.join(" ") : "", typeof q.a === "string" ? q.a : ""].join(" ")))); };
  const memLv = id => (S.cmem[id] || {}).lv || 0;
  const memDots = lv => `<span class="mdots" title="외움 단계 ${lv}/3">${[1, 2, 3].map(i => `<i class="${i <= lv ? "on" : ""}"></i>`).join("")}</span>`;
  const OTHER_ROLE = { teach: ["제자", "스승"], patron: ["후원받음", "후원자"], promo: ["소개받음", "소개해 준 사람"], infl: ["영향을 받음", "영향을 줌"] };
  const roleOf = (r, id) => { const t = AT.TYPES[r[2]] || {}, ro = OTHER_ROLE[r[2]]; return ro ? ro[r[0] === id ? 0 : 1] : (t.n || r[2]); };
  function relRows(id, asButton) {
    const rs = asButton ? relsOf(id) : relsAllOf(id);
    if (!rs.length) return `<p class="muted small">${asButton ? "다른 강의 음악가와 이어진 관계가 없어요." : "강의자료에 나온 관계가 없어요."}</p>`;
    return `<ul class="rlist">${rs.map(r => {
      const o = anyNode(r[0] === id ? r[1] : r[0]), t = AT.TYPES[r[2]] || {};
      const inner = `${ava(o, "sm")}<span><b>${esc(o.n)}</b> <span class="rtype" style="--c:${t.c}">${esc(roleOf(r, id))}</span><br><small>${esc(r[3])}</small></span>`;
      return `<li>${asButton ? `<button class="rl" data-msel="${o.id}">${inner}</button>` : o.comp ? `<a class="rl" href="#composers/${o.id}">${inner}</a>` : NODE[o.id] ? `<a class="rl" href="#map/${o.id}">${inner}</a>` : `<div class="rl">${inner}</div>`}</li>`;
    }).join("")}</ul>`;
  }
  const moveRows = id => { const mv = movesOf(id); return mv.length ? `<ul class="mvl">${mv.map(m => `<li>${m[3] === "from" ? `${esc(AT.REG[m[1]].n)}에서 출발 →` : `→ ${esc(AT.REG[m[1]].n)}`} <span class="kc">${esc(m[2])}</span></li>`).join("")}</ul>` : ""; };

  /* ═════════ 음악가 노트 ═════════ */
  R.composers = (p, sub) => {
    if (sub && COMP[sub]) { renderComposer(p, COMP[sub]); return; }
    const nats = NAT_ORDER.filter(n => COMPOSERS.some(c => c.nat === n));
    const chip = (k, v, l) => `<button class="chip ${CS[k] === v ? "on" : ""}" data-cf="${k}" data-v="${esc(v)}">${l}</button>`;
    const memN = COMPOSERS.filter(c => memLv(c.id) >= 3).length;
    p.innerHTML = `${pagehead("음악가 노트", "카드를 누르면 <b>음악가 한 명씩</b> 자세히 보고, 가리고 외우고, 대표곡을 들어볼 수 있어요 · ★ = 에타 출제 빈도")}
    <div class="cbar">
      <div class="cbar-l"><b>외움 완료 ${memN} / ${COMPOSERS.length}</b><span class="muted small">‘혼자 외우기’ 결과에 따라 ${memDots(1)} → ${memDots(3)} 로 채워져요 (●●● = 외움 완료)</span></div>
      <a class="btn" href="#map">🗺 음악가 맵에서 관계로 보기</a>
    </div>
    <div class="filters" id="cf">
      <div class="frow"><span class="fl">시대</span>${chip("era", "all", "전체")}${["baroque", "classical", "romantic", "post"].map(e => chip("era", e, ERA_SHORT[e])).join("")}</div>
      <div class="frow"><span class="fl">국적</span>${chip("nat", "all", "전체")}${nats.map(n => chip("nat", n, n)).join("")}</div>
      <div class="frow"><span class="fl">외움</span>${chip("mem", "all", "전체")}${chip("mem", "todo", "아직 덜 외움")}${chip("mem", "done", "외움 완료 ●●●")}</div>
      <div class="frow"><span class="fl">정렬</span>${chip("sort", "birth", "출생순")}${chip("sort", "freq", "출제 빈도순")}${chip("sort", "name", "가나다순")}
        <span class="fl" style="margin-left:8px">보기</span>${chip("view", "card", "카드")}${chip("view", "table", "한눈에 표")}
        <button class="chip ${CS.star ? "on" : ""}" data-cf="star">★ 별표만</button></div>
      <div class="frow"><input class="finput" id="cq" placeholder="이 안에서 찾기 (예: 파리, 독신, 오페라, 가난)" value="${esc(CS.q)}"><span class="muted small" id="ccount"></span></div>
    </div>
    <div id="clist"></div>
    <p class="small muted">사진: 위키백과 · 위키미디어 공용 (인터넷이 없으면 이니셜로 보여요) · 파헬벨은 확실한 초상화가 전해지지 않아요.</p>`;
    drawComposers();
    $("#cf").addEventListener("click", e => {
      const b = e.target.closest("[data-cf]"); if (!b) return;
      const k = b.dataset.cf;
      if (k === "star") CS.star = !CS.star; else CS[k] = b.dataset.v;
      $$("#cf [data-cf]").forEach(x => { const kk = x.dataset.cf; x.classList.toggle("on", kk === "star" ? CS.star : CS[kk] === x.dataset.v); });
      drawComposers();
    });
    $("#cq").addEventListener("input", e => { CS.q = e.target.value; drawComposers(); });
    const open = e => {
      if (e.target.closest("button, a, textarea, summary, input")) return;
      if (document.body.classList.contains("cover") && e.target.closest(".k, .kc")) return;
      const c = e.target.closest("[data-cgo]"); if (c) go("composers/" + c.dataset.cgo);
    };
    $("#clist").addEventListener("click", open);
    $("#clist").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("[data-cgo]")) go("composers/" + e.target.dataset.cgo); });
  };
  function drawComposers() {
    let list = COMPOSERS.filter(c => (CS.era === "all" || c.era === CS.era) && (CS.nat === "all" || c.nat === CS.nat || c.birth === CS.nat) && (!CS.star || S.star["c:" + c.id])
      && (CS.mem === "all" || (CS.mem === "done") === (memLv(c.id) >= 3)));
    const toks = CS.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (toks.length) list = list.filter(c => { const t = compText(c); return toks.every(k => t.includes(k)); });
    const by = { birth: (a, b) => a.y[0] - b.y[0], freq: (a, b) => b.star - a.star || a.y[0] - b.y[0], name: (a, b) => a.n.localeCompare(b.n, "ko") };
    list.sort(by[CS.sort]);
    $("#ccount").textContent = `${list.length}명`;
    const box = $("#clist");
    if (!list.length) { box.innerHTML = `<p class="muted">조건에 맞는 음악가가 없어요.</p>`; return; }
    box.innerHTML = CS.view === "table" ? compTable(list) : `<div class="cgal">${list.map(compCard).join("")}</div>`;
  }
  function compCard(c) {
    const n = NODE[c.id], x = AT.X[c.id] || {}, rn = relsAllOf(c.id).length, lv = memLv(c.id);
    return `<article class="cg" id="c-${c.id}" data-cgo="${c.id}" tabindex="0" style="--rc:${regColor(n)};--ec:${eraColor(c.era)}" aria-label="${esc(c.n)} 자세히 보기">
      <div class="cg-band"></div>${starBtn("c:" + c.id)}
      <div class="cg-head">${ava(n, "md")}<div class="cg-id"><h3>${esc(c.n)}</h3><small class="cg-en">${esc(c.en)}</small><div class="cg-y">${c.y[0]}–${c.y[1]} <span>· ${age(n)}세</span></div></div></div>
      <div class="cg-tags">${natb(c.nat, true)}${c.birth ? `<small class="muted">(<span class="kc">${esc(c.birth)}</span> 출생)</small>` : ""}${eb(c.era)}<span class="freq" title="에타 출제 빈도">${"★".repeat(c.star)}${"☆".repeat(3 - c.star)}</span></div>
      ${c.aka.length ? `<p class="cg-aka">${c.aka.slice(0, 2).map(a => `“<span class="kc">${esc(unq(a))}</span>”`).join(" ")}</p>` : `<p class="cg-aka muted">${esc(x.fam || "")}</p>`}
      ${c.works.length ? `<ul class="cg-works">${c.works.slice(0, 3).map(w => `<li><span class="kc">${esc(w)}</span></li>`).join("")}${c.works.length > 3 ? `<li class="more">+ ${c.works.length - 3}곡 더</li>` : ""}</ul>` : ""}
      <div class="cg-foot">${memDots(lv)}<span title="관계">🔗 ${rn}</span><span title="듣기">🎧 ${(x.listen || []).length}</span><span class="cg-go">자세히 →</span></div>
    </article>`;
  }

  /* ─── 음악가 한 명 자세히 ─── */
  function compDeck(c) {
    const d = [], x = AT.X[c.id] || {};
    const nm = c.n, nmE = jo(nm, "은는"), nmW = jo(nm, "과와");
    d.push([`${nm}의 국적은?`, c.nat + (c.birth ? ` (${c.birth} 출생)` : "")]);
    d.push([`${c.n}의 생몰년은?`, `${c.y[0]} – ${c.y[1]}`]);
    d.push([`${nmE} 어느 시대 음악가?`, ERA_SHORT[c.era]]);
    if (c.act) d.push([`${c.n}의 주 활동지는?`, c.act]);
    if (x.fam) d.push([`${c.n}의 집안·생애 한 줄 요약은?`, x.fam]);
    c.aka.forEach(a => d.push([`“${unq(a)}”라고 불리는 음악가는?`, c.n]));
    if (c.works.length) d.push([`${c.n}의 대표작을 3개 이상 떠올려 보세요`, c.works.slice(0, 6).join(" / ")]);
    c.facts.filter(f => /\{\{/.test(f)).forEach(f => d.push([strip(f.replace(/\{\{(.+?)\}\}/g, "(　？　)")), f.match(/\{\{(.+?)\}\}/g).map(s => strip(s)).join(" · ")]));
    const rg = {};
    relsAllOf(c.id).forEach(r => { const o = anyNode(r[0] === c.id ? r[1] : r[0]), role = roleOf(r, c.id), k = r[3] + "|" + role; (rg[k] = rg[k] || { lab: r[3], role, os: [] }).os.push(o.n); });
    Object.values(rg).forEach(g => {
      const hide = g.os.flatMap(n => n.split(/[ ·]/)).filter(w => w.length > 1).reduce((t, w) => t.split(w).join("○○"), g.lab);
      d.push([`${nmW} 이어진 사람은? (${g.role}) — ${hide}`, g.os.join(" · ")]);
    });
    return d;
  }
  function renderComposer(p, c) {
    const n = NODE[c.id], x = AT.X[c.id] || {};
    const order = COMPOSERS.slice().sort((a, b) => a.y[0] - b.y[0] || a.n.localeCompare(b.n, "ko")), i = order.indexOf(c);
    const prev = order[i - 1], next = order[i + 1], items = compItems(c), rels = relsAllOf(c.id), mv = movesOf(c.id);
    const act = c.act || (mv.length ? mv.map(m => m[2]).join(" · ") : c.nat);
    const cell = (ic, k, v) => `<div class="f5"><span class="f5k">${ic} ${k}</span><div class="f5v"><span class="kc">${v}</span></div></div>`;
    p.innerHTML = `<div class="cd" id="cd" style="--rc:${regColor(n)};--ec:${eraColor(c.era)}">
      <nav class="cd-nav"><a href="#composers" class="cd-back">← 음악가 목록</a><span class="cd-pn">${prev ? `<a href="#composers/${prev.id}" title="출생순 이전">‹ ${esc(prev.n)}</a>` : ""}<small class="muted">출생순 ${i + 1} / ${order.length}</small>${next ? `<a href="#composers/${next.id}" title="출생순 다음">${esc(next.n)} ›</a>` : ""}</span></nav>
      <section class="cd-hero">
        ${ava(n, "xl")}
        <div class="cd-main">
          <div class="cd-kick">${eb(c.era)}${natb(c.nat, true)}${c.birth ? `<small>(<span class="kc">${esc(c.birth)}</span> 출생)</small>` : ""}<span class="freq" title="에타 출제 빈도">${"★".repeat(c.star)}${"☆".repeat(3 - c.star)}</span><small class="muted">강의 ${esc(c.wk)}주차</small></div>
          <h1>${esc(c.n)}</h1><p class="cd-en">${esc(c.en)}</p>
          <p class="cd-years"><b>${c.y[0]}</b> – <b>${c.y[1]}</b><span>${age(n)}세</span></p>
          ${c.aka.length ? `<p class="cd-aka">${c.aka.map(a => `<span>“<span class="kc">${esc(unq(a))}</span>”</span>`).join("")}</p>` : ""}
          <div class="cd-acts">
            <button class="btn" id="cdMem">🙈 가리고 외우기</button>
            ${items.length ? `<a class="btn ghost" href="#quiz/comp/${c.id}">✏️ 이 사람 문제 ${items.length}개</a>` : `<span class="muted small">이 음악가는 강의자료에 국적 정도만 나와서 따로 문제가 없어요</span>`}
            <a class="btn ghost" href="#map/${c.id}">🗺 맵에서 자리 보기</a>
            ${starBtn("c:" + c.id)}
          </div>
        </div>
        <div class="cd-memst" id="cdMemSt"></div>
      </section>
      <section class="cd-five">
        ${cell("🌍", "국적", esc(c.nat) + (c.birth ? ` (${esc(c.birth)} 출생)` : ""))}
        ${cell("📍", "활동지", esc(act))}
        ${cell("🏠", "집안 · 생애", esc(x.fam || "—"))}
        ${cell("🏷", "수식어", esc(c.aka.join(" · ") || "—"))}
        ${cell("🎼", "대표작", esc(c.works.slice(0, 4).join(" / ") || "—"))}
      </section>
      <div class="cd-grid">
        <section class="card cd-facts"><h2>📌 핵심 정보</h2><ul>${c.facts.map(f => `<li>${fmt(f)}</li>`).join("")}</ul>${c.trap ? `<div class="trapbox">⚠ 함정: ${fmt(c.trap)}</div>` : ""}</section>
        <section class="card cd-listen"><h2>🎧 대표곡 듣기 <small>유튜브 검색 결과가 새 창으로 열려요</small></h2>
          ${reqOf(c.id).length ? `<div class="cd-req"><h4>⭐ 필수 암기곡 <small class="muted">앱 안에서 바로 듣기</small></h4>${reqOf(c.id).map(r => `<div class="cd-rq">${pbtn(r, "듣기", "sm") || `<a class="ytb" href="${ytUrl(r.yt)}" target="_blank" rel="noopener">▶ 유튜브</a>`}<span><b>${esc(r.t)}</b>${r.d ? ` <small class="muted">${esc(r.d)}</small>` : ""}<br><small>🎬 ${esc(r.film)} · ${wkLbl(r)}</small></span></div>`).join("")}</div>` : ""}
          <ul class="lis">${(x.listen || []).map(listenRow).join("")}</ul>
          ${c.works.length ? `<details class="allw"><summary>강의자료 대표작 전체 ${c.works.length}개</summary><ul>${c.works.map(w => `<li><span class="kc">${esc(w)}</span></li>`).join("")}</ul></details>` : ""}
        </section>
        <section class="card cd-rel"><h2>🔗 관계 <small>${rels.length}개 · 누르면 그 사람으로 이동</small></h2>${relRows(c.id)}${mv.length ? `<h3>🧳 이동 경로</h3>${moveRows(c.id)}` : ""}</section>
        <section class="card cd-deck" id="cdDeck"></section>
      </div>
      ${memoBox("c:" + c.id)}
    </div>`;
    const cd = $("#cd");
    const memSt = () => { const m = S.cmem[c.id]; $("#cdMemSt").innerHTML = `${memDots(memLv(c.id))}<small>${m ? `최근 ${whenStr(m.at)} · ${m.ok}/${m.n} 알았음` : "아직 외우기 기록 없음"}</small>`; };
    memSt();
    $("#cdMem").onclick = () => { const on = cd.classList.toggle("mem"); $$(".k.show, .kc.show", cd).forEach(k => k.classList.remove("show")); $("#cdMem").textContent = on ? "👀 다시 보기" : "🙈 가리고 외우기"; toast(on ? "빨간 칸을 누르면 하나씩 보여요" : "가리개를 껐어요"); };
    cd.addEventListener("click", e => {
      const k = e.target.closest(".k, .kc");
      if (k && cd.classList.contains("mem") && !document.body.classList.contains("cover") && !k.closest(".cd-deck")) { k.classList.toggle("show"); e.preventDefault(); }
    });
    /* 혼자 외우기 카드 */
    const all = compDeck(c), box = $("#cdDeck");
    let list = shuffle(all), j = 0, ok = 0, miss = [], shown = false;
    const draw = () => {
      if (j >= list.length) {
        const pct = list.length ? ok / list.length : 0, lv = pct >= .9 ? 3 : pct >= .7 ? 2 : 1;
        S.cmem[c.id] = { lv, ok, n: list.length, at: Date.now() }; save("cmem"); memSt();
        box.innerHTML = `<h2>🧠 혼자 외우기 <small>끝!</small></h2><div class="dk done"><p class="dq">${list.length}장 중 <b>${ok}</b>장 알았어요</p><p>${memDots(lv)} ${lv >= 3 ? "외움 완료! 🎉" : lv === 2 ? "거의 다 왔어요" : "헷갈린 카드만 한 번 더 돌려 보세요"}</p></div>
          <div class="dkb">${miss.length ? `<button class="btn ngbtn" data-dk="miss">헷갈린 ${miss.length}장만 다시</button>` : ""}<button class="btn" data-dk="again">처음부터 다시</button>${next ? `<a class="btn ghost" href="#composers/${next.id}">다음 음악가 ${esc(next.n)} →</a>` : ""}</div>`;
        return;
      }
      const [q, a] = list[j];
      box.innerHTML = `<h2>🧠 혼자 외우기 <small>${j + 1} / ${list.length} · 알았음 ${ok}</small></h2>
        <div class="dprog"><i style="width:${j / list.length * 100}%"></i></div>
        <div class="dk"><p class="dq">${esc(q)}</p>${shown ? `<p class="da">${esc(a)}</p>` : `<p class="dhint muted">머릿속으로 답을 떠올린 뒤 확인하세요</p>`}</div>
        <div class="dkb">${shown ? `<button class="btn okbtn" data-dk="ok">알았어요 ✓</button><button class="btn ngbtn" data-dk="ng">헷갈려요 ✗</button>` : `<button class="btn" data-dk="show">정답 보기</button>`}</div>
        <p class="small muted" style="text-align:center;margin:6px 0 0">Space = 정답 보기 · → 알았어요 · ← 헷갈려요</p>`;
    };
    const actDeck = k => {
      if (k === "show") shown = true;
      else if ((k === "ok" || k === "ng") && shown && j < list.length) { if (k === "ok") ok++; else miss.push(list[j]); j++; shown = false; }
      else if (k === "again") { list = shuffle(all); j = ok = 0; miss = []; shown = false; }
      else if (k === "miss") { list = shuffle(miss); j = ok = 0; miss = []; shown = false; }
      else return;
      draw();
    };
    box.addEventListener("click", e => { const b = e.target.closest("[data-dk]"); if (b) actDeck(b.dataset.dk); });
    keyH = (e, typing) => {
      if (typing || !$("#cdDeck")) return false;
      if (e.code === "Space" && !shown && j < list.length) { actDeck("show"); return true; }
      if (e.key === "ArrowRight" && shown) { actDeck("ok"); return true; }
      if (e.key === "ArrowLeft" && shown) { actDeck("ng"); return true; }
      return false;
    };
    draw();
  }

  function compTable(list) {
    return `<div class="card tblwrap"><table class="tbl ctbl"><thead><tr><th></th><th>음악가</th><th>국적</th><th>생몰</th><th>시대</th><th>수식어</th><th>대표작</th></tr></thead><tbody>
    ${list.map(c => `<tr id="c-${c.id}"><td>${starBtn("c:" + c.id)}</td><td><a href="#composers/${c.id}"><b>${esc(c.n)}</b></a></td><td><span class="kc">${esc(c.nat)}${c.birth ? ` (${esc(c.birth)} 출생)` : ""}</span></td><td>${c.y[0]}–${c.y[1]}</td><td>${eb(c.era)}</td><td><span class="kc">${esc(c.aka.join(" · ") || "—")}</span></td><td><span class="kc">${esc(c.works.slice(0, 3).join(" / ") || "—")}</span></td></tr>`).join("")}
    </tbody></table></div>`;
  }


  /* ═════════ 음악가 맵 ═════════
     시대별 페이지(기본): 강의 음악가 = 왼쪽 위부터 태어난 순 (번호) · 테두리 색 = 나라
                          그 음악가와 이어진 같은 시대 인물 = 바로 아래 카드 안
                          이어진 강의 음악가가 없는 같은 시대 인물 = 맨 아래 칸 (태어난 순)
     전체 지도: 나라 = 유럽 위치처럼 · 나라 안 = 윗줄부터 시대순, 왼쪽부터 출생순 */
  const PAGES = ["baroque", "classical", "romantic", "post", "geo"];
  const PAGE_NAME = { baroque: "중세·바로크", classical: "고전주의", romantic: "낭만주의", post: "포스트낭만", geo: "전체 지도" };
  const pageEra = e => (e === "medieval" ? "baroque" : e);
  const MV = { mode: "baroque", hide: false, off: {}, moves: true, groups: true, cam: {}, req: !!LS.get("mapreq", false) };
  /* ⭐ 필수곡 작곡가만 보기 (필수 23곡의 작곡가 17명) — 순번도 17명 안에서 다시 매김 */
  const REQ_SET = new Set((W.REQ || []).filter(r => r.c && NODE[r.c]).map(r => r.c));
  const ORD17 = {};
  NODES.filter(n => REQ_SET.has(n.id)).sort((a, b) => ERA_ROWS.indexOf(a.era) - ERA_ROWS.indexOf(b.era) || byBirth(a, b)).forEach((n, i) => { ORD17[n.id] = i + 1; });
  const mapOn = n => !MV.req || REQ_SET.has(n.id);
  const ordOf = id => (MV.req ? ORD17 : ORD)[id];
  const MCELL = 150, MROW = 172, MPT = 96, MPL = 34, MPR = 34, MPB = 26, MMAX = 6, R_COMP = 44, R_PER = 30;
  const LANES = ["no", "uk", "fr", "de", "pl", "cz", "at", "hu", "it", "ru", "am", "kr"];
  /* 시대별 페이지 치수: 카드 폭 · 왼쪽 여백 · 첫 줄 높이 · 아래 인물 줄 간격 · 아래 인물 좌우 · 맨 아래 칸 폭 */
  const EC = 330, EPAD = 70, EROW0 = 340, ESAT = 125, ESX = 72, EST = 168;
  const PAGE_OF = {}, HOST = {};
  NODES.forEach(n => { PAGE_OF[n.id] = pageEra(n.era); });
  (() => {   // 주변 인물 → 같은 시대에서 가장 많이 이어진 강의 음악가 아래 (같으면 아래 인물이 적은 쪽)
    const cnt = {};
    NODES.filter(n => !n.comp).sort(byBirth).forEach(n => {
      const c = {};
      RELS.forEach(r => { const o = r[0] === n.id ? r[1] : r[1] === n.id ? r[0] : null; if (o && NODE[o] && NODE[o].comp && PAGE_OF[o] === PAGE_OF[n.id]) c[o] = (c[o] || 0) + 1; });
      const ks = Object.keys(c); if (!ks.length) return;
      const best = ks.sort((a, b) => c[b] - c[a] || (cnt[a] || 0) - (cnt[b] || 0))[0];
      HOST[n.id] = best; cnt[best] = (cnt[best] || 0) + 1;
    });
  })();
  const nodeR = n => (n.comp ? R_COMP : R_PER);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeIO = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const MAPL = {};
  /* 맵만 보기: 브라우저 전체 화면 (지원할 때만, 사용자가 누른 직후에만) */
  let mapFsExit = null;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function fsEnter() {
    const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!f || fsEl() || (navigator.userActivation && !navigator.userActivation.isActive)) return;
    try { const r = f.call(d); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 무시 */ }
  }
  function fsExit() {
    const f = document.exitFullscreen || document.webkitExitFullscreen;
    if (!f || !fsEl()) return;
    try { const r = f.call(document); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 무시 */ }
  }
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => { if (!fsEl() && mapFsExit) mapFsExit(); }));
  function mapLayouts() {
    const mk = MV.req ? 1 : 0; if (MAPL[mk]) return MAPL[mk];
    const byReg = {}; NODES.filter(mapOn).forEach(n => (byReg[n.reg] = byReg[n.reg] || []).push(n));
    /* 지도 배치 */
    const gbox = {};
    Object.keys(AT.REG).forEach(r => {
      const list = byReg[r]; if (!list) return;
      const rows = [];
      ERA_ROWS.forEach(e => { const l = list.filter(n => n.era === e).sort((a, b) => a.y[0] - b.y[0]); for (let i = 0; i < l.length; i += MMAX) rows.push({ era: e, items: l.slice(i, i + MMAX) }); });
      const cols = Math.max(...rows.map(x => x.items.length));
      const w = MPL + Math.max(cols, 2) * MCELL + MPR, h = MPT + rows.length * MROW + MPB;
      gbox[r] = { r, w, h, rows, x: AT.REG[r].ax * 26 - w / 2, y: AT.REG[r].ay * 22 - h / 2 };
    });
    const B = Object.values(gbox), GAP = 90;
    for (let it = 0; it < 800; it++) {
      let moved = false;
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const a = B[i], b = B[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + GAP, oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + GAP;
        if (ox > 0 && oy > 0) {
          moved = true;
          if (ox < oy) { const d = (a.x + a.w / 2 <= b.x + b.w / 2 ? -1 : 1) * ox / 2; a.x += d; b.x -= d; }
          else { const d = (a.y + a.h / 2 <= b.y + b.h / 2 ? -1 : 1) * oy / 2; a.y += d; b.y -= d; }
        }
      }
      if (!moved) break;
    }
    const gpos = {};
    B.forEach(b => b.rows.forEach((rw, ri) => rw.items.forEach((n, ci) => { gpos[n.id] = { x: b.x + MPL + ci * MCELL + MCELL / 2, y: b.y + MPT + ri * MROW + 64 }; })));
    MAPL[mk] = { geo: { pos: gpos, box: gbox, bounds: boxBounds(B), mini: B.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h, c: AT.REG[b.r].c })) } };
    return MAPL[mk];
  }
  /* 시대별 페이지 배치 (한 줄에 놓을 카드 수 per 는 화면 폭에 맞춰 정함) */
  const ELAY = {};
  function eraLayout(e, per) {
    const key = e + ":" + per + ":" + (MV.req ? 1 : 0); if (ELAY[key]) return ELAY[key];
    const all = NODES.filter(n => PAGE_OF[n.id] === e && mapOn(n)).sort(byBirth);
    const comps = all.filter(n => n.comp), sats = {}, strip = [];
    all.filter(n => !n.comp).forEach(n => { if (HOST[n.id]) (sats[HOST[n.id]] = sats[HOST[n.id]] || []).push(n); else strip.push(n); });
    const rows = Math.max(1, Math.ceil(comps.length / per)), cols = Math.max(1, Math.ceil(comps.length / rows));
    const sper = Math.max(2, Math.min(per * 2, strip.length)), srows = Math.ceil(strip.length / sper), scols = strip.length ? Math.ceil(strip.length / srows) : 0;
    const W = EPAD * 2 + Math.max(cols * EC, scols * EST, 900);
    /* 나라 색 안내 (넘치면 다음 줄로) */
    const regs = LANES.filter(r => all.some(n => n.reg === r)), legend = [];
    let lx = EPAD + 200, ly = 207;
    regs.forEach(r => { const w = 52 + AT.REG[r].n.length * 22; if (lx + w > W - EPAD / 2) { lx = EPAD + 200; ly += 40; } legend.push({ r, x: lx, y: ly }); lx += w; });
    const pos = {}, cards = [], arrows = [];
    let top = EROW0 - 104 + (ly - 207);   // 카드 윗변
    for (let ri = 0; ri < rows; ri++) {
      const list = comps.slice(ri * cols, ri * cols + cols), y = top + 104;
      const satRows = Math.max(0, ...list.map(c => Math.ceil((sats[c.id] || []).length / 2)));
      const ch = 104 + (satRows ? 182 + (satRows - 1) * ESAT + 96 : 124);   // 한 줄 카드 높이는 같게
      list.forEach((c, ci) => {
        const cx = EPAD + ci * EC + EC / 2, sl = sats[c.id] || [];
        pos[c.id] = { x: cx, y };
        sl.forEach((s, si) => { const alone = sl.length % 2 === 1 && si === sl.length - 1; pos[s.id] = { x: cx + (alone ? 0 : si % 2 ? ESX : -ESX), y: y + 182 + Math.floor(si / 2) * ESAT }; });
        cards.push({ x: cx - EC / 2 + 14, y: top, w: EC - 28, h: ch, c: regColor(c), tags: AT.GROUPS.filter(g => g[1].includes(c.id)).map(g => [g[0], g[2]]) });
        if (ci) arrows.push({ x1: cx - EC + 64, x2: cx - 64, y });
      });
      top += ch + 34;
    }
    let stripBox = null;
    if (strip.length) {
      top += 16;
      strip.forEach((n, i) => { pos[n.id] = { x: EPAD + (i % scols) * EST + EST / 2, y: top + 132 + Math.floor(i / scols) * 150 }; });
      stripBox = { x: EPAD + 14, y: top, w: Math.max(scols * EST, cols * EC) - 28, h: 82 + srows * 150 + 10 };
      top += stripBox.h + 34;
    }
    return (ELAY[key] = { era: e, pos, box: {}, cards, arrows, stripBox, comps, legend, bounds: { x0: 0, y0: 0, x1: W, y1: top }, mini: [{ x: 0, y: 0, w: W, h: top, c: eraColor(e) }] });
  }
  function boxBounds(list) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; list.forEach(b => { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }); return { x0, y0, x1, y1 }; }
  const mBounds = P => P.bounds;
  const toward = (a, c, d) => { const dx = c.x - a.x, dy = c.y - a.y, L = Math.hypot(dx, dy) || 1; return { x: a.x + dx / L * d, y: a.y + dy / L * d }; };
  const f1 = v => v.toFixed(1);
  function mCurve(a, b, ra, rb, bend) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, off = Math.min(170, L * .17) * bend;
    const c = { x: (a.x + b.x) / 2 - dy / L * off, y: (a.y + b.y) / 2 + dx / L * off };
    const p1 = toward(a, c, ra), p2 = toward(b, c, rb);
    return { d: `M${f1(p1.x)},${f1(p1.y)} Q${f1(c.x)},${f1(c.y)} ${f1(p2.x)},${f1(p2.y)}`, mx: .25 * p1.x + .5 * c.x + .25 * p2.x, my: .25 * p1.y + .5 * c.y + .25 * p2.y };
  }

  R.map = (p, sub, extra) => {
    mapLayouts();
    const tchip = Object.entries(AT.TYPES).filter(([k]) => RELS.some(r => r[2] === k)).map(([k, t]) => `<button class="lg ${MV.off[k] ? "off" : ""}" data-lt="${k}" title="눌러서 켜기/끄기"><svg width="26" height="10" aria-hidden="true"><line x1="1" y1="5" x2="25" y2="5" stroke="${t.c}" stroke-width="3" ${t.dash ? `stroke-dasharray="${t.dash.split(" ").map(v => v / 2).join(" ")}"` : ""}/></svg>${esc(t.n)}</button>`).join("");
    p.innerHTML = `${pagehead("음악가 맵", "<b>시대마다 한 페이지</b>예요. 강의 음악가는 <b>왼쪽 위부터 태어난 순</b>이고, 동그라미 왼쪽 위 번호가 33명 전체의 출생 순번이에요. <b>테두리 색 = 나라</b>. 외워야 할 강의 음악가 33명만 있어요. 음악가를 누르면 다른 음악가와의 관계선과 설명이 나와요.")}
    <div class="mapshell" id="mapshell">
      <div class="mtop" id="mtop">
      <div class="mtools">
        <button id="mfull" class="mfull" title="맵만 화면 가득 보기 (F)">⛶ 맵만 크게 보기</button>
        <div class="seg mpages" role="tablist" aria-label="시대">${PAGES.map(pg => `<button data-mm="${pg}" role="tab" ${pg === "geo" ? `title="나라 위치대로 모두 보기"` : ""} style="--c:${pg === "geo" ? "var(--ink)" : eraColor(pg)}">${pg === "geo" ? "🗺 " : ""}${PAGE_NAME[pg]}</button>`).join("")}</div>
        <input id="mfind" list="mfindl" placeholder="이름으로 찾기 (예: 리스트)" autocomplete="off"><datalist id="mfindl">${NODES.map(n => `<option value="${esc(n.n)}">`).join("")}</datalist>
        <button id="mreq" class="mreq ${MV.req ? "on" : ""}" title="필수 23곡의 작곡가 17명만 보기 (켜고 끄기)" aria-pressed="${MV.req}">⭐ 필수곡 17명만</button>
        <button id="mhide" class="${MV.hide ? "on" : ""}">🙈 이름 가리기</button>
        <button id="mquiz">📍 자리 맞히기 퀴즈</button>
        <button id="mlgt" class="mlgt" title="관계선 종류 켜기/끄기">🎨 선 종류</button>
        <span class="mz"><button id="mzo" title="축소">−</button><button id="mzi" title="확대">＋</button><button id="mfit" title="전체 보기 (0)">⤢</button></span>
      </div>
      <div class="mlegend" id="mlegend">${tchip}<button class="lg ${MV.moves ? "" : "off"}" data-lt="_moves">🧳 이동 경로</button><button class="lg ${MV.groups ? "" : "off"}" data-lt="_groups">👥 묶음</button><span class="lgk">${SHOW_PEOPLE ? `<i class="lgc big"></i>강의 음악가 <i class="lgc"></i>주변 인물 ` : ""}<i class="lgr"></i>테두리 색 = 나라 (전체 지도에선 시대) <i class="lgo">1</i>출생 순번</span></div>
      </div>
      <div class="mstage" id="mstage">
        <svg id="msvg" xmlns="http://www.w3.org/2000/svg" aria-label="음악가 관계 지도"><defs></defs><g id="mworld"><g id="mregs"></g><g id="mdecor"></g><g id="mgroups"></g><g id="medges"></g><g id="mmoves"></g><g id="mnodes"></g><g id="mlabels"></g></g></svg>
        <div class="mmini" id="mmini" title="누르면 그 자리로 이동"><svg id="mminisvg"></svg></div>
        <aside class="mpanel" id="mpanel" hidden></aside>
        <div class="mquizbar" id="mquizbar" hidden></div>
        <div class="mhint" id="mhint">드래그 = 이동 · 휠 / 두 손가락 = 확대 · 사람을 누르면 관계가 보여요</div>
      </div>
    </div>`;
    initMap(sub, extra === "full");
  };

  function initMap(sub, startFull) {
    const L = mapLayouts(), svg = $("#msvg"), world = $("#mworld"), stage = $("#mstage"), shell = $("#mapshell");
    if (sub && PAGES.includes(sub)) MV.mode = sub;
    else if (sub && NODE[sub] && MV.mode !== "geo") MV.mode = PAGE_OF[sub];
    if (!PAGES.includes(MV.mode)) MV.mode = "baroque";
    if (sub && NODE[sub] && MV.req && !REQ_SET.has(sub)) {   // 17명에 없는 사람으로 바로 왔으면 33명 보기
      MV.req = false; LS.set("mapreq", false);
      const b = $("#mreq"); b.classList.remove("on"); b.setAttribute("aria-pressed", "false");
    }
    const perNow = () => clamp(Math.floor((stage.clientWidth || 1000) / (EC * .7)), 2, 6);
    const layoutFor = m => (m === "geo" ? mapLayouts().geo : eraLayout(m, perNow()));
    const isEra = () => MV.mode !== "geo";
    let cam = { x: 0, y: 0, k: .3 }, curP = layoutFor(MV.mode), quiz = null;
    /* 정의 */
    svg.querySelector("defs").innerHTML = `<clipPath id="mcp" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>`
      + Object.entries(AT.TYPES).map(([k, t]) => `<marker id="mar-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${t.c}"/></marker>`).join("")
      + `<marker id="mar-move" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#8a6a4a"/></marker>`
      + `<marker id="mar-next" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b9a78f"/></marker>`;
    const regIds = Object.keys(AT.REG).filter(r => NODES.some(n => n.reg === r));
    const cnt = r => { const l = NODES.filter(n => n.reg === r); return SHOW_PEOPLE ? `강의 음악가 ${l.filter(n => n.comp).length} · 주변 인물 ${l.filter(n => !n.comp).length}` : `강의 음악가 ${l.length}명`; };
    $("#mregs").innerHTML = regIds.map(r => `<g class="mreg" data-r="${r}" style="--c:${AT.REG[r].c}"><rect class="rb" rx="30"/><text class="rn">${esc(AT.REG[r].n)}</text><text class="rc">${cnt(r)}</text></g>`).join("");
    $("#mnodes").innerHTML = NODES.map(n => {
      const r = nodeR(n), s = r * 2 - 8;
      return `<g class="mn ${n.comp ? "comp" : "per"}" data-id="${n.id}" style="--rc:${regColor(n)};--ec:${eraColor(n.era)}"><title>${esc(n.n)} (${esc(yrs(n))})</title><circle class="halo" r="${r + 9}"/><circle class="ring" r="${r}"/><text class="ini" dy=".36em">${esc(ini(n))}</text>${n.img ? `<image href="${esc(n.img)}" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" clip-path="url(#mcp)" preserveAspectRatio="xMidYMin slice" onerror="this.remove()"></image>` : ""}<text class="rtag" y="${-r - 18}"></text><text class="nm" y="${r + 24}">${esc(n.n)}</text><text class="yr" y="${r + 42}"><tspan class="yc">${esc(n.comp ? n.c.nat : regName(n))} · </tspan>${esc(yrs(n))}</text>${n.comp && n.c.star === 3 ? `<text class="st" x="${f1(r * .74)}" y="${f1(-r * .62)}">★</text>` : ""}${ORD[n.id] ? `<g class="ord" transform="translate(${f1(-r * .76)},${f1(-r * .76)})"><circle r="16"></circle><text dy=".36em">${ORD[n.id]}</text></g>` : ""}</g>`;
    }).join("");
    $("#medges").innerHTML = RELS.map((r, i) => { const t = AT.TYPES[r[2]]; return `<path class="me" data-i="${i}" data-t="${r[2]}" stroke="${t.c}" ${t.dash ? `stroke-dasharray="${t.dash}"` : ""} ${t.arrow ? `marker-end="url(#mar-${r[2]})"` : ""}><title>${esc(NODE[r[0]].n)} – ${esc(NODE[r[1]].n)}: ${esc(r[3])}</title></path>`; }).join("");
    $("#mlabels").innerHTML = RELS.map((r, i) => `<text class="mel" data-i="${i}">${esc(r[3].length > 30 ? r[3].slice(0, 29) + "…" : r[3])}</text>`).join("");
    const MOVES = AT.MOVES.filter(m => NODE[m[0]] && regIds.includes(m[1]));
    $("#mmoves").innerHTML = MOVES.map(m => `<g class="mmv" data-id="${m[0]}"><path marker-end="url(#mar-move)"></path><text>${esc(NODE[m[0]].n)}: ${esc(m[2])}</text></g>`).join("");
    $("#mgroups").innerHTML = AT.GROUPS.map(g => `<g class="mgp" style="--c:${g[2]}">${g[1].map(() => "<line></line>").join("")}<g class="gl"><rect rx="15" height="32" width="${g[0].length * 17 + 30}"></rect><text dy=".36em">${esc(g[0])}</text></g></g>`).join("");
    const nodeEls = $$(".mn", svg), edgeEls = $$(".me", svg), labEls = $$(".mel", svg), mvEls = $$(".mmv", svg), grpEls = $$(".mgp", svg), regEls = $$(".mreg", svg);
    const nodeEl = {}; nodeEls.forEach(g => { nodeEl[g.dataset.id] = g; });

    /* 그리기 (배치 P에 맞춰 좌표만 바꿈) */
    function place(P) {   // 이 페이지에 없는 사람·선은 숨김
      nodeEls.forEach(g => { const q = P.pos[g.dataset.id]; g.classList.toggle("gone", !q); if (q) g.setAttribute("transform", `translate(${f1(q.x)},${f1(q.y)})`); const ot = g.querySelector(".ord text"); if (ot) ot.textContent = ordOf(g.dataset.id); });
      regEls.forEach(g => {   // 나라 상자는 전체 지도에서만
        const b = P.box[g.dataset.r]; g.classList.toggle("gone", !b); if (!b) return;
        g.children[2].textContent = `${MV.req ? "필수곡 작곡가" : "강의 음악가"} ${b.rows.reduce((t, rw) => t + rw.items.length, 0)}명`;
        const rc = g.children[0]; rc.setAttribute("x", f1(b.x)); rc.setAttribute("y", f1(b.y)); rc.setAttribute("width", f1(b.w)); rc.setAttribute("height", f1(b.h));
        const tn = g.children[1], tc = g.children[2];
        tn.setAttribute("x", f1(b.x + 30)); tn.setAttribute("y", f1(b.y + 62)); tc.setAttribute("x", f1(b.x + 32 + AT.REG[g.dataset.r].n.length * 52)); tc.setAttribute("y", f1(b.y + 58));
      });
      RELS.forEach((r, i) => {
        const a = P.pos[r[0]], b = P.pos[r[1]];
        edgeEls[i].classList.toggle("gone", !a || !b); labEls[i].classList.toggle("gone", !a || !b);
        if (!a || !b) return;
        const cv = mCurve(a, b, nodeR(NODE[r[0]]) + 6, nodeR(NODE[r[1]]) + (AT.TYPES[r[2]].arrow ? 12 : 6), i % 2 ? .85 : -.85);
        edgeEls[i].setAttribute("d", cv.d); labEls[i].setAttribute("x", f1(cv.mx)); labEls[i].setAttribute("y", f1(cv.my));
      });
      MOVES.forEach((m, i) => {
        const a = P.pos[m[0]], el = mvEls[i], b = P.box[m[1]];   // 이동 화살표는 전체 지도에서만 (시대별 페이지에선 설명 창에)
        el.classList.toggle("gone", !a || !b); if (!a || !b) return;
        const t = { x: clamp(a.x, b.x + 40, b.x + b.w - 40), y: clamp(a.y, b.y + 40, b.y + b.h - 40) };
        const from = m[3] === "from";
        const cv = from ? mCurve(t, a, 6, nodeR(NODE[m[0]]) + 14, .5) : mCurve(a, t, nodeR(NODE[m[0]]) + 8, 10, .5);
        el.children[0].setAttribute("d", cv.d); el.children[1].setAttribute("x", f1(cv.mx)); el.children[1].setAttribute("y", f1(cv.my - 8));
      });
      AT.GROUPS.forEach((g, gi) => {
        const ps = g[1].map(id => P.pos[id]).filter(Boolean);
        grpEls[gi].classList.toggle("gone", ps.length < 2); if (ps.length < 2) return;
        $$("line", grpEls[gi]).forEach((ln, k) => ln.classList.toggle("gone", k >= ps.length));
        const mx = ps.reduce((s, q) => s + q.x, 0) / ps.length, my = ps.reduce((s, q) => s + q.y, 0) / ps.length;
        const all = Object.values(P.pos), cand = [[0, -86], [0, 86], [0, 0], [-75, -86], [75, -86], [-75, 86], [75, 86], [0, -172], [0, 172]].map(([dx, dy]) => [mx + dx, my + dy]);
        const score = ([x, y]) => Math.min(...all.map(q => Math.hypot((q.x - x) * .8, q.y + 30 - y)));
        const [cx, cy] = cand.reduce((b, c) => (score(c) > score(b) + 1 ? c : b));
        const el = grpEls[gi], lines = $$("line", el), lab = el.lastElementChild, w = g[0].length * 17 + 30;
        ps.forEach((q, k) => { lines[k].setAttribute("x1", f1(cx)); lines[k].setAttribute("y1", f1(cy)); lines[k].setAttribute("x2", f1(q.x)); lines[k].setAttribute("y2", f1(q.y)); });
        lab.setAttribute("transform", `translate(${f1(cx - w / 2)},${f1(cy - 16)})`); lab.lastElementChild.setAttribute("x", f1(w / 2)); lab.lastElementChild.setAttribute("y", "16");
      });
    }
    /* 페이지별 꾸밈 (전체 지도: 시대 띠 · 바다 이름 / 시대별 페이지: 제목 · 나라 색 · 카드 · 순서 화살표) */
    function decor() {
      const P = curP, D = $("#mdecor"); let h = "";
      if (!isEra()) {
        Object.values(P.box).forEach(b => b.rows.forEach((rw, ri) => {
          const y = b.y + MPT + ri * MROW - 6, c = eraColor(rw.era);
          h += `<rect class="mband" x="${f1(b.x + 12)}" y="${f1(y)}" width="${f1(b.w - 24)}" height="${MROW - 10}" rx="18" fill="${c}"></rect><text class="mbl" x="${f1(b.x + 26)}" y="${f1(y + 22)}" fill="${c}">${ERA_SHORT[rw.era]}</text>`;
        }));
        const bx = r => P.box[r];
        const sea = (t, x, y) => `<text class="msea" x="${f1(x)}" y="${f1(y)}">${t}</text>`;
        if (bx("uk") && bx("fr") && bx("am")) h += sea("대 서 양", (bx("am").x + bx("am").w + Math.min(bx("uk").x, bx("fr").x)) / 2, bx("fr").y - 30);
        if (bx("it")) h += sea("지 중 해", bx("it").x + bx("it").w / 2, bx("it").y + bx("it").h + 110);
        if (bx("uk") && bx("de")) h += sea("북 해", (bx("uk").x + bx("uk").w + bx("de").x) / 2, Math.min(bx("uk").y, bx("de").y) - 40);
        const bb = mBounds(P);
        h += `<g class="mcomp" transform="translate(${f1(bb.x1 - 120)},${f1(bb.y0 + 110)})"><circle r="70"></circle><path d="M0,-58 L14,0 L0,58 L-14,0 Z"></path><path class="n" d="M0,-58 L14,0 L-14,0 Z"></path><text y="-76">북</text><text y="96">남</text><text x="-92" y="6">서</text><text x="92" y="6">동</text></g>`;
      } else {
        const e = P.era, c = eraColor(e), per = (ERA[e] || {}).period || "";
        const first = P.comps[0], last = P.comps[P.comps.length - 1];
        h += `<text class="etitle" x="${EPAD + 2}" y="112" fill="${c}">${PAGE_NAME[e]}</text>`;
        h += `<text class="esub" x="${EPAD + 4}" y="160">${esc(per)} · ${MV.req ? "⭐ 필수곡 작곡가" : "강의 음악가"} ${P.comps.length}명${first ? ` · 순번 ${ordOf(first.id)}~${ordOf(last.id)}` : ""} · 왼쪽 위부터 태어난 순</text>`;
        h += `<g class="ereg"><text x="${EPAD + 4}" y="214">테두리 색 = 나라</text>`;
        P.legend.forEach(l => { const g = AT.REG[l.r]; h += `<circle cx="${l.x + 11}" cy="${l.y}" r="11" fill="${g.c}"></circle><text x="${l.x + 30}" y="${l.y + 7}" fill="${g.c}">${esc(g.n)}</text>`; });
        h += `</g>`;
        P.cards.forEach(k => {
          h += `<rect class="ecard" x="${f1(k.x)}" y="${f1(k.y)}" width="${f1(k.w)}" height="${f1(k.h)}" rx="30" style="--c:${k.c}"></rect>`;
          let ty = k.y + 16;   // 묶음(빈 고전파 · 독일 3B · 벨칸토)은 카드 왼쪽 위 꼬리표로
          k.tags.forEach(([t, gc]) => { const w = t.length * 15 + 22; h += `<g class="etag"><rect x="${f1(k.x + 14)}" y="${f1(ty)}" width="${w}" height="26" rx="13" fill="${gc}"></rect><text x="${f1(k.x + 14 + w / 2)}" y="${f1(ty + 18)}">${esc(t)}</text></g>`; ty += 30; });
        });
        P.arrows.forEach(a => { h += `<path class="earr" d="M${f1(a.x1)},${f1(a.y)} L${f1(a.x2)},${f1(a.y)}" marker-end="url(#mar-next)"></path>`; });
        if (P.stripBox) { const s = P.stripBox; h += `<rect class="estrip" x="${f1(s.x)}" y="${f1(s.y)}" width="${f1(s.w)}" height="${f1(s.h)}" rx="30"></rect><text class="estript" x="${f1(s.x + 28)}" y="${f1(s.y + 46)}">같은 시대의 다른 인물 · 왼쪽부터 태어난 순</text>`; }
      }
      D.innerHTML = h;
    }

    /* 카메라 */
    const mini = $("#mminisvg");
    function miniBuild() {
      const P = curP, b = mBounds(P);
      mini.setAttribute("viewBox", `${f1(b.x0 - 60)} ${f1(b.y0 - 60)} ${f1(b.x1 - b.x0 + 120)} ${f1(b.y1 - b.y0 + 120)}`);
      mini.innerHTML = P.mini.map(x => `<rect x="${f1(x.x)}" y="${f1(x.y)}" width="${f1(x.w)}" height="${f1(x.h)}" rx="30" fill="${x.c}" opacity=".35"></rect>`).join("") + `<rect id="mview" fill="none" stroke="#d93a35" stroke-width="${f1((b.x1 - b.x0) / 90)}"></rect>`;
    }
    function applyCam() {
      world.setAttribute("transform", `translate(${f1(cam.x)},${f1(cam.y)}) scale(${cam.k.toFixed(4)})`);
      svg.classList.toggle("lod1", cam.k < .42); svg.classList.toggle("lod2", cam.k < .2);
      svg.style.setProperty("--rs", clamp(.3 / cam.k, 1, 3.4).toFixed(2));
      const v = $("#mview", mini);
      if (v) { v.setAttribute("x", f1(-cam.x / cam.k)); v.setAttribute("y", f1(-cam.y / cam.k)); v.setAttribute("width", f1(stage.clientWidth / cam.k)); v.setAttribute("height", f1(stage.clientHeight / cam.k)); }
      MV.cam[MV.mode] = { ...cam };
    }
    let flyId = 0;
    function flyTo(to, animate) {
      const id = ++flyId;
      if (!animate) { cam = to; applyCam(); return; }
      const from = { ...cam }, t0 = performance.now(), D = 520;
      const step = now => { if (id !== flyId) return; const t = Math.min(1, (now - t0) / D), e = easeIO(t); cam = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k + (to.k - from.k) * e }; applyCam(); if (t < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    /* 맵만 보기에서는 위에 떠 있는 도구 막대만큼 아래로 비켜서 맞춤 */
    const isFull = () => shell.classList.contains("full");
    const topInset = () => (isFull() ? $("#mtop").offsetHeight + 12 : 0);
    /* 시대별 페이지: 기본은 폭에 맞춰 위에서부터 (아래로 내려 보기) · whole=true 면 한 화면에 전부 */
    function fit(animate, whole) {
      const b = mBounds(curP), W = stage.clientWidth, H = stage.clientHeight, pad = isEra() ? 12 : 30, T = topInset();
      const kw = (W - pad * 2) / (b.x1 - b.x0), kh = (H - T - pad * 2) / (b.y1 - b.y0);
      const k = isEra() && !whole ? Math.min(kw, 1.1) : Math.min(kw, kh);
      const y = (b.y1 - b.y0) * k <= H - T - pad * 2 ? T + (H - T - (b.y1 - b.y0) * k) / 2 - b.y0 * k : T + pad - b.y0 * k;
      flyTo({ k, x: (W - (b.x1 - b.x0) * k) / 2 - b.x0 * k, y }, animate);
    }
    /* 시대별 페이지는 종이처럼: 내용이 화면 밖으로 다 나가지 않게 */
    function clampCam() {
      if (!isEra()) return;
      const b = mBounds(curP), k = cam.k, W = stage.clientWidth, H = stage.clientHeight, T = topInset(), m = 40;
      const ax = m - b.x0 * k, bx = W - m - b.x1 * k, ay = T + m - b.y0 * k, by = H - m - b.y1 * k;
      cam.x = clamp(cam.x, Math.min(ax, bx), Math.max(ax, bx)); cam.y = clamp(cam.y, Math.min(ay, by), Math.max(ay, by));
    }
    function focusNode(id, kk) {
      const q = curP.pos[id]; if (!q) return;
      const W = stage.clientWidth, H = stage.clientHeight, T = topInset(), panelW = $("#mpanel").hidden || W < 700 ? 0 : Math.min(372, W * .45);
      const k = kk || clamp(Math.max(cam.k, .62), .62, 1.1);
      const cy = W < 700 && !$("#mpanel").hidden ? (T + H * .44) / 2 : (T + H) / 2;
      flyTo({ k, x: (W - panelW) / 2 - q.x * k, y: cy - q.y * k }, true);
    }
    function zoomAt(px, py, f) { const k = clamp(cam.k * f, .05, 2.4); cam = { x: px - (px - cam.x) * (k / cam.k), y: py - (py - cam.y) * (k / cam.k), k }; applyCam(); }

    /* 선택 · 패널 */
    function select(id, fly) {
      id = id && NODE[id] ? id : null;
      if (id && MV.req && !REQ_SET.has(id)) { setReq(false, false); toast(`${jo(NODE[id].n, "은는")} 필수곡 작곡가가 아니라서 33명 보기로 바꿨어요`); }
      if (id && !curP.pos[id]) { MV.sel = null; setMode(PAGE_OF[id] || "geo", false); fly = true; }   // 다른 시대 사람 → 그 페이지로
      MV.sel = id;
      svg.classList.toggle("has-sel", !!id);
      const nb = new Set(id ? [id] : []);
      RELS.forEach((r, i) => { const on = !!id && (r[0] === id || r[1] === id) && !MV.off[r[2]]; edgeEls[i].classList.toggle("on", on); labEls[i].classList.toggle("on", on); if (on) { nb.add(r[0]); nb.add(r[1]); } });
      nodeEls.forEach(g => { g.classList.toggle("sel", g.dataset.id === id); g.classList.toggle("nb", nb.has(g.dataset.id)); g.querySelector(".rtag").textContent = ""; });
      if (id) {
        const tags = {};
        RELS.forEach(r => { if ((r[0] === id || r[1] === id) && !MV.off[r[2]]) { const o = r[0] === id ? r[1] : r[0]; (tags[o] = tags[o] || []).push([roleOf(r, id), AT.TYPES[r[2]].c]); } });
        Object.entries(tags).forEach(([o, l]) => { const t = nodeEl[o].querySelector(".rtag"); t.textContent = [...new Set(l.map(x => x[0]))].join(" · "); t.style.fill = l[0][1]; });
      }
      mvEls.forEach(g => g.classList.toggle("on", g.dataset.id === id));
      panel(id);
      if (fly && id) focusNode(id);
      setHash();
    }
    /* 주소: #map / #map/<id> / 맵만 보기면 끝에 /full (새로 고침해도 그대로) */
    function setHash() { try { history.replaceState(null, "", "#map/" + (MV.sel || MV.mode) + (isFull() ? "/full" : "")); } catch (e) { /* 무시 */ } }
    function panel(id) {
      const el = $("#mpanel");
      if (!id || quiz) { el.hidden = true; return; }
      const n = NODE[id], c = n.c;
      el.hidden = false;
      el.innerHTML = `<button class="mpx" id="mpx" aria-label="닫기">✕</button>
        <div class="mp-head">${ava(n, "lg")}<div><h3>${esc(n.n)}</h3>${n.comp ? `<small class="muted">${esc(n.en)}</small>` : ""}<div class="mp-meta"><span class="nat" style="--c:${regColor(n)}">${esc(c ? c.nat : regName(n))}</span>${eb(n.era)}<span>${esc(yrs(n))}</span></div></div></div>
        ${c ? `${c.aka.length ? `<p class="mp-aka">${c.aka.map(a => `“${esc(unq(a))}”`).join(" ")}</p>` : ""}<p class="mp-one">${esc(n.one)}</p>${c.works.length ? `<p class="mp-works">🎼 ${esc(c.works.slice(0, 4).join(" / "))}</p>` : ""}` : `<p class="mp-one">${esc(n.one)}</p>`}
        <h4>🔗 관계 ${relsOf(id).length}</h4>${relRows(id, true)}
        ${movesOf(id).length ? `<h4>🧳 이동 경로</h4>${moveRows(id)}` : ""}
        ${n.listen.length ? `<h4>🎧 들어 보기</h4><ul class="lis sm">${n.listen.slice(0, 4).map(listenRow).join("")}</ul>` : ""}
        <div class="mp-acts">${n.comp ? `<a class="btn" href="#composers/${id}">카드 자세히 보기</a><a class="btn ghost" href="#quiz/comp/${id}">이 사람 문제 풀기</a>` : ""}<button class="btn ghost" id="mpc">가운데로</button></div>`;
      $("#mpx").onclick = () => select(null);
      $("#mpc").onclick = () => focusNode(id);
      $$("[data-msel]", el).forEach(b => { if (!curP.pos[b.dataset.msel]) { b.classList.add("xpage"); b.dataset.pg = MV.req && !REQ_SET.has(b.dataset.msel) ? "33명 보기 ›" : PAGE_NAME[PAGE_OF[b.dataset.msel]] + " 페이지 ›"; } });
    }
    $("#mpanel").addEventListener("click", e => { const b = e.target.closest("[data-msel]"); if (b) select(b.dataset.msel, true); });

    /* 페이지 바꾸기 (살짝 흐려졌다 나타남) */
    const HINT_ERA = "드래그·휠 = 위아래로 보기 · Ctrl+휠 / 두 손가락 = 확대 · 사람을 누르면 관계가 보여요";
    const HINT_GEO = "드래그 = 이동 · 휠 / 두 손가락 = 확대 · 사람을 누르면 관계가 보여요";
    let swapT = 0;
    function setReq(on, animate) {
      MV.req = !!on; LS.set("mapreq", MV.req);
      const b = $("#mreq"); b.classList.toggle("on", MV.req); b.setAttribute("aria-pressed", MV.req);
      if (quiz) quizEnd();
      setMode(MV.mode, animate);
    }
    function setMode(mode, animate) {
      MV.mode = mode; curP = layoutFor(mode);
      $$("[data-mm]").forEach(b => { b.classList.toggle("on", b.dataset.mm === mode); b.setAttribute("aria-selected", b.dataset.mm === mode); });
      $("#mhint").textContent = isEra() ? HINT_ERA : HINT_GEO;
      const go = () => {
        svg.classList.toggle("epage", isEra());
        place(curP); decor(); miniBuild();
        if (MV.sel && curP.pos[MV.sel]) focusNode(MV.sel); else { if (MV.sel) select(null); fit(false); }
        svg.classList.remove("swap");
      };
      clearTimeout(swapT);
      if (!animate) { go(); return; }
      svg.classList.add("swap"); swapT = setTimeout(go, 170);
    }

    /* 자리 맞히기 퀴즈 (이 페이지 사람들 중에서 · 강의 음악가 먼저) */
    const qbar = $("#mquizbar");
    function quizStart() {
      const on = NODES.filter(n => curP.pos[n.id]), cs = shuffle(on.filter(n => n.comp)), ps = shuffle(on.filter(n => !n.comp));
      quiz = { list: shuffle(cs.concat(ps).slice(0, 10)), i: 0, ok: 0 };
      svg.classList.add("hide-names", "quiz"); select(null); fit(true, true); quizAsk();
    }
    function quizAsk() {
      const n = quiz.list[quiz.i], c = n.c, useAka = n.comp && c.aka.length && Math.random() < .45;
      quiz.cur = n.id;
      qbar.hidden = false;
      qbar.innerHTML = `<span class="qn">${quiz.i + 1} / ${quiz.list.length}</span><span>${useAka ? `“<b>${esc(unq(c.aka[0]))}</b>”라고 불리는 음악가는` : `<b>${esc(jo(n.n, "은는"))}</b>`} 어디에 있을까요?</span><span class="qs">맞힘 ${quiz.ok}</span><button id="mqx">그만</button>`;
      $("#mqx").onclick = quizEnd;
    }
    function quizPick(id) {
      if (!quiz || quiz.lock) return;
      const right = id === quiz.cur, el = nodeEl[id], cor = nodeEl[quiz.cur];
      quiz.lock = true;
      if (right) { quiz.ok++; el.classList.add("good", "rev"); }
      else { el.classList.add("bad"); cor.classList.add("good", "rev"); focusNode(quiz.cur, Math.max(cam.k, .5)); }
      setTimeout(() => {
        $$(".mn.good, .mn.bad, .mn.rev", svg).forEach(g => g.classList.remove("good", "bad", "rev"));
        quiz.lock = false; quiz.i++;
        if (quiz.i >= quiz.list.length) {
          qbar.innerHTML = `<span>🎯 결과 <b>${quiz.ok} / ${quiz.list.length}</b> ${quiz.ok >= 9 ? "— 자리 완벽!" : quiz.ok >= 6 ? "— 거의 다 외웠어요" : "— 지도를 한 번 더 둘러보세요"}</span><button id="mqa">다시 하기</button><button id="mqx">끝내기</button>`;
          $("#mqa").onclick = quizStart; $("#mqx").onclick = quizEnd;
        } else { if (!right) fit(true, true); quizAsk(); }
      }, right ? 650 : 1700);
    }
    function quizEnd() { quiz = null; qbar.hidden = true; svg.classList.remove("quiz"); svg.classList.toggle("hide-names", MV.hide); }

    /* 포인터 (끌기 · 두 손가락 확대 · 누르기) */
    const ptrs = new Map(); let drag = null, pinch = null, movedPx = 0;
    const hint = () => $("#mhint") && $("#mhint").classList.add("gone");
    svg.addEventListener("pointerdown", e => {
      svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; movedPx = 0; }
      else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: cam.k, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: cam.x, cy: cam.y }; drag = null; movedPx = 99; }
    });
    svg.addEventListener("pointermove", e => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], r = svg.getBoundingClientRect(), k = clamp(pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, .05, 2.4);
        const mx = pinch.mx - r.left, my = pinch.my - r.top;
        cam = { k, x: mx - (mx - pinch.cx) * (k / pinch.k), y: my - (my - pinch.cy) * (k / pinch.k) }; applyCam(); hint();
      } else if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; movedPx = Math.max(movedPx, Math.abs(dx) + Math.abs(dy));
        if (movedPx > 4) { flyId++; cam = { ...cam, x: drag.cx + dx, y: drag.cy + dy }; clampCam(); applyCam(); hint(); }
      }
    });
    const ptrEnd = e => {
      const wasDrag = drag && movedPx <= 5;
      ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
      if (!ptrs.size) {
        if (wasDrag && e.type === "pointerup") {
          const t = document.elementFromPoint(e.clientX, e.clientY), g = t && t.closest && t.closest(".mn");
          if (quiz) { if (g) quizPick(g.dataset.id); }
          else if (g) { select(g.dataset.id, false); if (!$("#mpanel").hidden && stage.clientWidth >= 700) focusNode(g.dataset.id); }
          else select(null);
        }
        drag = null;
      }
    };
    svg.addEventListener("pointerup", ptrEnd); svg.addEventListener("pointercancel", ptrEnd);
    const hov = o => { RELS.forEach((r, i) => labEls[i].classList.toggle("hov", !!o && !!MV.sel && ((r[0] === MV.sel && r[1] === o) || (r[1] === MV.sel && r[0] === o)))); };
    svg.addEventListener("pointerover", e => { if (e.pointerType === "touch") return; const g = e.target.closest && e.target.closest(".mn.nb"); hov(g && !g.classList.contains("sel") ? g.dataset.id : null); });
    svg.addEventListener("pointerleave", () => hov(null));
    svg.addEventListener("wheel", e => {
      e.preventDefault(); flyId++; hint();
      if (isEra() && !e.ctrlKey) {   // 시대별 페이지: 휠 = 위아래 (Shift = 좌우), Ctrl+휠·두 손가락 = 확대
        const u = e.deltaMode === 1 ? 32 : 1, dy = e.deltaY * u, dx = e.deltaX * u;
        cam = { ...cam, x: cam.x - (e.shiftKey ? dy : dx), y: cam.y - (e.shiftKey ? 0 : dy) }; clampCam(); applyCam(); return;
      }
      const r = svg.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0016)));
    }, { passive: false });
    $("#mmini").addEventListener("click", e => {
      const r = mini.getBoundingClientRect(), vb = mini.viewBox.baseVal, s = Math.max(vb.width / r.width, vb.height / r.height);
      const ox = (r.width - vb.width / s) / 2, oy = (r.height - vb.height / s) / 2;
      const wx = vb.x + (e.clientX - r.left - ox) * s, wy = vb.y + (e.clientY - r.top - oy) * s;
      const k = Math.max(cam.k, .45);
      flyTo({ k, x: stage.clientWidth / 2 - wx * k, y: (topInset() + stage.clientHeight) / 2 - wy * k }, true);
    });

    /* 도구 */
    $$("[data-mm]").forEach(b => { b.onclick = () => { if (b.dataset.mm !== MV.mode) setMode(b.dataset.mm, true); }; });
    const zc = f => zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, f);
    $("#mzi").onclick = () => zc(1.35); $("#mzo").onclick = () => zc(1 / 1.35); $("#mfit").onclick = () => fit(true, true);
    /* 맵만 보기: 창 전체를 맵으로 + (되면) 브라우저 전체 화면. Esc로 함께 빠져나옴 */
    let autoFitUntil = 0;
    const setTop = () => shell.style.setProperty("--mtop", isFull() ? $("#mtop").offsetHeight + "px" : "0px");
    function full(on, opt = {}) {
      shell.classList.toggle("full", on); document.body.classList.toggle("mapfull", on);
      const b = $("#mfull"); b.textContent = on ? "✕ 원래 화면" : "⛶ 맵만 크게 보기"; b.title = on ? "원래 화면으로 (Esc)" : "맵만 화면 가득 보기 (F)";
      if (!on) { shell.classList.remove("lgon"); $("#mlgt").classList.remove("on"); }
      if (!opt.noFs) { if (on) fsEnter(); else fsExit(); }
      mapFsExit = on ? () => { if (isFull()) full(false, { noFs: true }); } : null;
      setTop(); setHash();
      autoFitUntil = performance.now() + 900;
      requestAnimationFrame(() => { applyCam(); if (MV.sel) focusNode(MV.sel); else fit(!opt.instant); });
      if (on && !opt.quiet) toast("맵만 보기 — Esc 또는 ✕ 원래 화면으로 돌아가요");
    }
    $("#mfull").onclick = () => full(!isFull());
    $("#mlgt").onclick = () => { const on = shell.classList.toggle("lgon"); $("#mlgt").classList.toggle("on", on); setTop(); };
    $("#mreq").onclick = () => { setReq(!MV.req, true); toast(MV.req ? "필수 23곡의 작곡가 17명만 보여요 (순번도 17명 안에서)" : "강의 음악가 33명을 모두 보여요"); };
    $("#mhide").onclick = () => { MV.hide = !MV.hide; $("#mhide").classList.toggle("on", MV.hide); if (!quiz) svg.classList.toggle("hide-names", MV.hide); toast(MV.hide ? "이름을 가렸어요 — 사진과 자리로 떠올려 보세요 (누르면 보여요)" : "이름을 다시 보여요"); };
    $("#mquiz").onclick = quizStart;
    const findGo = () => { const v = $("#mfind").value.trim(); if (!v) return; const n = NODES.find(x => x.n === v) || NODES.find(x => x.n.includes(v) || (x.en || "").toLowerCase().includes(v.toLowerCase())); if (n) { select(n.id, true); $("#mfind").blur(); } else toast("맵에 없는 이름이에요"); };
    $("#mfind").addEventListener("change", findGo);
    $("#mfind").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); findGo(); } });
    $("#mlegend").addEventListener("click", e => {
      const b = e.target.closest("[data-lt]"); if (!b) return;
      const k = b.dataset.lt;
      if (k === "_moves") { MV.moves = !MV.moves; b.classList.toggle("off", !MV.moves); svg.classList.toggle("nomoves", !MV.moves); return; }
      if (k === "_groups") { MV.groups = !MV.groups; b.classList.toggle("off", !MV.groups); svg.classList.toggle("nogroups", !MV.groups); return; }
      MV.off[k] = !MV.off[k]; b.classList.toggle("off", !!MV.off[k]);
      edgeEls.forEach(p => p.classList.toggle("off", !!MV.off[p.dataset.t]));
      select(MV.sel);
    });
    keyH = (e, typing) => {
      if (typing) { if (e.key === "Escape" && e.target.id === "mfind") { e.target.blur(); return true; } return false; }
      if (e.key === "Escape") { if (quiz) quizEnd(); else if (MV.sel) select(null); else if (isFull()) full(false); return true; }
      if (e.key === "+" || e.key === "=") { zc(1.25); return true; }
      if (e.key === "-") { zc(1 / 1.25); return true; }
      if (e.code === "KeyF") { full(!isFull()); return true; }
      if (e.code === "Digit0") { fit(true, true); return true; }
      return false;
    };

    /* 시작 */
    svg.classList.toggle("hide-names", MV.hide); svg.classList.toggle("nomoves", !MV.moves); svg.classList.toggle("nogroups", !MV.groups);
    edgeEls.forEach(p => p.classList.toggle("off", !!MV.off[p.dataset.t]));
    $$("[data-mm]").forEach(b => { b.classList.toggle("on", b.dataset.mm === MV.mode); b.setAttribute("aria-selected", b.dataset.mm === MV.mode); });
    svg.classList.toggle("epage", isEra());
    $("#mhint").textContent = isEra() ? HINT_ERA : HINT_GEO;
    const startId = sub && NODE[sub] ? sub : null;
    if (startFull) full(true, { instant: true, quiet: !(navigator.userActivation && navigator.userActivation.isActive) });
    else { document.body.classList.remove("mapfull"); fsExit(); }
    curP = layoutFor(MV.mode);   // 맵만 보기로 폭이 바뀐 뒤 배치
    place(curP); decor(); miniBuild();
    if (MV.cam[MV.mode] && !startId && !startFull) { cam = { ...MV.cam[MV.mode] }; applyCam(); } else fit(false);
    if (startId) { select(startId, false); focusNode(startId, .8); }
    else if (MV.sel && curP.pos[MV.sel]) select(MV.sel, false);
    else { MV.sel = null; setHash(); }
    let lastPer = perNow();
    new ResizeObserver(() => {
      if (isEra() && perNow() !== lastPer) {   // 화면 폭이 바뀌면 한 줄 카드 수를 다시 정함
        lastPer = perNow(); curP = layoutFor(MV.mode); place(curP); decor(); miniBuild();
        if (MV.sel) { select(MV.sel, false); focusNode(MV.sel); } else fit(false);
        return;
      }
      applyCam(); if (performance.now() < autoFitUntil) { if (MV.sel) focusNode(MV.sel); else fit(false); }
    }).observe(stage);
    new ResizeObserver(setTop).observe($("#mtop"));
  }

  /* ═════════ 나라·출생순 ═════════ */
  R.nations = (p, sub, anchor) => {
    const byNat = {};
    const slot = n => byNat[n] || (byNat[n] = { main: [], birth: [], other: [] });
    COMPOSERS.forEach(c => { slot(c.nat).main.push(c); if (c.birth && c.birth !== c.nat) slot(c.birth).birth.push(c); });
    PEOPLE.forEach(x => { if (byNat[x.nat]) byNat[x.nat].other.push(x); });
    const sortB = l => l.slice().sort((a, b) => bkey(a.id, a.y[0]) - bkey(b.id, b.y[0]));
    const natCard = n => {
      const d = byNat[n]; if (!d || !d.main.length) return "";
      const hot = n === "이탈리아";
      return `<div class="natcard ${hot ? "hot" : ""}" style="--c:${NAT_COLOR[n]}" id="nat-${n}"><h3>${n} <small>${d.main.length}명</small></h3>${hot ? `<p class="hotmsg">🔥 ‘이탈리아 출신 고르기’ 에타 5회</p>` : ""}
        <ul>${sortB(d.main).map(c => `<li><a href="#composers/${c.id}">${c.n}</a> <small class="muted">${c.y[0]}</small> ${eb(c.era)}${c.paris ? ` <span title="파리 활동">🗼</span>` : ""}${c.birth ? ` <small class="muted">(${c.birth} 출생)</small>` : ""}</li>`).join("")}
        ${d.birth.map(c => `<li class="muted"><a href="#composers/${c.id}">${c.n}</a> <small>— ${n}에서 태어나 ${c.nat}로 귀화</small></li>`).join("")}</ul>
        ${d.other.length ? `<p class="small muted" style="margin:6px 0 0">그 밖의 인물: ${d.other.map(x => esc(x.n)).join(", ")}</p>` : ""}</div>`;
    };
    const paris = COMPOSERS.filter(c => c.paris).sort((a, b) => b.paris - a.paris || a.y[0] - b.y[0]);
    const years = {}; COMPOSERS.forEach(c => { (years[c.y[0]] = years[c.y[0]] || []).push(c.n); });
    const twins = Object.keys(years).filter(y => years[y].length > 1);
    const chain = e => { const l = sortB(COMPOSERS.filter(c => c.era === e)); return `<div class="chain"><b style="color:${ERA[e].color}">${ERA_SHORT[e]}</b>${l.map(c => `<a class="cn" href="#composers/${c.id}">${c.n}<small>${c.y[0]}</small></a>`).join('<span class="arr">→</span>')}</div>`; };
    const minY = 1560, maxY = 1980, pc = y => ((y - minY) / (maxY - minY) * 100).toFixed(2);
    const bands = [["baroque", 1600, 1750], ["classical", 1750, 1827], ["romantic", 1827, 1900], ["post", 1900, 1980]];
    const life = sortB(COMPOSERS);
    p.innerHTML = `${pagehead("나라·출생순", "“시대 상관없이 나라별로 외우세요” — 에타 후기. 출신 고르기 · 활동지 고르기 · 출생순 나열이 매 학기 나와요.")}
    <div class="quick">${qbtn("quiz/order", "출생순 맞추기 게임", "순서 맞추기 10세트")}${qbtn("flash/nat", "국적 맞히기 카드", "이름 보고 나라 떠올리기")}${qbtn("quiz/multi/eta", "에타 복수선다형", "이탈리아·파리 고르기")}</div>
    <h2>🌍 나라별 음악가</h2>
    <div class="natgrid">${NAT_ORDER.map(natCard).join("")}</div>
    <div class="grid2">
      <section class="card"><h2>🗼 주로 파리에서 활동 <small>에타 3회</small></h2>
        <div>${paris.map(c => `<a class="pchip ${c.paris === 2 ? "main" : ""}" href="#composers/${c.id}"><b>${c.n}</b> <small>${c.nat}${c.paris === 1 ? " · 일부 시기" : ""}</small></a>`).join("")}</div>
        <p class="small muted">진한 칸 = 파리가 주 활동지 · 연한 칸 = 일부 시기 (리스트 1823~47 파리 / 벨리니는 파리에 묻힘). 쇼팽은 아버지가 프랑스인이지만 <b>폴란드</b> 출신!</p></section>
      <section class="card"><h2>🎻 빈(Wien)과 관련된 음악가</h2>
        <p>${["haydn", "mozart", "beethoven", "schubert"].map(id => `<a class="chip" href="#composers/${id}">${COMP[id].n}</a>`).join("")}</p>
        <p class="small">하이든·모차르트(<b>오스트리아</b>) + 베토벤(<b>독일</b> 본 → 1792 빈) = <b>빈 고전파</b><br>슈베르트 = <b>빈 토박이</b> · 리스트도 어린 시절 빈에서 공부(살리에리·체르니)</p></section>
    </div>
    <section class="card"><h2>🔢 시대별 출생 순서 <small>왼쪽부터 먼저 태어난 순</small></h2>
      ${["baroque", "classical", "romantic", "post"].map(chain).join("")}
      <p class="small">👯 같은 해 출생: ${twins.map(y => `<b>${y}</b> ${years[y].join("·")}`).join(" / ")} → 출생순 문제에서는 순서가 바뀌어도 정답</p>
      <p class="small muted">자료 오기 주의: Review의 베를리오즈 1809 → 실제 1803 / 브람스 1838 → 실제 1833 / 힌데미트 1896 → 실제 1895 (출생 순서는 같음)</p>
    </section>
    <section class="card"><h2>📏 생애 연표 <small>막대 = 태어난 해 ~ 세상을 떠난 해</small></h2>
      <div class="tblwrap"><div class="life" style="min-width:620px">
        <div class="life-bands">${bands.map(([e, a, b]) => `<div style="--c:${ERA[e].color};left:${pc(a)}%;width:${pc(b) - pc(a)}%"><span>${ERA_SHORT[e]}</span></div>`).join("")}</div>
        ${life.map(c => `<div class="life-row"><a class="life-name" href="#composers/${c.id}">${c.n} <small>${c.y[0]}</small></a><div class="life-track"><div class="life-bar" title="${c.n} ${c.y[0]}–${c.y[1]}" style="--c:${ERA[c.era].color};left:${pc(c.y[0])}%;width:${pc(c.y[1]) - pc(c.y[0])}%"></div></div></div>`).join("")}
        <div class="life-axis"><span></span><div class="axis">${[1600, 1650, 1700, 1750, 1800, 1850, 1900, 1950].map(y => `<span style="left:${pc(y)}%">${y}</span>`).join("")}</div></div>
      </div></div>
    </section>`;
    if (anchor) jump(anchor);
  };

  /* ═════════ 키워드 일람 ═════════ */
  const KS = { view: "terms", cat: "all", era: "all", sort: "abc", star: false, q: "" };
  const KVIEWS = [["terms", "용어 일람", KEYWORDS.length], ["works", "작품 → 작곡가", WORKS.length], ["aliases", "수식어 → 음악가", ALIASES.length], ["people", "그 밖의 인물", PEOPLE.length]];
  R.keywords = (p, sub, anchor) => {
    if (KVIEWS.some(v => v[0] === sub)) KS.view = sub;
    if (anchor) Object.assign(KS, { cat: "all", era: "all", star: false, q: "" });
    p.innerHTML = `${pagehead("키워드 일람", "시험에 나오는 용어 · 작품 · 수식어 · 인물을 한곳에. 🟥 가리개를 켜면 빨간 글씨가 가려지고, 누르면 하나씩 보여요.")}
    <div class="modetabs">${KVIEWS.map(([v, l, n]) => `<a class="mtab ${KS.view === v ? "on" : ""}" href="#keywords/${v}">${l} <small>${n}</small></a>`).join("")}</div>
    <div class="filters" id="kf"></div><div id="kwbody"></div>`;
    drawKwFilters(); drawKwBody();
    $("#kf").addEventListener("click", e => {
      const b = e.target.closest("[data-kf]"); if (!b) return;
      const k = b.dataset.kf;
      if (k === "cover") { toggleSet("cover"); return; }
      if (k === "star") KS.star = !KS.star; else KS[k] = b.dataset.v;
      drawKwFilters(); drawKwBody();
    });
    $("#kf").addEventListener("input", e => { if (e.target.id === "kq") { KS.q = e.target.value; drawKwBody(); } });
    if (anchor) jump(anchor);
  };
  const chipK = (k, v, l) => `<button class="chip ${KS[k] === v ? "on" : ""}" data-kf="${k}" data-v="${esc(v)}">${esc(l)}</button>`;
  function drawKwFilters() {
    const f = $("#kf"); if (!f) return;
    const cover = `<button class="chip ${S.set.cover ? "on" : ""}" data-kf="cover">🟥 가리개 ${S.set.cover ? "ON" : "OFF"}</button>`;
    const search = `<input class="finput" id="kq" placeholder="이 안에서 찾기" value="${esc(KS.q)}">`;
    if (KS.view === "terms") {
      const cats = [...new Set(KEYWORDS.map(k => k.c))];
      f.innerHTML = `<div class="frow"><span class="fl">분류</span>${chipK("cat", "all", "전체")}${cats.map(c => chipK("cat", c, c)).join("")}</div>
        <div class="frow"><span class="fl">시대</span>${chipK("era", "all", "전체")}${KW_ERAS.map(e => chipK("era", e, ERA_SHORT[e])).join("")}</div>
        <div class="frow"><span class="fl">정렬</span>${chipK("sort", "abc", "가나다순")}${chipK("sort", "era", "시대순")}<button class="chip ${KS.star ? "on" : ""}" data-kf="star">★ 별표만</button>${cover}</div>
        <div class="frow">${search}</div>`;
    } else f.innerHTML = `<div class="frow">${search}${cover}</div>`;
  }
  function drawKwBody() {
    const b = $("#kwbody");
    const toks = KS.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const m = s => toks.every(t => strip(s).toLowerCase().includes(t));
    const none = `<p class="muted">찾는 내용이 없어요.</p>`;
    if (KS.view === "terms") {
      const list = KEYWORDS.map((k, i) => Object.assign({ i }, k)).filter(k => (KS.cat === "all" || k.c === KS.cat) && (KS.era === "all" || k.e === KS.era) && (!KS.star || S.star["kw:" + k.k]) && m(k.k + " " + k.d + " " + k.c));
      if (!list.length) { b.innerHTML = none; return; }
      const groups = [];
      if (KS.sort === "abc") {
        list.sort((x, y) => x.k.localeCompare(y.k, "ko"));
        list.forEach(k => { const g = cho(k.k); let G = groups.find(x => x.g === g); if (!G) groups.push(G = { g, l: [] }); G.l.push(k); });
      } else KW_ERAS.forEach(e => { const l = list.filter(k => k.e === e); if (l.length) groups.push({ g: ERA_SHORT[e], l }); });
      b.innerHTML = `<div class="jumpbar">${groups.map((G, gi) => `<button data-jg="${gi}">${G.g}</button>`).join("")}<span class="muted small">&nbsp;${list.length}개</span></div>
        <div class="kwl">${groups.map((G, gi) => `<h3 class="kwh" id="kg-${gi}">${G.g}</h3>${G.l.map(k => `<div class="kw" id="kw-${k.i}">${starBtn("kw:" + k.k)}<b class="term">${esc(k.k)}</b> ${eb(k.e)}<span class="cat">${esc(k.c)}</span><div class="def">${fmt(k.d)}</div></div>`).join("")}`).join("")}</div>`;
      b.querySelector(".jumpbar").addEventListener("click", e => { const a = e.target.closest("[data-jg]"); if (a) $("#kg-" + a.dataset.jg).scrollIntoView({ behavior: "smooth", block: "start" }); });
    } else if (KS.view === "works") {
      const list = WORKS.map((w, i) => ({ w: w[0], c: w[1], i })).filter(x => m(x.w + " " + x.c));
      b.innerHTML = list.length ? `<div class="card"><p class="small muted" style="margin-top:0">에타 기출 ‘음악가 – 곡 바르게 연결하기’ 대비. 가리개를 켜면 작곡가가 가려져요. <a href="#flash/works">카드로 외우기 →</a></p>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>작품</th><th>작곡가</th></tr></thead><tbody>${list.map(x => `<tr id="w-${x.i}"><td>${esc(x.w)}</td><td><span class="kc">${esc(x.c)}</span>${COMPN[x.c] ? ` <a class="small" href="#composers/${COMPN[x.c].id}">노트</a>` : ""}</td></tr>`).join("")}</tbody></table></div></div>` : none;
    } else if (KS.view === "aliases") {
      const list = ALIASES.map((a, i) => ({ a: a[0], c: a[1], i })).filter(x => m(x.a + " " + x.c));
      b.innerHTML = list.length ? `<div class="card"><p class="small muted" style="margin-top:0">“○○의 아버지”, “○○의 왕” 같은 수식어는 O/X 바꿔치기 단골이에요. <a href="#flash/alias">카드로 외우기 →</a></p>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>수식어</th><th>음악가</th></tr></thead><tbody>${list.map(x => `<tr id="a-${x.i}"><td>${esc(x.a)}</td><td><b class="kc">${esc(x.c)}</b>${COMPN[x.c] ? ` <a class="small" href="#composers/${COMPN[x.c].id}">노트</a>` : ""}</td></tr>`).join("")}</tbody></table></div></div>` : none;
    } else {
      const list = PEOPLE.map((x, i) => Object.assign({ i }, x)).filter(x => m(x.n + " " + x.nat + " " + x.one));
      b.innerHTML = list.length ? `<div class="card"><p class="small muted" style="margin-top:0">음악가 노트에 따로 없는 인물이에요. 이름과 한 줄만 알아 두면 돼요.</p>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>인물</th><th>국적</th><th>생몰</th><th>한 줄 정리</th></tr></thead><tbody>${list.map(x => `<tr id="p-${x.i}"><td><b>${esc(x.n)}</b></td><td><span class="kc">${esc(x.nat)}</span></td><td class="small">${esc(x.y)}</td><td>${esc(x.one)}</td></tr>`).join("")}</tbody></table></div></div>` : none;
    }
  }

  /* ═════════ 비교·함정 ═════════ */
  R.compare = (p, sub, anchor) => {
    const cmp = (c, i) => {
      const keep = c.h.map((h, j) => h !== "" || c.r.some(r => r[j]));
      return `<section class="card" id="cmp-${i}"><h2>${esc(c.t)}</h2><div class="tblwrap"><table class="tbl"><thead><tr>${c.h.filter((_, j) => keep[j]).map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${c.r.map(row => `<tr>${row.filter((_, j) => keep[j]).map((x, j) => j === 0 ? `<th>${fmt(x)}</th>` : `<td>${fmt(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
    };
    p.innerHTML = `${pagehead("비교·함정", "헷갈리는 짝은 표로 비교하고, O/X 함정만 따로 모았어요.")}
    <div class="filters"><div class="frow"><span class="fl">바로가기</span><button class="chip" data-jump="traps">🪤 함정 ${TRAPS.length}개</button>${COMPARE.map((c, i) => `<button class="chip" data-jump="cmp-${i}">${esc(c.t)}</button>`).join("")}</div></div>
    <section class="card" id="traps"><h2>🪤 헷갈리는 함정 ${TRAPS.length}개 <small>카드를 누르면 정답</small></h2>
      <div class="tbar"><button class="btn ghost" id="topen">전부 열기</button><button class="btn ghost" id="tclose">전부 닫기</button><button class="btn ghost" id="tshuf">🔀 섞기</button><a class="btn ghost" href="#flash/trap">카드로 외우기</a></div>
      <div class="traps" id="tgrid">${TRAPS.map(([q, a], i) => `<button class="trap-card" id="t-${i}"><span class="tq">Q. ${esc(q)}</span><span class="ta">${fmt(a)}</span></button>`).join("")}</div>
    </section>
    ${COMPARE.map(cmp).join("")}`;
    const grid = $("#tgrid");
    grid.addEventListener("click", e => { const c = e.target.closest(".trap-card"); if (c) c.classList.toggle("open"); });
    $("#topen").onclick = () => $$(".trap-card").forEach(c => c.classList.add("open"));
    $("#tclose").onclick = () => $$(".trap-card").forEach(c => c.classList.remove("open"));
    $("#tshuf").onclick = () => { shuffle($$(".trap-card")).forEach(c => { c.classList.remove("open"); grid.appendChild(c); }); toast("섞었어요"); };
    if (anchor) jump(anchor); else if (sub === "traps") jump("traps");
  };

  /* ═════════ 에타 기출 ═════════ */
  R.eta = p => {
    const n = t => Q[t].filter(q => q.eta).length;
    p.innerHTML = `${pagehead("에타 기출 모음", `에브리타임 시험정보 캡처 16장에서 겹치는 내용을 합쳐 ${EXAM.raw.length}개로 정리했어요. 정답은 눌러야 보여요.`)}
    <div class="quick">${qbtn("quiz/ox/eta", "에타 정오형 풀기", n("ox") + "문제")}${qbtn("quiz/short/eta", "에타 단답형 풀기", n("short") + "문제")}${qbtn("quiz/multi/eta", "에타 복수선다형", n("multi") + "문제")}</div>
    <section class="card"><div class="tbar"><button class="btn ghost" id="eopen">정답 모두 보기</button><button class="btn ghost" id="eclose">모두 가리기</button></div>
      <ol class="etalist" id="elist">${EXAM.raw.map(r => `<li><p>${esc(r[0])}</p><button class="ans">정답 보기</button><div class="ansv">→ ${fmt(r[1])}</div></li>`).join("")}</ol>
    </section>`;
    $("#elist").addEventListener("click", e => {
      const b = e.target.closest(".ans"); if (b) { b.parentElement.classList.add("open"); return; }
      const v = e.target.closest(".ansv"); if (v && !e.target.closest(".k")) v.parentElement.classList.remove("open");
    });
    $("#eopen").onclick = () => $$("#elist li").forEach(li => li.classList.add("open"));
    $("#eclose").onclick = () => $$("#elist li").forEach(li => li.classList.remove("open"));
  };

  /* ═════════ 문제 풀기 ═════════ */
  const QS = { src: "all", topics: {}, n: 20, order: "rand", undone: false };
  const MODES = [["ox", "정오형 O/X"], ["short", "단답형"], ["multi", "복수선다형"], ["order", "순서 맞추기"], ["song", "🎬 필수곡 → 작곡가"], ["region", "🗺 작곡가 나라"], ["mock", "모의고사"], ["wrong", "오답노트"], ["bm", "🔖 북마크"], ["log", "풀이 기록"], ["stats", "내 통계"]];
  R.quiz = (p, sub, extra) => {
    const resume = sub === "resume" && S.sess && S.sess.ids;
    const compQ = sub === "comp" && COMP[extra];
    const revQ = sub === "rev" && extra ? String(extra).split(".") : null;
    const mode = resume || compQ || revQ ? "" : MODES.some(m => m[0] === sub) ? sub : "ox";
    const wn = Object.keys(S.wrong).length;
    p.innerHTML = `${pagehead("문제 풀기", `에타 기출 + 강의자료 기반 예상 문제(강조 글씨 문제 포함) 총 ${Q.ox.length + Q.short.length + Q.multi.length + Q.order.length}개 · 푼 기록은 자동 저장`)}
    <div class="modetabs">${MODES.map(([m, l]) => `<a class="mtab ${m === mode ? "on" : ""}" href="#quiz/${m}">${l}${Q[m] ? ` <small>${Q[m].length}</small>` : m === "wrong" && wn ? ` <small>${wn}</small>` : m === "bm" ? ` <small data-bmcount>${bmCount() || ""}</small>` : ""}</a>`).join("")}</div>
    <div id="qarea"></div>`;
    const area = $("#qarea");
    if (resume) { const sv = S.sess; runSession(area, sv.ids.map(QBYID).filter(Boolean), sv.title, sv); }
    else if (revQ) { const st = RV_STEPS.find(s => s.id === revQ[0]); let its = st ? shuffle(rvItems(st.id)) : []; if (+revQ[1]) its = its.slice(0, +revQ[1]); if (its.length) runSession(area, its, `Review ${st.t} 문제`); else area.innerHTML = `<div class="card"><p>이 부분 문제가 아직 없어요.</p><a class="btn" href="#review">← Review 따라가기</a></div>`; }
    else if (compQ) { const c = COMP[extra], its = shuffle(compItems(c)); if (its.length) runSession(area, its, `${c.n} 문제`); else area.innerHTML = `<div class="card"><p>${esc(c.n)}에 대한 문제가 아직 없어요.</p><a class="btn" href="#composers/${c.id}">← ${esc(c.n)} 카드로</a></div>`; }
    else if (mode === "order") setupOrder(area);
    else if (mode === "song") setupSong(area, null, extra);
    else if (mode === "region") setupRegion(area);
    else if (mode === "mock") setupMock(area, extra);
    else if (mode === "wrong") showWrong(area);
    else if (mode === "bm") showBm(area);
    else if (mode === "log") showLog(area);
    else if (mode === "stats") showStats(area);
    else setupBasic(area, mode, extra);
  };
  function filterPool(type, o) { return Q[type].filter(q => (o.src === "all" || (o.src === "eta" ? q.eta : o.src === "hl" ? q.hl : !q.eta)) && (!Object.keys(o.topics).length || o.topics[q.t]) && (!o.undone || !S.done[q.id])); }
  function pickBasic(type, o) { let l = filterPool(type, o); if (o.order === "rand") l = shuffle(l); if (o.n) l = l.slice(0, o.n); return l; }
  function setupBasic(area, type, extra) {
    const pool = Q[type], etaN = pool.filter(q => q.eta).length, hlN = pool.filter(q => q.hl).length;
    if (extra === "eta") { runSession(area, pickBasic(type, { src: "eta", topics: {}, n: 0, order: "seq", undone: false }), `에타 기출 ${TYPE_NAME[type]}`); return; }
    if (extra === "hl") { runSession(area, pickBasic(type, { src: "hl", topics: {}, n: type === "ox" ? 33 : 0, order: "rand", undone: false }), `강의자료 강조 ${TYPE_NAME[type]}`); return; }
    const chip = (k, v, l, on) => `<button class="chip ${on ? "on" : ""}" data-qs="${k}" data-v="${v}">${l}</button>`;
    const tops = Object.keys(TOPICS).filter(t => pool.some(q => q.t === t));
    area.innerHTML = `${resumeCard()}<div class="card setup"><h2>${TYPE_NAME[type]} 문제 고르기</h2>
      <div class="frow"><span class="fl">출처</span>${chip("src", "all", `전체 ${pool.length}`, QS.src === "all")}${chip("src", "eta", `에타 기출 ${etaN}`, QS.src === "eta")}${chip("src", "pred", `예상 문제 ${pool.length - etaN}`, QS.src === "pred")}${hlN ? chip("src", "hl", `<span class="hldot"></span>강의자료 강조 ${hlN}`, QS.src === "hl") : ""}</div>
      <div class="frow"><span class="fl">주제</span>${chip("topic", "all", "전체", !Object.keys(QS.topics).length)}${tops.map(t => chip("topic", t, `${TOPICS[t]} <small>${pool.filter(q => q.t === t).length}</small>`, !!QS.topics[t])).join("")}</div>
      <div class="frow"><span class="fl">문제 수</span>${[10, 20, 33, 0].map(n => chip("n", n, n ? n + "문제" : "전부", QS.n === n)).join("")}</div>
      <div class="frow"><span class="fl">순서</span>${chip("order", "rand", "무작위", QS.order === "rand")}${chip("order", "seq", "차례대로", QS.order === "seq")}</div>
      <div class="frow"><label class="chk"><input type="checkbox" id="undone" ${QS.undone ? "checked" : ""}> 아직 한 번도 못 맞힌 문제만</label></div>
      <p class="muted" id="pcount"></p>
      <button class="btn big" id="qstart">시작하기 ▶</button>
    </div>`;
    const upd = () => { const n = filterPool(type, QS).length; $("#pcount").textContent = `조건에 맞는 문제 ${n}개 중 ${QS.n && QS.n < n ? QS.n : n}개를 풀어요.`; };
    upd();
    area.querySelector(".setup").addEventListener("click", e => {
      const b = e.target.closest("[data-qs]"); if (!b) return;
      const k = b.dataset.qs, v = b.dataset.v;
      if (k === "topic") { if (v === "all") QS.topics = {}; else if (QS.topics[v]) delete QS.topics[v]; else QS.topics[v] = 1; }
      else if (k === "n") QS.n = +v; else QS[k] = v;
      setupBasic(area, type);
    });
    $("#undone").addEventListener("change", e => { QS.undone = e.target.checked; upd(); });
    $("#qstart").onclick = () => { const items = pickBasic(type, QS); if (!items.length) { toast("조건에 맞는 문제가 없어요"); return; } runSession(area, items, TYPE_NAME[type]); };
  }

  /* ═════════ 필수 23곡 · 나라 맞히기 ═════════ */
  const REQ = W.REQ || [];
  const REQ_C = [...new Set(REQ.filter(r => r.c).map(r => r.c))].map(id => COMP[id]).filter(Boolean);   // 필수 작곡가 (출생순)
  REQ_C.sort((a, b) => bkey(a.id, a.y[0]) - bkey(b.id, b.y[0]));
  const RQS = { set: "req", hide: false, era: "all", ask: "song", film: false };
  const reqStat = (k, id, ok) => { const s = S.req[k] = S.req[k] || {}, v = s[id] = s[id] || [0, 0]; v[1]++; if (ok) v[0]++; save("req"); };
  const reqOf = id => REQ.filter(r => r.c === id);
  const wkLbl = r => r.wk.includes("-") ? `강의 [${r.wk}]` : `${r.wk}주차`;
  const reqLine = r => `${esc(r.t)}${r.d ? ` <small class="muted">${esc(r.d)}</small>` : ""}`;
  const chipQ = (k, v, l) => `<button class="chip ${RQS[k] === v ? "on" : ""}" data-rq="${k}" data-v="${v}">${l}</button>`;
  const RQ_ERAS = ["baroque", "classical", "romantic", "post"];
  REQ.forEach(r => Object.assign(r, (W.REQ_AUDIO || {})[r.id]));
  const REQ_BY = {}; REQ.forEach(r => { REQ_BY[r.id] = r; });

  /* ═════════ 앱 안에서 바로 듣기 (화면 아래 작은 플레이어) ═════════ */
  const AP = (() => {
    const a = new Audio(); a.preload = "none";
    let cur = null, hide = false, queue = null, wantSt = null;
    const bar = document.createElement("div"); bar.id = "aplayer"; bar.hidden = true;
    bar.innerHTML = `<button class="ap-pp" aria-label="재생 / 일시정지">▶</button>
      <div class="ap-mid"><div class="ap-t"></div><div class="ap-row"><input type="range" class="ap-seek" min="0" max="1000" value="0" aria-label="재생 위치"><span class="ap-time">0:00</span></div></div>
      <div class="ap-side"><button class="ap-b ap-re" title="처음부터">⏮</button><button class="ap-b ap-next" title="다음 곡" hidden>⏭</button><a class="ap-src" target="_blank" rel="noopener">출처</a></div>
      <button class="ap-x" aria-label="플레이어 닫기">✕</button>`;
    document.body.appendChild(bar);
    const $b = s => bar.querySelector(s), seek = $b(".ap-seek");
    const t2 = s => !isFinite(s) ? "-:--" : `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
    const label = r => { const c = r.c && COMP[r.c]; return `<b>${esc(r.t)}</b>${r.d ? ` <small>${esc(r.d)}</small>` : ""}<span class="ap-sub"> · ${c ? esc(c.n) : "작곡가 없음"} · 🎬 ${esc(r.film)}${r.an ? ` · ${esc(r.an)}` : ""}</span>`; };
    function draw() {
      if (!cur) return;
      $b(".ap-t").innerHTML = hide ? `<b>🎧 무슨 곡일까요?</b><span class="ap-sub"> · 다 듣고 아래에서 고르세요</span>` : label(cur) + (queue ? `<span class="ap-sub"> · 이어 듣기 ${queue.i + 1}/${queue.l.length}</span>` : "");
      const src = $b(".ap-src"); src.hidden = hide; src.href = cur.pg || "#"; src.title = `연주: ${cur.by || "-"} · ${cur.lic || ""} · 위키미디어 공용`;
      $b(".ap-next").hidden = !queue;
      sync();
    }
    function sync() {
      const on = cur && !a.paused;
      $b(".ap-pp").textContent = on ? "⏸" : "▶";
      document.body.classList.toggle("ap-on", !bar.hidden);
      const lq = document.getElementById("lqpp"); if (lq) lq.textContent = on ? "⏸ 멈춤" : "▶ 듣기";
      $$("[data-play]").forEach(b => { const me = cur && b.dataset.play === cur.id && !hide; b.classList.toggle("playing", !!(me && on)); const i = b.querySelector(".pi"); if (i) i.textContent = me && on ? "⏸" : "🎧"; });
    }
    function play(r, o = {}) {
      if (!r || !r.au) return false;
      if (!o.keepQueue) queue = null;
      hide = !!o.hide;
      const st = o.st != null ? o.st : (r.st || 0);
      if (cur !== r) { cur = r; a.src = r.au; wantSt = st; seek.value = 0; $b(".ap-time").textContent = "불러오는 중…"; a.load(); }
      else if (o.st != null || o.restart) { if (a.readyState >= 1) a.currentTime = st; else wantSt = st; }
      bar.hidden = false; draw();
      a.play().catch(() => { sync(); });
      return true;
    }
    a.addEventListener("loadedmetadata", () => { if (wantSt) { try { a.currentTime = Math.min(wantSt, a.duration - 5); } catch (e) { /* 무시 */ } } wantSt = null; });
    a.addEventListener("timeupdate", () => { if (!a.duration) return; if (document.activeElement !== seek) seek.value = Math.round(a.currentTime / a.duration * 1000); $b(".ap-time").textContent = `${t2(a.currentTime)} / ${t2(a.duration)}`; });
    a.addEventListener("waiting", () => { $b(".ap-time").textContent = "불러오는 중…"; });
    ["play", "pause"].forEach(ev => a.addEventListener(ev, sync));
    a.addEventListener("ended", () => { if (queue && queue.i + 1 < queue.l.length) { queue.i++; play(queue.l[queue.i], { keepQueue: true, st: 0 }); } else { queue = null; draw(); } });
    a.addEventListener("error", () => { if (!cur || !a.src) return; $b(".ap-time").textContent = "재생 실패"; toast("음원을 불러오지 못했어요 — 인터넷 연결을 확인하거나 유튜브로 들어 보세요"); sync(); });
    seek.addEventListener("input", () => { if (a.duration) a.currentTime = seek.value / 1000 * a.duration; });
    $b(".ap-pp").onclick = () => toggle();
    $b(".ap-re").onclick = () => { if (cur) { a.currentTime = 0; a.play().catch(() => {}); } };
    $b(".ap-next").onclick = () => { if (queue) a.dispatchEvent(new Event("ended")); };
    $b(".ap-x").onclick = () => stop();
    function toggle(r) {
      if (r && r !== cur) return play(r);
      if (!cur) return false;
      if (r && hide) { hide = false; draw(); }
      if (a.paused) a.play().catch(() => {}); else a.pause();
      return true;
    }
    function stop() { a.pause(); a.removeAttribute("src"); a.load(); cur = null; queue = null; hide = false; bar.hidden = true; sync(); }
    function playAll(list) { const l = list.filter(r => r.au); if (!l.length) return; queue = { l, i: 0 }; play(l[0], { keepQueue: true, st: 0 }); }
    /* 아이폰·태블릿: 사용자가 누른 순간 짧은 무음을 한 번 재생해 두면, 그 뒤엔 타이머로 곡을 바꿔도 소리가 남 */
    let silent = null;
    function unlock() {
      if (cur || !a.paused) return;
      try {
        if (!silent) {
          const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
          w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
          v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
          silent = URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
        }
        a.src = silent; const p = a.play(); if (p && p.then) p.then(() => { if (!cur) a.pause(); }).catch(() => {});
      } catch (e) { /* 무시 */ }
    }
    return {
      play, toggle, stop, playAll, sync, unlock,
      reveal() { if (hide) { hide = false; draw(); } },
      leave() { if (hide) stop(); },          // 듣고 맞히기 중에 다른 화면으로 가면 멈춤 (답이 보이지 않게)
      get cur() { return cur; }, get paused() { return a.paused; }
    };
  })();
  /* 어디서든 data-play="곡 id" 버튼을 누르면 재생/멈춤 */
  document.addEventListener("click", e => { const b = e.target.closest("[data-play]"); if (!b) return; e.preventDefault(); AP.toggle(REQ_BY[b.dataset.play]); });
  const pbtn = (r, txt, cls) => r.au ? `<button class="pbtn ${cls || ""}" data-play="${r.id}" title="앱 안에서 바로 듣기" aria-label="${esc(r.t)} 바로 듣기"><span class="pi">🎧</span>${txt ? " " + txt : ""}</button>` : "";

  /* 작곡가 → 나라: 유럽 지도 모양 나라 칸을 눌러서 답하기 · 맞힌 사람은 그 나라 칸에 사진이 쌓임 */
  const RMAP = ["uk", "fr", "no", "de", "it", "pl", "cz", "at", "hu", "ru"];
  const rmXY = r => ({ x: (AT.REG[r].ax - 14) * 9 + 120, y: (AT.REG[r].ay + 6) * 7 + 70 });
  function setupRegion(area, retry) {
    const base = RQS.set === "req" ? REQ_C : COMPOSERS.slice().sort((a, b) => bkey(a.id, a.y[0]) - bkey(b.id, b.y[0]));
    const list = retry && retry.length ? retry : base;
    let queue = shuffle(list), qi = 0, first = 0, waiting = false, advT = 0;
    const missed = [], tried = new Set(), placed = {};
    area.innerHTML = `<div class="card rq-set">
        <div class="frow"><span class="fl">누구를</span>${chipQ("set", "req", `필수곡 작곡가 ${REQ_C.length}명`)}${chipQ("set", "all", `강의 음악가 ${COMPOSERS.length}명`)}</div>
        <div class="frow"><label class="chk"><input type="checkbox" id="rqhide" ${RQS.hide ? "checked" : ""}> 나라 이름 가리기 (지도 위치로만 맞히기)</label>${retry ? `<span class="muted small">· 틀린 ${list.length}명만 다시</span>` : ""}</div>
      </div>
      <div class="rq-wrap">
        <div class="card rq-q" id="rqq"></div>
        <div class="card rq-mapc"><svg id="rqmap" class="${RQS.hide ? "hide" : ""}" viewBox="0 0 1000 800" role="group" aria-label="나라 고르기 지도">
          <text class="rsea" x="270" y="150">북 해</text><text class="rsea" x="40" y="420">대서양</text><text class="rsea" x="600" y="770">지 중 해</text>
          ${RMAP.map(r => { const { x, y } = rmXY(r), g = AT.REG[r]; return `<g class="rt" data-r="${r}" transform="translate(${x},${y})" style="--c:${g.c}" tabindex="0" role="button" aria-label="${esc(g.n)}"><rect x="-95" y="-62" width="190" height="124" rx="26"></rect><text class="rtn" y="-24">${esc(g.n)}</text><text class="rtq" y="-20">?</text><g class="rta"></g></g>`; }).join("")}
        </svg></div>
      </div>`;
    const svg = $("#rqmap"), q = $("#rqq");
    const tile = r => $(`.rt[data-r="${r}"]`, svg);
    const regOf = c => AT.NAT_REG[c.nat] || "de";
    function put(c) {   // 맞힌(또는 정답 확인한) 사람을 그 나라 칸에 사진으로 놓기
      const r = regOf(c), l = placed[r] = placed[r] || []; if (l.includes(c.id)) return; l.push(c.id);
      $(".rta", tile(r)).innerHTML = l.map((id, k) => { const m = NODE[id], x = -68 + (k % 5) * 34, y = 12 + Math.floor(k / 5) * 34; return `<g transform="translate(${x},${y})"><title>${esc(m.n)}</title><circle r="15" fill="${eraColor(m.era)}"></circle><text dy=".35em">${esc(ini(m).slice(0, 1))}</text>${m.img ? `<image href="${esc(m.img)}" x="-13" y="-13" width="26" height="26" clip-path="url(#rqclip)" preserveAspectRatio="xMidYMin slice" onerror="this.remove()"></image>` : ""}</g>`; }).join("");
    }
    svg.insertAdjacentHTML("afterbegin", `<defs><clipPath id="rqclip" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>`);
    function ask() {
      clearTimeout(advT); waiting = false;
      $$(".rt", svg).forEach(t => t.classList.remove("ok", "bad", "ans"));
      if (qi >= queue.length) { end(); return; }
      const c = queue[qi], n = NODE[c.id];
      q.innerHTML = `<div class="rq-prog"><span>${Math.min(qi + 1, queue.length)} / ${queue.length}</span><span>첫 번에 맞힘 <b>${first}</b></span></div>
        <div class="rq-who">${ava(n, "lg nc")}<div><h2>${esc(c.n)}</h2><p class="muted">${esc(c.en)}</p><p>${eb(c.era)} <span class="muted">${c.y[0]}–${c.y[1]}</span></p></div></div>
        <p class="rq-ask">어느 나라 음악가일까요? <small class="muted">지도에서 나라를 누르세요</small></p><div class="rq-fb" id="rqfb"></div>`;
    }
    function pick(r) {
      if (waiting || qi >= queue.length) return;
      const c = queue[qi], ans = regOf(c), ok = r === ans, again = tried.has(c.id);
      tried.add(c.id); waiting = true;
      const av = $(".rq-who .ava", q); if (av) av.classList.remove("nc");   // 답한 뒤에만 나라 색을 보여 줌
      if (ok && !again) first++;
      if (!ok) { if (!again) { missed.push(c); queue.push(c); } }
      reqStat("r", c.id, ok);
      tile(r).classList.add(ok ? "ok" : "bad"); if (!ok) tile(ans).classList.add("ans");
      put(c);
      const pieces = reqOf(c.id), trap = c.trap && /국적|출신|출생|태생|활동/.test(c.trap) ? c.trap : "";
      $("#rqfb").innerHTML = `<p class="rq-res ${ok ? "ok" : "bad"}">${ok ? "⭕ 맞아요" : `❌ 아니에요 — 정답은 <b>${esc(c.nat)}</b>`}</p>
        <p><b>${esc(c.n)}</b> = ${esc(c.nat)}${c.birth ? ` · ${esc(c.birth)}에서 태어남` : ""}${c.act ? ` · 활동: ${esc(c.act)}` : ""}</p>
        ${trap ? `<p class="small">⚠ ${fmt(trap)}</p>` : ""}
        ${pieces.length ? `<p class="small">${pieces.map(p => `🎬 ${reqLine(p)} — 「${esc(p.film)}」 ${pbtn(p, "", "xs")}`).join("<br>")}</p>` : ""}
        <button class="btn" id="rqnext">다음 ▶ <small>(Enter)</small></button>`;
      $("#rqnext").onclick = next;
      $("#rqfb").onclick = e => { if (!e.target.closest("#rqnext")) clearTimeout(advT); };   // 듣기 등을 누르면 자동으로 넘어가지 않음
      if (ok) advT = setTimeout(next, 1500);
    }
    function next() { clearTimeout(advT); qi++; ask(); }
    function end() {
      const n = list.length;
      q.innerHTML = `<div class="rq-end"><h2>🎯 첫 번에 맞힘 ${first} / ${n}</h2>
        <p class="muted">${first === n ? "전부 맞혔어요! 지도에 모인 사진으로 한 번 더 훑어보세요." : "틀린 사람은 한 번 더 물어봤어요. 지도에 모인 사진으로 나라별로 다시 확인해 보세요."}</p>
        ${missed.length ? `<p><b>헷갈린 사람</b></p><ul class="rq-miss">${missed.map(c => `<li>${ava(NODE[c.id], "sm")}<b>${esc(c.n)}</b> → ${esc(c.nat)}</li>`).join("")}</ul>` : ""}
        <div class="qbtns">${missed.length ? `<button class="btn" id="rqretry">틀린 ${missed.length}명만 다시</button>` : ""}<button class="btn ghost" id="rqagain">처음부터 다시</button><a class="btn ghost" href="#quiz/song">🎬 필수곡 → 작곡가 퀴즈</a></div></div>`;
      if ($("#rqretry")) $("#rqretry").onclick = () => setupRegion(area, missed.slice());
      $("#rqagain").onclick = () => setupRegion(area);
      $$(".rt", svg).forEach(t => t.classList.remove("ok", "bad", "ans"));
    }
    svg.addEventListener("click", e => { const t = e.target.closest(".rt"); if (t) pick(t.dataset.r); });
    svg.addEventListener("keydown", e => { const t = e.target.closest(".rt"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(t.dataset.r); } });
    area.querySelector(".rq-set").addEventListener("click", e => { const b = e.target.closest("[data-rq]"); if (!b) return; RQS[b.dataset.rq] = b.dataset.v; setupRegion(area); });
    $("#rqhide").addEventListener("change", e => { RQS.hide = e.target.checked; svg.classList.toggle("hide", RQS.hide); });
    keyH = (e, typing) => { if (typing) return false; if ((e.key === "Enter" || e.key === " ") && waiting && $("#rqnext")) { next(); return true; } return false; };
    ask();
  }

  /* 필수곡 → 작곡가 (영화 → 작곡가) · 보기 4개 */
  function setupSong(area, retry, extra) {
    if (extra === "listen") RQS.ask = "listen";
    AP.leave();
    const film = RQS.ask === "film", listen = RQS.ask === "listen";
    const okEra = r => RQS.era === "all" || r.era === RQS.era;
    const base = REQ.filter(r => (listen ? r.au : r.c && COMP[r.c]) && okEra(r));
    const list = retry && retry.length ? retry : base;
    let queue = shuffle(list), qi = 0, first = 0, waiting = false, advT = 0;
    const missed = [], tried = new Set();
    const eraN = e => REQ.filter(r => (listen ? r.au : r.c) && r.era === e).length;
    const cName = r => r.c ? COMP[r.c].n : "작곡가 없음";
    area.innerHTML = `<div class="card rq-set">
        <div class="frow"><span class="fl">묻는 것</span>${chipQ("ask", "song", "🎼 곡 → 작곡가")}${chipQ("ask", "film", "🎬 영화 → 작곡가")}${chipQ("ask", "listen", "🎧 듣고 맞히기")}</div>
        <div class="frow"><span class="fl">시대</span>${chipQ("era", "all", `전체 ${REQ.filter(r => listen ? r.au : r.c).length}곡`)}${RQ_ERAS.map(e => chipQ("era", e, `${ERA_SHORT[e]} ${eraN(e)}`)).join("")}</div>
        ${film || listen ? "" : `<div class="frow"><label class="chk"><input type="checkbox" id="sqfilm" ${RQS.film ? "checked" : ""}> 🎬 영화 이름도 힌트로 보기</label></div>`}
        ${listen ? `<p class="small muted">음원은 위키미디어 공용 파일이라 인터넷이 있어야 해요. 「울게 하소서」와 「왈츠 2번」은 공개 음원이 없어서 빠져요.</p>` : ""}
        ${retry ? `<p class="muted small">틀린 ${list.length}곡만 다시</p>` : ""}
      </div>
      <div class="card sq-q" id="sqq"></div>
      ${reqBoard()}`;
    const q = $("#sqq");
    function opts(r) {   // 정답 + 같은 시대 2명(있으면) + 다른 시대 → 4개
      const others = REQ_C.filter(c => c.id !== r.c), same = shuffle(others.filter(c => c.era === r.era)).slice(0, 2);
      const rest = shuffle(others.filter(c => !same.includes(c)));
      return shuffle([COMP[r.c], ...same, ...rest.slice(0, 3 - same.length)]);
    }
    function lopts(r) {  // 듣고 맞히기: 곡 4개 (같은 시대 2곡 + 다른 시대)
      const others = REQ.filter(p => p.au && p !== r), same = shuffle(others.filter(p => p.era === r.era)).slice(0, 2);
      const rest = shuffle(others.filter(p => !same.includes(p)));
      return shuffle([r, ...same, ...rest.slice(0, 3 - same.length)]);
    }
    function ask() {
      clearTimeout(advT); waiting = false;
      if (qi >= queue.length) { end(); return; }
      const r = queue[qi];
      const head = `<div class="rq-prog"><span>${qi + 1} / ${queue.length}</span><span>첫 번에 맞힘 <b>${first}</b></span></div>`;
      if (listen) {
        q.innerHTML = `${head}<h2 class="sq-t">🎧 무슨 곡일까요?</h2>
          <div class="lq-ctl"><button class="pbtn big" id="lqpp">⏸ 멈춤</button><button class="btn ghost" id="lqre">⏮ 처음부터</button><span class="small muted">Space = 재생/멈춤</span></div>
          <p class="sq-ask">곡과 작곡가를 고르세요</p>
          <div class="sq-opts lq">${lopts(r).map((p, k) => `<button class="sq-o lq-o" data-r="${p.id}"><span class="num">${k + 1}</span><b>${esc(p.t)}</b><small>${esc(cName(p))}</small></button>`).join("")}</div>
          <div class="rq-fb" id="sqfb"></div>`;
        $("#lqpp").onclick = () => AP.toggle();
        $("#lqre").onclick = () => AP.play(r, { hide: !waiting, st: 0 });
        AP.play(r, { hide: true, restart: true });
        return;
      }
      const os = opts(r);
      q.innerHTML = `${head}
        <div class="sq-meta">${eb(r.era)} <span class="muted">${wkLbl(r)}</span></div>
        ${film ? `<h2 class="sq-t">🎬 「${esc(r.film)}」</h2><p class="sq-ask">이 영화에 나온 곡의 작곡가는?</p>`
               : `<h2 class="sq-t">🎼 ${esc(r.t)}</h2>${r.d ? `<p class="muted">${esc(r.d)}</p>` : ""}${RQS.film ? `<p class="sq-hint">🎬 영화 「${esc(r.film)}」</p>` : ""}<p class="sq-ask">누구의 곡일까요?</p>`}
        <div class="sq-opts">${os.map((c, k) => `<button class="sq-o" data-c="${c.id}"><span class="num">${k + 1}</span>${ava(NODE[c.id], "md")}<b>${esc(c.n)}</b></button>`).join("")}</div>
        <div class="rq-fb" id="sqfb"></div>`;
    }
    function pick(v) {
      if (waiting || qi >= queue.length) return;
      const r = queue[qi], ok = listen ? v === r.id : v === r.c, again = tried.has(r.id), c = r.c && COMP[r.c];
      tried.add(r.id); waiting = true;
      if (ok && !again) first++;
      if (!ok && !again) { missed.push(r); queue.push(r); }
      reqStat(listen ? "l" : "s", r.id, ok);
      const key = listen ? "r" : "c", right = listen ? r.id : r.c;
      $$(".sq-o", q).forEach(b => { b.disabled = true; b.classList.toggle("ok", b.dataset[key] === right); b.classList.toggle("bad", b.dataset[key] === v && !ok); });
      if (listen) AP.reveal();
      const ans = listen ? `${esc(r.t)} · ${esc(cName(r))}` : esc(c.n);
      $("#sqfb").innerHTML = `<p class="rq-res ${ok ? "ok" : "bad"}">${ok ? "⭕ 맞아요" : `❌ 아니에요 — 정답은 <b>${ans}</b>`}</p>
        <p>${c ? `<b>${esc(c.n)}</b> <small class="muted">${esc(c.nat)} · ${ERA_SHORT[c.era]}</small>` : `<b>작곡가 없음</b> <small class="muted">중세 교회 성가</small>`} — ${reqLine(r)}<br>🎬 영화 「${esc(r.film)}」 · ${wkLbl(r)}${listen && r.an ? ` <small class="muted">(${esc(r.an)})</small>` : ""}</p>
        <div class="qbtns">${listen ? "" : pbtn(r, "바로 듣기")}<a class="ytb" href="${ytUrl(r.yt)}" target="_blank" rel="noopener">▶ 유튜브에서 듣기</a><button class="btn" id="sqnext">다음 ▶ <small>(Enter)</small></button></div>`;
      $("#sqnext").onclick = next;
      $("#sqfb").onclick = e => { if (!e.target.closest("#sqnext")) clearTimeout(advT); };   // 바로 듣기 등을 누르면 자동으로 넘어가지 않음
      AP.sync();
      if (ok && !listen) advT = setTimeout(next, 1700);   // 듣기 문제는 더 들을 수 있게 자동으로 넘기지 않음
    }
    function next() { clearTimeout(advT); qi++; ask(); }
    function end() {
      const n = list.length;
      if (listen) AP.stop();
      q.innerHTML = `<div class="rq-end"><h2>🎯 첫 번에 맞힘 ${first} / ${n}</h2>
        ${missed.length ? `<p><b>헷갈린 곡</b></p><ul class="rq-miss">${missed.map(r => `<li>${r.c ? ava(NODE[r.c], "sm") : ""}<span>${reqLine(r)} → <b>${esc(cName(r))}</b> <small class="muted">「${esc(r.film)}」</small></span>${pbtn(r, "", "xs")}</li>`).join("")}</ul>` : `<p class="muted">전부 맞혔어요! 아래 표에서 작곡가를 가리고 한 번 더 떠올려 보세요.</p>`}
        <div class="qbtns">${missed.length ? `<button class="btn" id="sqretry">틀린 ${missed.length}곡만 다시</button>` : ""}<button class="btn ghost" id="sqagain">처음부터 다시</button><a class="btn ghost" href="#quiz/region">🗺 작곡가 나라 맞히기</a></div></div>`;
      if ($("#sqretry")) $("#sqretry").onclick = () => setupSong(area, missed.slice());
      $("#sqagain").onclick = () => setupSong(area);
    }
    q.addEventListener("click", e => { const b = e.target.closest(".sq-o"); if (b) pick(listen ? b.dataset.r : b.dataset.c); });
    area.querySelector(".rq-set").addEventListener("click", e => { const b = e.target.closest("[data-rq]"); if (!b) return; RQS[b.dataset.rq] = b.dataset.v; setupSong(area); });
    if ($("#sqfilm")) $("#sqfilm").addEventListener("change", e => { RQS.film = e.target.checked; const h = $(".sq-hint", q); if (!waiting && qi < queue.length) { if (RQS.film && !h) ask(); else if (!RQS.film && h) h.remove(); } });
    bindBoard(area);
    keyH = (e, typing) => {
      if (typing) return false;
      if (listen && e.key === " ") { AP.toggle(); return true; }
      if ((e.key === "Enter" || e.key === " ") && waiting && $("#sqnext")) { next(); return true; }
      const d = +e.key; if (!waiting && d >= 1 && d <= 4) { const b = $$(".sq-o", q)[d - 1]; if (b) { pick(listen ? b.dataset.r : b.dataset.c); return true; } }
      return false;
    };
    if (!list.length) { q.innerHTML = `<p>이 시대에는 들을 수 있는 곡이 없어요.</p>`; return; }
    ask();
  }
  /* 슬라이드처럼 시대별로 정리한 필수 23곡 표 (작곡가 가리기 가능) */
  function reqBoard() {
    const cols = ["medieval", ...RQ_ERAS].map(e => {
      const l = REQ.filter(r => r.era === e); if (!l.length) return "";
      const E = ERA[e] || {};
      return `<div class="sb-col" style="--c:${E.color || "#888"}"><h3>${ERA_SHORT[e]}<small>${esc(E.period || "")}</small></h3>${l.map(r => `<div class="sb-it"><div class="sb-t">${reqLine(r)}</div><div class="sb-c">${r.c ? `${ava(NODE[r.c], "sm")}<span class="k">${esc(COMP[r.c].n)}</span>` : `<span class="k">작곡가 없음 (중세 교회 성가)</span>`}</div><div class="sb-f">🎬 ${esc(r.film)} <span class="muted">· ${wkLbl(r)}</span></div><div class="sb-p">${pbtn(r, "듣기", "sm")}<a class="ytl" href="${ytUrl(r.yt)}" target="_blank" rel="noopener" title="유튜브 검색 결과를 새 창으로">유튜브</a></div></div>`).join("")}</div>`;
    }).join("");
    return `<div class="card sq-board" id="sqboard"><div class="sb-head"><h2>📋 필수 23곡 한눈에 보기 <small class="muted">강의 정리 슬라이드 순서</small></h2><div class="sb-acts"><button class="btn" id="sball">🎧 순서대로 이어 듣기</button><button class="btn ghost" id="sbmem">🙈 작곡가 가리기</button></div></div><p class="small muted">🎧 = 앱 안에서 바로 재생 (위키미디어 공용 음원 · 인터넷 필요) · 「울게 하소서」와 쇼스타코비치 「왈츠 2번」은 공개 음원이 없어 유튜브로만 들을 수 있어요.</p><div class="sb-grid">${cols}</div></div>`;
  }
  function bindBoard(area) {
    const bd = $("#sqboard", area); if (!bd) return;
    $("#sball", bd).onclick = () => { AP.playAll(REQ); toast("필수곡을 슬라이드 순서대로 이어서 틀어요"); };
    $("#sbmem", bd).onclick = () => { const on = bd.classList.toggle("mem"); $$(".k.show", bd).forEach(k => k.classList.remove("show")); $("#sbmem", bd).textContent = on ? "👀 다시 보기" : "🙈 작곡가 가리기"; };
    bd.addEventListener("click", e => { const k = e.target.closest(".k"); if (k && bd.classList.contains("mem") && !document.body.classList.contains("cover")) { k.classList.toggle("show"); e.preventDefault(); } });
  }

  /* 한 문제씩 푸는 화면 (O/X · 주관식 · 모두 고르시오 · 순서) */
  function runSession(area, items, title, resume) {
    let i = 0, right = 0, done = false;
    const log = [];
    if (resume) { i = resume.i || 0; right = resume.right || 0; (resume.log || []).forEach(([id, ok, u]) => { const it = QBYID(id); if (it) log.push({ it, ok: !!ok, u }); }); }
    else archiveSess();
    const persist = nextI => { S.sess = { title, ids: items.map(x => x.id), i: nextI, right, log: log.map(l => [l.it.id, l.ok ? 1 : 0, l.u || ""]), at: Date.now() }; save("sess"); };
    const hints = { ox: "단축키: O 또는 ← 또는 1 = O · X 또는 → 또는 2 = X · Enter = 다음", short: "Enter = 확인 · 한 번 더 Enter = 다음 문제", multi: "숫자 1~9 = 보기 선택 · Enter = 확인 / 다음", order: "보기를 빠른 순서대로 누르기 · 같은 해(동갑)는 순서가 바뀌어도 정답 · Enter = 다음" };
    function body(it) {
      if (it.type === "ox") return `<p class="qtext">${esc(it.q)}</p><div class="oxbtns"><button class="o" data-a="1" aria-label="O">O</button><button class="x" data-a="0" aria-label="X">X</button></div>`;
      if (it.type === "short") return `<p class="qtext">${esc(it.q)}</p><input class="sinput" id="sin" autocomplete="off" placeholder="답을 쓰고 Enter"><div class="qbtns"><button class="btn" id="sok">확인</button><button class="btn ghost" id="sno">모르겠어요</button></div>`;
      if (it.type === "multi") return `<p class="qtext">${esc(it.q)} <small class="muted">(맞는 것을 모두 고르기 · 지난 학기 부분점수 없음)</small></p><div class="mopts">${it.opts.map((o, j) => `<label class="mopt"><input type="checkbox" value="${j}"><span class="num">${j + 1}</span>${esc(o)}</label>`).join("")}</div><div class="qbtns"><button class="btn" id="mok">확인</button></div>`;
      return `<p class="qtext">${esc(it.q)} <small class="muted">(빠른 것부터 차례로 누르세요)</small></p><div class="opool" id="opool">${shuffle(it.items.map((_, j) => j)).map(j => `<button class="ochip" data-j="${j}">${esc(it.items[j][0])}</button>`).join("")}</div><ol class="oans" id="oans"></ol><div class="qbtns"><button class="btn" id="ook" disabled>확인</button><button class="btn ghost" id="orst">다시 놓기</button></div>`;
    }
    function draw() {
      done = false;
      const it = items[i];
      area.innerHTML = `<div class="qwrap"><div class="qtop"><b>${esc(title)}</b><span>${i + 1} / ${items.length}</span><span id="qright">맞힘 ${right}</span><button class="link" id="qquit">그만하고 결과 보기</button></div>
        <div class="qprog"><i style="width:${i / items.length * 100}%"></i></div>
        <div class="qcard"><div class="qmeta">${it.t ? tb(it.t) : ""}${it.type !== "order" ? (it.eta ? '<span class="eta">에타 기출</span>' : it.hl ? '<span class="hlb" title="강의자료에서 색깔로 강조된 글씨로 만든 문제">강의자료 강조</span>' : '<span class="pred">예상 문제</span>') : ""}${S.wrong[it.id] ? `<span class="cnt">✗ 전에 ${S.wrong[it.id]}번 틀림</span>` : ""}${bmBtn(it.id)}</div>${body(it)}<div class="fb" id="fb"></div></div>
        <p class="kbd">${hints[it.type]} · ${it.type === "short" ? "찍었거나 헷갈리면 🔖 북마크" : "B = 🔖 북마크 (찍은 문제 표시)"}</p></div>`;
      $("#qquit").onclick = finish;
      bind(it);
      const kh = keyH;
      keyH = (e, typing) => { if (!typing && e.code === "KeyB") { toggleBm(it.id); return true; } return kh ? kh(e, typing) : false; };
      persist(i);
    }
    function judge(it, ok, user) {
      done = true;
      if (ok) right++;
      record(it, ok);
      log.push({ it, ok, u: user });
      persist(i + 1);
      const fb = $("#fb");
      fb.innerHTML = `<div class="verdict ${ok ? "ok" : "ng"}">${ok ? "⭕ 정답!" : "❌ 아쉬워요"}</div>${ok ? "" : `<p class="ansline">정답: <span class="okc">${esc(answerText(it))}</span></p>`}${it.exp ? `<div class="exp">${fmt(it.exp)}</div>` : ""}
        <div class="qbtns">${!ok && it.type === "short" && user ? `<button class="btn ghost" id="qfix">제 답도 맞아요 (정답 처리)</button>` : ""}<button class="btn" id="qnext">${i + 1 < items.length ? "다음 문제 →" : "결과 보기"}</button></div>`;
      $("#qnext").onclick = next;
      const fx = $("#qfix");
      if (fx) fx.onclick = () => { fixRight(it); right++; log[log.length - 1].ok = true; persist(i + 1); fx.remove(); const v = fb.querySelector(".verdict"); v.className = "verdict ok"; v.textContent = "⭕ 정답으로 처리했어요"; $("#qright").textContent = "맞힘 " + right; };
      $("#qright").textContent = "맞힘 " + right;
      renderTabs();
    }
    function next() { if (!done) return; done = false; i++; if (i >= items.length) finish(); else draw(); }
    function bind(it) {
      if (it.type === "ox") {
        const pick = a => { if (done) return; $$(".oxbtns button").forEach(b => { b.disabled = true; if (+b.dataset.a === a) b.classList.add("pick"); }); judge(it, a === it.a, a ? "O" : "X"); };
        $$(".oxbtns button").forEach(b => { b.onclick = () => pick(+b.dataset.a); });
        keyH = (e, typing) => {
          if (typing) return false;
          if (done) { if (e.key === "Enter" || e.key === " ") { next(); return true; } return false; }
          if (e.code === "KeyO" || e.key === "ArrowLeft" || e.key === "1") { pick(1); return true; }
          if (e.code === "KeyX" || e.key === "ArrowRight" || e.key === "2") { pick(0); return true; }
          return false;
        };
      } else if (it.type === "short") {
        const inp = $("#sin");
        const submit = giveup => {
          if (done) return;
          const v = inp.value.trim();
          if (!giveup && !v) { inp.focus(); return; }
          inp.disabled = true; $("#sok").disabled = true; $("#sno").disabled = true;
          judge(it, !giveup && shortOk(it, v), giveup ? "" : v);
        };
        $("#sok").onclick = () => submit(false); $("#sno").onclick = () => submit(true);
        keyH = e => { if (e.key !== "Enter") return false; if (done) { next(); return true; } if (e.target === inp) { submit(false); return true; } return false; };
        inp.focus({ preventScroll: true });
      } else if (it.type === "multi") {
        const submit = () => {
          if (done) return;
          const boxes = $$(".mopts input"), sel = boxes.filter(b => b.checked).map(b => +b.value);
          if (!sel.length) { toast("하나 이상 고르세요"); return; }
          boxes.forEach(b => { b.disabled = true; }); $("#mok").disabled = true;
          $$(".mopt").forEach((lab, j) => { const isA = it.a.includes(j), pk = sel.includes(j); if (isA && pk) lab.classList.add("right"); else if (isA) lab.classList.add("miss"); else if (pk) lab.classList.add("wrongpick"); });
          judge(it, sameSet(sel, it.a), sel.map(j => it.opts[j]).join(", "));
        };
        $("#mok").onclick = submit;
        keyH = (e, typing) => {
          if (typing) return false;
          if (e.key === "Enter") { if (done) next(); else submit(); return true; }
          const d = +e.key;
          if (!done && d >= 1 && d <= it.opts.length) { const b = $$(".mopts input")[d - 1]; b.checked = !b.checked; return true; }
          return false;
        };
      } else {
        const pool = $("#opool"), ans = $("#oans"), ok = $("#ook");
        const upd = () => { ok.disabled = pool.children.length > 0; };
        pool.onclick = e => { const b = e.target.closest(".ochip"); if (!b || done) return; const li = document.createElement("li"); li.appendChild(b); ans.appendChild(li); upd(); };
        ans.onclick = e => { const b = e.target.closest(".ochip"); if (!b || done) return; const li = b.parentElement; pool.appendChild(b); li.remove(); upd(); };
        $("#orst").onclick = () => { if (done) return; $$(".ochip", ans).forEach(b => pool.appendChild(b)); ans.innerHTML = ""; upd(); };
        ok.onclick = () => {
          if (done) return;
          const chips = $$(".ochip", ans), seq = chips.map(b => +b.dataset.j), r = seq.map(j => it.items[j][1]);
          const sorted = r.slice().sort((a, b) => a - b);
          chips.forEach((b, k) => b.classList.add(r[k] === sorted[k] ? "okc" : "ngc"));
          ok.disabled = true; $("#orst").disabled = true;
          judge(it, r.every((v, k) => k === 0 || v >= r[k - 1]), seq.map(j => it.items[j][0]).join(" → "));
        };
        keyH = e => { if (done && e.key === "Enter") { next(); return true; } return false; };
      }
    }
    function finish() {
      keyH = null;
      const n = log.length, pct = n ? Math.round(right / n * 100) : 0, wrongs = log.filter(l => !l.ok);
      S.sess = null; save("sess");
      if (n) addLog({ kind: "q", title, n, right, items: log.map(l => [l.it.id, l.ok ? 1 : 0, l.u || ""]) });
      const bms = log.filter(l => S.bm[l.it.id]);
      area.innerHTML = `<div class="card result tape"><h2>${esc(title)} — 결과</h2>
        <div class="score"><b>${right}</b> / ${n} <small>(${pct}%)</small></div><p>${n ? comment(pct) : "푼 문제가 없어요."}</p>
        <div class="tbar">${wrongs.length ? `<button class="btn" id="rw">틀린 ${wrongs.length}문제만 다시 풀기</button>` : ""}${bms.length ? `<button class="btn ghost" id="rb">🔖 북마크한 ${bms.length}문제 다시 풀기</button>` : ""}<button class="btn ghost" id="ra">같은 문제 다시 풀기</button><a class="btn ghost" href="#quiz/wrong">오답노트</a><a class="btn ghost" href="#quiz/log">풀이 기록</a></div>
        <p class="small muted">이번 결과는 ‘풀이 기록’에 저장됐어요. 찍어서 맞힌 문제는 거기서도 🔖 북마크할 수 있어요.</p>
        ${bms.length ? `<h3>🔖 북마크한 문제</h3><ol class="review">${bms.map(l => `<li>${reviewInner(l.it)}<p class="small muted">내 답: ${esc(l.u || "—")} · ${l.ok ? '<span class="okc">맞힘</span>' : '<span class="ngc">틀림</span>'}</p></li>`).join("")}</ol>` : ""}
        ${wrongs.length ? `<h3>틀린 문제 복습</h3><ol class="review">${wrongs.map(l => `<li>${reviewInner(l.it)}${l.u ? `<p class="small muted">내 답: ${esc(l.u)}</p>` : ""}</li>`).join("")}</ol>` : ""}</div>`;
      const rw = $("#rw"); if (rw) rw.onclick = () => runSession(area, wrongs.map(l => l.it), title + " (틀린 문제)");
      $("#ra").onclick = () => runSession(area, shuffle(items), title);
      const rb = $("#rb"); if (rb) rb.onclick = () => runSession(area, bms.map(l => l.it), title + " (북마크)");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (!items.length) { area.innerHTML = `<p class="muted">풀 문제가 없어요.</p>`; return; }
    if (i >= items.length) { finish(); return; }
    draw();
    window.scrollTo({ top: 0 });
  }

  function setupOrder(area) {
    area.innerHTML = `${resumeCard()}<div class="card setup"><h2>순서 맞추기 <small>${Q.order.length}세트</small></h2>
      <p class="muted">‘음악가 출생순 나열’은 에타 기출 유형이에요. 같은 해에 태어난 음악가는 순서가 바뀌어도 정답이에요.</p>
      <button class="btn big" id="oall">전부 풀기 ▶</button>
      <ul class="olist">${Q.order.map((it, i) => `<li><button class="link" data-oi="${i}">${esc(it.q)}</button> <small class="muted">${it.items.length}개</small> ${S.done[it.id] ? '<span class="okc">✓ 맞힘</span>' : ""}${S.wrong[it.id] ? '<span class="cnt"> ✗ 오답노트</span>' : ""}</li>`).join("")}</ul></div>`;
    $("#oall").onclick = () => runSession(area, shuffle(Q.order), "순서 맞추기");
    area.querySelector(".olist").addEventListener("click", e => { const b = e.target.closest("[data-oi]"); if (b) runSession(area, [Q.order[+b.dataset.oi]], "순서 맞추기"); });
  }

  function pickMix(pool, n, etaN) {
    const eta = shuffle(pool.filter(q => q.eta)).slice(0, etaN);
    const rest = shuffle(pool.filter(q => !eta.includes(q))).slice(0, n - eta.length);
    return shuffle(eta.concat(rest));
  }
  /* 모의고사: 이번 공지 형식 (정오형 33 · 단답형 5 · 복수선다형 4) · 푸는 중인 답은 자동 저장 */
  const MOCK = { ox: 33, sh: 5, mu: 4 };
  function setupMock(area, extra) {
    area.oninput = null; area.onchange = null;
    if (extra === "resume" && S.mocksv) { runMock(area, S.mocksv); return; }
    if (extra === "hl" && !S.mocksv) { runMock(area, null, "hl"); return; }
    const hist = S.hist.slice(-10).reverse();
    const hrow = h => h.v === 2
      ? `<tr><td>${esc(h.d)}${h.hl ? ' <span class="hlb sm">강조</span>' : ""}</td><td>${h.ox}/${h.oxn}</td><td>${h.sh}/${h.shn}</td><td>${h.mu}/${h.mun}</td><td><b>${h.s}</b>/60</td><td>${mmss(h.t)}</td></tr>`
      : `<tr><td>${esc(h.d)}</td><td>${h.ox}/35</td><td>${h.sh / 2}/4</td><td>${h.mu / 3}/4</td><td><b>${h.s}</b>/60 <small class="muted">(옛 형식)</small></td><td>${mmss(h.t)}</td></tr>`;
    area.innerHTML = `${S.mocksv ? mockResumeCard() : ""}<div class="card setup tape"><h2>실전 모의고사 <small>이번 공지 형식</small></h2>
      <div class="tblwrap"><table class="tbl"><thead><tr><th>유형</th><th>문항</th></tr></thead><tbody>${EXAM.format.map(f => `<tr><td>${esc(f.type)}</td><td>${f.n}</td></tr>`).join("")}</tbody></table></div>
      <p class="muted">공지대로 정오형 33 · 단답형 5 · 복수선다형 4 = 42문항이에요. 에타 기출과 예상 문제를 섞어 매번 새로 뽑아요 (정오형 12문제, 단답형·복수선다형 각 2문제는 에타 기출). 다 풀고 ‘제출’을 누르면 채점돼요.</p>
      <p class="muted">💾 푸는 중에 창을 닫아도 <b>고른 답과 시간이 저장</b>돼서 나중에 이어서 풀 수 있어요. 찍은 문제는 문제 옆 <b>🔖</b>를 눌러 표시해 두세요.</p>
      <p class="small muted">배점은 공지되지 않았어요. 그래서 지난 학기 배점(정오형 1 · 단답형 2 · 복수선다형 3점) 비율로 계산해 60점 만점으로 바꿔 보여 드려요.</p>
      <div class="mstarts"><button class="btn big" id="mstart">${S.mocksv ? "새로 시작하기" : "시작하기 ▶"}</button><button class="btn big hlbtn" id="mstart2">강조 단어 집중 모의고사 ▶</button></div>
      <p class="small muted">✏️ <b>강조 단어 집중</b> = 강의자료에서 <b>색깔로 강조된 글씨</b>만 골라 교수님 출제 방식(정오형 함정 · 용어 단답 · 모두 고르기)으로 만든 문제 ${Q.ox.filter(q => q.hl).length + Q.short.filter(q => q.hl).length + Q.multi.filter(q => q.hl).length}개에서 같은 형식(33 · 5 · 4)으로 뽑아요.</p>
      ${hist.length ? `<h3>지난 기록</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>날짜</th><th>정오형</th><th>단답형</th><th>복수선다형</th><th>60점 환산</th><th>시간</th></tr></thead><tbody>${hist.map(hrow).join("")}</tbody></table></div>` : ""}
    </div>`;
    const go = kind => { if (S.mocksv && !confirm("풀던 모의고사가 있어요. 새로 시작하면 풀던 답은 지워져요. 새로 시작할까요?")) return; runMock(area, null, kind); };
    $("#mstart").onclick = () => go(); $("#mstart2").onclick = () => go("hl");
  }
  function runMock(area, sv, kind) {
    if (sv) kind = sv.kind;
    const isHl = kind === "hl", hlOnly = l => l.filter(q => q.hl);
    area.oninput = null; area.onchange = null;
    const byIds = a => (a || []).map(QBYID).filter(Boolean);
    const ox = sv ? byIds(sv.ox) : isHl ? pickMix(hlOnly(Q.ox), MOCK.ox, 0) : pickMix(Q.ox, MOCK.ox, 12), sh = sv ? byIds(sv.sh) : isHl ? pickMix(hlOnly(Q.short), MOCK.sh, 0) : pickMix(Q.short, MOCK.sh, 2), mu = sv ? byIds(sv.mu) : isHl ? pickMix(hlOnly(Q.multi), MOCK.mu, 0) : pickMix(Q.multi, MOCK.mu, 2);
    const TOTAL = ox.length + sh.length + mu.length, MAXP = ox.length + sh.length * 2 + mu.length * 3;
    const t0 = Date.now() - (sv ? (sv.el || 0) * 1000 : 0);
    let answered = 0, submitted = false, saveT = null, tick = 0;
    area.innerHTML = `<div class="mock">
      <div class="mockbar"><b>${isHl ? "강조 단어 모의고사" : "모의고사"}</b><span>⏱ <span id="mtime">${mmss((Date.now() - t0) / 1000)}</span></span><span id="mans">0 / ${TOTAL} 답함</span><span class="small" title="창을 닫아도 답이 남아요">💾 자동 저장 중</span><button class="btn" id="msub">제출</button></div>
      <div id="mres"></div>
      ${sv ? `<p class="small muted" style="text-align:center">${whenStr(sv.at)}에 풀던 답을 불러왔어요.</p>` : ""}
      <section class="card"><h2>Ⅰ. 정오형 (O/X) <small>${ox.length}문항</small></h2><ol>${ox.map((it, k) => `<li id="mo${k}"><p>${esc(it.q)} ${bmBtn(it.id, true)}</p><div class="oxsel"><label><input type="radio" name="mo${k}" value="1"> O</label><label><input type="radio" name="mo${k}" value="0"> X</label></div><div class="mfb"></div></li>`).join("")}</ol></section>
      <section class="card"><h2>Ⅱ. 단답형 <small>${sh.length}문항 · 정확한 글자로</small></h2><ol>${sh.map((it, k) => `<li id="ms${k}"><p>${esc(it.q)} ${bmBtn(it.id, true)}</p><input class="sinput" data-ms="${k}" autocomplete="off" placeholder="답 입력"><div class="mfb"></div></li>`).join("")}</ol></section>
      <section class="card"><h2>Ⅲ. 복수선다형 <small>${mu.length}문항 · 맞는 것을 모두 고르기</small></h2><ol>${mu.map((it, k) => `<li id="mm${k}"><p>${esc(it.q)} ${bmBtn(it.id, true)}</p><div class="mopts">${it.opts.map((o, j) => `<label class="mopt"><input type="checkbox" name="mm${k}" value="${j}"><span class="num">${j + 1}</span>${esc(o)}</label>`).join("")}</div><div class="mfb"></div></li>`).join("")}</ol></section>
      <p style="text-align:center"><button class="btn big" id="msub2">제출하고 채점하기</button></p>
    </div>`;
    if (sv && sv.a) Object.keys(sv.a).forEach(key => { /* 저장된 답 되살리기 */
      const v = sv.a[key], kind = key[1], k = key.slice(2);
      if (kind === "o") { const r = $(`input[name="${key}"][value="${v}"]`); if (r) r.checked = true; }
      else if (kind === "s") { const inp = $(`[data-ms="${k}"]`); if (inp) inp.value = v; }
      else if (kind === "m" && Array.isArray(v)) v.forEach(j => { const c = $(`input[name="${key}"][value="${j}"]`); if (c) c.checked = true; });
    });
    const snap = () => {
      const a = {};
      ox.forEach((_, k) => { const c = $(`input[name="mo${k}"]:checked`); if (c) a["mo" + k] = c.value; });
      sh.forEach((_, k) => { const v = $(`[data-ms="${k}"]`).value; if (v.trim()) a["ms" + k] = v; });
      mu.forEach((_, k) => { const sel = $$(`input[name="mm${k}"]:checked`).map(x => +x.value); if (sel.length) a["mm" + k] = sel; });
      return a;
    };
    const persist = () => {
      if (submitted || !$("#mtime")) return;
      S.mocksv = { kind: isHl ? "hl" : "", ox: ox.map(x => x.id), sh: sh.map(x => x.id), mu: mu.map(x => x.id), a: snap(), el: Math.round((Date.now() - t0) / 1000), at: Date.now() };
      save("mocksv");
    };
    mockTimer = setInterval(() => {
      const el = $("#mtime"); if (!el) { clearInterval(mockTimer); mockTimer = null; return; }
      el.textContent = mmss((Date.now() - t0) / 1000);
      if (++tick % 5 === 0) persist();
    }, 1000);
    const countAns = () => {
      let n = 0;
      ox.forEach((_, k) => { if ($(`input[name="mo${k}"]:checked`)) n++; });
      sh.forEach((_, k) => { if ($(`[data-ms="${k}"]`).value.trim()) n++; });
      mu.forEach((_, k) => { if ($(`input[name="mm${k}"]:checked`)) n++; });
      answered = n; $("#mans").textContent = `${n} / ${TOTAL} 답함`;
      clearTimeout(saveT); saveT = setTimeout(persist, 250);
    };
    area.oninput = countAns; area.onchange = countAns;
    countAns(); persist();
    const markLi = (id, ok, txt) => { const li = $("#" + id); li.classList.add(ok ? "ok" : "ng"); li.querySelector(".mfb").innerHTML = `<b class="${ok ? "okc" : "ngc"}">${ok ? "✓ 정답" : "✗ 오답"}</b> ${esc(txt)}`; };
    const submit = () => {
      if (submitted) return;
      countAns();
      if (answered < TOTAL && !confirm(`아직 ${TOTAL - answered}문항이 비어 있어요. 그래도 제출할까요?`)) return;
      submitted = true; clearInterval(mockTimer); mockTimer = null; clearTimeout(saveT);
      S.mocksv = null; save("mocksv");
      const secs = Math.round((Date.now() - t0) / 1000);
      let cox = 0, csh = 0, cmu = 0;
      const litems = [];
      ox.forEach((it, k) => { const c = $(`input[name="mo${k}"]:checked`); const ok = !!c && +c.value === it.a; if (ok) cox++; record(it, ok); litems.push([it.id, ok ? 1 : 0, c ? (c.value === "1" ? "O" : "X") : ""]); markLi("mo" + k, ok, `정답 ${it.a ? "O" : "X"} — ${it.exp}`); });
      sh.forEach((it, k) => { const v = $(`[data-ms="${k}"]`).value; const ok = shortOk(it, v); if (ok) csh++; record(it, ok); litems.push([it.id, ok ? 1 : 0, v.trim()]); markLi("ms" + k, ok, `정답: ${it.a}${it.exp ? " — " + it.exp : ""}`); });
      mu.forEach((it, k) => {
        const sel = $$(`input[name="mm${k}"]:checked`).map(x => +x.value), ok = sameSet(sel, it.a);
        if (ok) cmu++; record(it, ok); litems.push([it.id, ok ? 1 : 0, sel.map(j => it.opts[j]).join(", ")]);
        $$(`#mm${k} .mopt`).forEach((lab, j) => { const isA = it.a.includes(j), pk = sel.includes(j); if (isA && pk) lab.classList.add("right"); else if (isA) lab.classList.add("miss"); else if (pk) lab.classList.add("wrongpick"); });
        markLi("mm" + k, ok, `정답: ${it.a.map(j => it.opts[j]).join(", ")}${it.exp ? " — " + it.exp : ""}`);
      });
      $$(".mock input").forEach(x => { x.disabled = true; });
      $("#msub").disabled = true; $("#msub2").disabled = true;
      const s60 = Math.round((cox + csh * 2 + cmu * 3) / MAXP * 600) / 10;
      const right = cox + csh + cmu;
      const bmn = ox.concat(sh, mu).filter(it => S.bm[it.id]).length;
      $("#mres").innerHTML = `<div class="card result tape"><h2>채점 결과</h2><div class="score"><b>${s60}</b> / 60 <small>(환산)</small></div>
        <p>정오형 ${cox}/${ox.length} · 단답형 ${csh}/${sh.length} · 복수선다형 ${cmu}/${mu.length} · 전체 ${right}/${TOTAL}문항 정답 · ⏱ ${mmss(secs)}</p>
        <p class="small muted">60점 환산 = 지난 학기 배점(1 · 2 · 3점) 비율로 계산한 값이에요. 실제 배점은 공지되지 않았어요.</p><p>${comment(s60 / 60 * 100)}</p>
        ${bmn ? `<p>🔖 이번 시험에서 북마크한 문제 <b>${bmn}</b>개 — <a href="#quiz/bm">북마크에서 다시 보기</a></p>` : ""}
        <div class="tbar"><button class="btn" id="mnew">새 모의고사</button><a class="btn ghost" href="#quiz/wrong">오답노트 보기</a><a class="btn ghost" href="#quiz/log">풀이 기록</a></div></div>`;
      $("#mnew").onclick = () => { setupMock(area); window.scrollTo(0, 0); };
      S.hist.push({ v: 2, hl: isHl, d: nowStr(), ox: cox, oxn: ox.length, sh: csh, shn: sh.length, mu: cmu, mun: mu.length, s: s60, t: secs });
      if (S.hist.length > 30) S.hist = S.hist.slice(-30);
      save("hist");
      addLog({ kind: "mock", title: isHl ? "강조 단어 모의고사" : "실전 모의고사", n: TOTAL, right, s: s60, sec: secs, items: litems });
      renderTabs();
      $("#mres").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    $("#msub").onclick = submit; $("#msub2").onclick = submit;
  }

  function showWrong(area) {
    const ids = Object.keys(S.wrong).filter(QBYID).sort((a, b) => S.wrong[b] - S.wrong[a]);
    if (!ids.length) { area.innerHTML = `<div class="sticky green"><h2>오답노트가 비어 있어요 🎉</h2><p>문제를 풀다 틀리면 자동으로 여기에 모여요. 한 번 맞히면 저절로 빠져요.</p><a class="btn" href="#quiz/ox">O/X 풀러 가기</a></div>`; return; }
    area.innerHTML = `<div class="card"><h2>오답노트 <small>${ids.length}문제 · 많이 틀린 순</small></h2>
      <div class="tbar"><button class="btn big" id="wgo">전부 다시 풀기 ▶</button><button class="btn ghost" id="wgo10">많이 틀린 10문제만</button><button class="btn ghost" id="wclr">오답노트 비우기</button></div>
      <p class="small muted">다시 풀어서 맞히면 자동으로 빠져요.</p>
      <ol class="review">${ids.map(id => `<li><span class="cnt">✗ ${S.wrong[id]}번 틀림</span> ${reviewInner(QBYID(id))}<button class="link small" data-wdel="${id}">목록에서 빼기</button></li>`).join("")}</ol></div>`;
    $("#wgo").onclick = () => runSession(area, shuffle(ids.map(QBYID)), "오답 다시 풀기");
    $("#wgo10").onclick = () => runSession(area, ids.slice(0, 10).map(QBYID), "많이 틀린 10문제");
    $("#wclr").onclick = () => { if (confirm("오답노트를 모두 비울까요?")) { S.wrong = {}; save("wrong"); route(); } };
    area.querySelector(".review").addEventListener("click", e => { const b = e.target.closest("[data-wdel]"); if (!b) return; delete S.wrong[b.dataset.wdel]; save("wrong"); b.closest("li").remove(); renderTabs(); toast("오답노트에서 뺐어요"); });
  }
  /* ═════════ 🔖 북마크 ═════════ */
  const BMF = { t: "all" };
  function showBm(area) {
    const all = Object.keys(S.bm).filter(QBYID).sort((a, b) => S.bm[b] - S.bm[a]);
    if (!all.length) {
      area.innerHTML = `<div class="sticky blue"><h2>🔖 북마크한 문제가 없어요</h2>
        <p>문제를 풀다가 <b>찍었거나 헷갈린 문제</b>는 문제 카드 오른쪽 위 <b>🔖 북마크</b> 버튼(단축키 <b>B</b>)을 눌러 두세요. 찍어서 맞힌 문제도 여기에 남아서 나중에 다시 볼 수 있어요.</p>
        <p class="small">이미 푼 문제는 ‘풀이 기록’에서 골라 북마크할 수 있어요.</p><a class="btn" href="#quiz/log">풀이 기록 보기</a></div>`;
      return;
    }
    const cnt = t => all.filter(id => id.indexOf(t + ":") === 0).length;
    if (BMF.t !== "all" && !cnt(BMF.t)) BMF.t = "all";
    const ids = BMF.t === "all" ? all : all.filter(id => id.indexOf(BMF.t + ":") === 0);
    const chip = (v, l) => `<button class="chip ${BMF.t === v ? "on" : ""}" data-bmf="${v}">${l}</button>`;
    area.innerHTML = `<div class="card"><h2>🔖 북마크 <small>${all.length}문제 · 최근에 표시한 순</small></h2>
      <div class="frow">${chip("all", `전체 ${all.length}`)}${["ox", "short", "multi", "order"].filter(cnt).map(t => chip(t, `${TYPE_NAME[t]} ${cnt(t)}`)).join("")}</div>
      <div class="tbar" style="margin-top:8px"><button class="btn big" id="bgo">${ids.length}문제 다시 풀기 ▶</button><button class="btn ghost" id="bclr">북마크 모두 지우기</button></div>
      <p class="small muted">북마크는 맞혀도 저절로 빠지지 않아요. 확실히 알게 되면 🔖 버튼을 눌러 직접 빼세요. 위쪽 ‘가리개’를 켜면 정답이 가려져요.</p>
      <ol class="review">${ids.map(id => `<li>${S.wrong[id] ? `<span class="cnt">✗ ${S.wrong[id]}번 틀림</span> ` : S.done[id] ? '<span class="okc small">✓ 맞혀 본 문제</span> ' : ""}<span class="small muted">${whenStr(S.bm[id])} 표시</span>${reviewInner(QBYID(id))}</li>`).join("")}</ol></div>`;
    area.querySelector(".frow").addEventListener("click", e => { const b = e.target.closest("[data-bmf]"); if (b) { BMF.t = b.dataset.bmf; showBm(area); } });
    $("#bgo").onclick = () => runSession(area, shuffle(ids.map(QBYID)), "북마크 다시 풀기");
    $("#bclr").onclick = () => { if (confirm(`북마크 ${all.length}개를 모두 지울까요?`)) { S.bm = {}; save("bm"); $$("[data-bmcount]").forEach(x => { x.textContent = ""; }); showBm(area); } };
  }

  /* ═════════ 풀이 기록 (날짜별) ═════════ */
  const WD = "일월화수목금토";
  function logItem(j, open) {
    const e = S.logs[j], pct = e.n ? Math.round(e.right / e.n * 100) : 0, bmn = e.items.filter(x => S.bm[x[0]]).length;
    return `<details class="logitem" data-li="${j}" ${open ? "open" : ""}><summary><b>${hm(e.at)}</b> ${e.kind === "mock" ? "📝 " : ""}${esc(e.title)} · ${e.n}문제 중 <b>${e.right}</b>개 맞힘 <small>(${pct}%)</small>${e.kind === "mock" && e.s != null ? ` · 60점 환산 <b>${e.s}</b>` : ""}${bmn ? ` · 🔖 ${bmn}` : ""}</summary><div class="lbody"></div></details>`;
  }
  function fillLog(det) {
    const body = $(".lbody", det); if (!body || body.dataset.on) return;
    const e = S.logs[+det.dataset.li]; if (!e) return;
    body.dataset.on = "1";
    const wn = e.items.filter(x => !x[1] && QBYID(x[0])).length;
    body.innerHTML = `<div class="tbar">${wn ? `<button class="btn" data-lre="${det.dataset.li}" data-w="1">틀린 ${wn}문제 다시 풀기</button>` : ""}<button class="btn ghost" data-lre="${det.dataset.li}">전부 다시 풀기</button></div>
      <ol class="review">${e.items.map(([id, ok, u]) => { const it = QBYID(id); return it ? `<li><span class="${ok ? "okc" : "ngc"}">${ok ? "✓ 맞힘" : "✗ 틀림"}</span> <span class="small muted">· 내 답: ${esc(u || "—")}</span>${reviewInner(it)}</li>` : ""; }).join("")}</ol>`;
  }
  function showLog(area) {
    const days = []; for (let k = 13; k >= 0; k--) days.push(ymd(dayOff(k)));
    const maxN = Math.max(1, ...days.map(d => (S.days[d] || [0])[0]));
    const td = S.days[ymd()] || [0, 0];
    const dk = Object.keys(S.days), totalN = dk.reduce((a, d) => a + S.days[d][0], 0);
    const dayTitle = d => { const x = new Date(d + "T00:00:00"); return `${x.getMonth() + 1}월 ${x.getDate()}일 (${WD[x.getDay()]})${d === ymd() ? " · 오늘" : d === ymd(dayOff(1)) ? " · 어제" : ""}`; };
    const groups = [];
    for (let j = S.logs.length - 1; j >= 0; j--) { const d = ymd(new Date(S.logs[j].at)); let g = groups[groups.length - 1]; if (!g || g[0] !== d) { g = [d, []]; groups.push(g); } g[1].push(j); }
    area.innerHTML = `${resumeCard(true)}<div class="card"><h2>📅 날짜별 공부량 <small>최근 2주 · 막대 = 푼 문제 수</small></h2>
      <div class="daybars">${days.map(d => { const v = S.days[d] || [0, 0]; return `<div class="dbar ${d === ymd() ? "today" : ""}" title="${d} · ${v[0]}문제 중 ${v[1]}개 맞힘"><span class="dn">${v[0] || ""}</span><i style="height:${v[0] / maxN * 100}%"></i><span class="dl">${+d.slice(8)}일</span></div>`; }).join("")}</div>
      <p>오늘 <b>${td[0]}</b>문제 풀고 <b>${td[1]}</b>개 맞혔어요.${totalN ? ` 지금까지 ${dk.length}일 동안 모두 <b>${totalN}</b>문제를 풀었어요.` : ""}</p></div>
      <div class="card"><h2>🗂 풀이 기록 <small>푼 문제와 내 답이 날짜별로 저장돼요 · 최근 80회</small></h2>
      <p class="small muted">줄을 누르면 그때 푼 문제와 내 답이 펼쳐져요. 찍어서 맞힌 문제는 🔖를 눌러 북마크하세요.</p>
      <div class="loglist">${groups.length ? groups.map(([d, idxs], gi) => `<h3 class="logday">${dayTitle(d)}</h3>${idxs.map((j, k) => logItem(j, gi === 0 && k === 0)).join("")}`).join("") : `<p class="muted">아직 기록이 없어요. 문제를 풀고 나면 여기에 날짜별로 쌓여요.</p>`}</div>
      </div>${backupCard()}`;
    bindBackup(area);
    const box = $(".loglist", area);
    $$("details[open]", box).forEach(fillLog);
    box.addEventListener("toggle", e => { if (e.target.open) fillLog(e.target); }, true);
    box.addEventListener("click", e => {
      const b = e.target.closest("[data-lre]"); if (!b) return;
      const ent = S.logs[+b.dataset.lre]; if (!ent) return;
      const its = ent.items.filter(x => !b.dataset.w || !x[1]).map(x => QBYID(x[0])).filter(Boolean);
      runSession(area, its, ent.title.replace(/ \(중간까지\)$/, "") + (b.dataset.w ? " — 틀린 문제" : " — 다시 풀기"));
    });
  }

  /* ═════════ 기록 백업 ═════════ */
  function backupCard() {
    const where = location.protocol === "file:" ? "파일을 직접 연 페이지 (file://)" : location.host;
    return `<div class="card backup"><h2>💾 기록 백업 <small>다른 브라우저·컴퓨터로 옮기기 · 삭제 대비</small></h2>
      <p class="small">기록은 이 브라우저 안에 자동 저장돼서 창을 닫거나 컴퓨터를 꺼도 남아요. 다만 <b>다른 브라우저</b>나 <b>다른 방식으로 연 페이지</b>(예: 미리보기 주소 ↔ 파일 더블클릭)와는 기록이 이어지지 않고, 브라우저의 ‘인터넷 사용 기록 삭제’로 지워질 수 있어요. 가끔 파일로 저장해 두면 안전해요.</p>
      <div class="tbar"><button class="btn" id="bkSave">💾 기록을 파일로 저장</button><label class="btn ghost" style="cursor:pointer">📂 파일에서 불러오기<input type="file" id="bkLoad" accept=".json,application/json" hidden></label></div>
      <p class="small muted">지금 기록이 저장되는 곳: ${esc(where)} · 마지막 백업: <span id="bkWhen">${S.set.bk ? whenStr(S.set.bk) : "없음"}</span></p></div>`;
  }
  function bindBackup(root) {
    const sv = $("#bkSave", root), ld = $("#bkLoad", root); if (!sv || !ld) return;
    sv.onclick = () => {
      S.set.bk = Date.now(); save("set");
      const data = { app: "ycl-note", v: 1, at: new Date().toISOString(), data: {} };
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf("ycl_") === 0) data.data[k] = localStorage.getItem(k); }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
      a.download = `영속클_공부기록_${ymd()}.json`;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      const bw = $("#bkWhen", root); if (bw) bw.textContent = whenStr(S.set.bk);
      toast("기록 파일을 저장했어요 (다운로드 폴더)");
    };
    ld.onchange = () => {
      const file = ld.files[0]; if (!file) return;
      const rd = new FileReader();
      rd.onload = () => {
        let d;
        try { d = JSON.parse(rd.result); } catch (e) { d = null; }
        if (!d || d.app !== "ycl-note" || !d.data) { toast("이 공부노트의 기록 파일이 아니에요"); ld.value = ""; return; }
        if (!confirm(`${String(d.at).slice(0, 10)}에 저장한 기록을 불러올까요?\n지금 이 브라우저의 기록은 파일 내용으로 바뀌어요.`)) { ld.value = ""; return; }
        Object.keys(localStorage).filter(k => k.indexOf("ycl_") === 0).forEach(k => localStorage.removeItem(k));
        Object.keys(d.data).forEach(k => { if (k.indexOf("ycl_") === 0) localStorage.setItem(k, d.data[k]); });
        location.reload();
      };
      rd.readAsText(file);
    };
  }

  function showStats(area) {
    const row = (label, a, b, rate) => `<div class="prog"><span>${label}</span><div class="pbar"><i style="width:${b ? a / b * 100 : 0}%"></i></div><span class="pgv">${rate ? (b ? `${Math.round(a / b * 100)}% <small>(${a}/${b})</small>` : "—") : `${a} / ${b}`}</span></div>`;
    const by = t => Object.keys(S.done).filter(k => k.indexOf(t + ":") === 0 && QBYID(k)).length;
    const tk = Object.keys(TOPICS).map(t => [t, S.tstat[t] || [0, 0]]);
    const weak = tk.filter(x => x[1][1] >= 5).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
    area.innerHTML = `<div class="card"><h2>유형별 진도 <small>한 번이라도 맞힌 문제</small></h2>${["ox", "short", "multi", "order"].map(t => row(TYPE_NAME[t], by(t), Q[t].length)).join("")}</div>
      <div class="card"><h2>주제별 정답률 <small>지금까지 푼 기록 전체</small></h2>${tk.map(([t, s]) => row(TOPICS[t], s[0], s[1], true)).join("")}
        ${weak ? `<p>📌 가장 약한 주제: <b>${TOPICS[weak[0]]}</b> — 노트를 다시 보고 이 주제만 골라 풀어 보세요.</p>` : `<p class="small muted">문제를 더 풀면 약한 주제를 알려 드려요.</p>`}</div>
      ${backupCard()}
      <div class="card"><h2>기록 초기화</h2><button class="btn ghost" id="rst">푼 기록 · 오답노트 · 통계 · 모의고사 · 풀이 기록 지우기</button> <p class="small muted">메모 · 별표 · 🔖 북마크 · 서술형 답안 · 플래시카드 기록은 그대로 남아요. 지우기 전에 위에서 파일로 백업해 두면 되돌릴 수 있어요.</p></div>`;
    bindBackup(area);
    $("#rst").onclick = () => { if (confirm("푼 기록, 오답노트, 통계, 모의고사 기록, 풀이 기록을 모두 지울까요?")) { S.done = {}; S.wrong = {}; S.tstat = {}; S.hist = []; S.logs = []; S.days = {}; S.sess = null; S.mocksv = null; ["done", "wrong", "tstat", "hist", "logs", "days", "sess", "mocksv"].forEach(save); route(); } };
  }

  /* ═════════ Review 따라가기 (14주차 Review PPT 순서 그대로) ═════════ */
  const RV_STEPS = [
    { id: "eras", t: "시대 구분", slide: "1. 클래식음악의 시대적 구분" },
    { id: "feat", t: "시대별 특징", slide: "1. 클래식음악의 시대적 구분 — 시대별 특징" },
    { id: "film", t: "주차별 시대", slide: "2. 영화 — 몇 주차에 어느 시대를 배웠나" },
    { id: "bar", t: "중세 · 바로크", slide: "3. 음악 — 중세음악 · 바로크음악", c: ["pachelbel", "vivaldi", "handel", "bach"] },
    { id: "cla", t: "고전주의", slide: "3. 음악 — 고전주의음악", c: ["haydn", "mozart", "beethoven"] },
    { id: "rom1", t: "낭만주의 1", slide: "3. 음악 — 낭만주의음악 1", c: ["rossini", "schubert", "bellini", "berlioz", "mendelssohn", "chopin", "schumann", "liszt"] },
    { id: "rom2", t: "낭만주의 2", slide: "3. 음악 — 낭만주의음악 2", c: ["verdi", "wagner", "strauss2", "brahms", "tchaikovsky", "dvorak", "elgar", "puccini"] },
    { id: "post", t: "포스트낭만", slide: "3. 음악 — 포스트낭만주의음악", c: ["debussy", "rstrauss", "shostakovich"] },
    { id: "end", t: "마무리 확인", slide: "Review에 나온 음악가 26명 한 장 정리" }
  ];
  const RV_TL = [["고대", "", "#9aa1ad"], ["중세", "476~1453", ERA.medieval.color], ["르네상스", "15C 후반~1600", ERA.renaissance.color], ["바로크", "1600~1750", ERA.baroque.color], ["고전주의", "1750~1827", ERA.classical.color], ["낭만주의", "19C", ERA.romantic.color], ["포스트낭만주의", "20C~", ERA.post.color]];
  const RV_BIG = [["고대 · 중세", 2, ""], ["근대 (르네상스시대~)", 4, "인본주의 사조"], ["현대 (20C~)", 1, "포스트모더니즘"]];
  const RV_EV = [["476", "서로마제국 멸망", "중세 시작"], ["1453", "동로마제국 멸망", "중세 끝"], ["1600", "오페라의 시작", "바로크 시작"], ["1750", "J.S. 바흐 사망", "바로크 끝 · 고전주의 시작"], ["1827", "베토벤 사망", "고전주의 끝"]];
  const RV_WK = [["2주차", ["medieval", "renaissance"]], ["2 · 3 · 4주차", ["baroque"]], ["5 · 6주차", ["classical"]], ["7 · 9 · 10 · 11주차", ["romantic"]], ["12주차", ["post"]]];
  const RV_FEAT = ["baroque", "classical", "romantic", "post"];
  const RV_TYPO = { berlioz: "Review엔 1809년생으로 잘못 적혀 있어요 (실제 1803 · 출생 순서는 같음)", brahms: "Review엔 1838년생으로 잘못 적혀 있어요 (실제 1833 · 출생 순서는 같음)" };
  const ERA_NM = { medieval: "중세", renaissance: "르네상스", baroque: "바로크", classical: "고전주의", romantic: "낭만주의", post: "포스트낭만주의" };
  const RV_ALL = RV_STEPS.flatMap(s => s.c || []);
  const plain = s => String(s || "").replace(/\{\{|\}\}|==/g, "");
  const kwOf = k => KEYWORDS.find(x => x.k === k || x.k.startsWith(k + " "));
  const AKA_N = {}; COMPOSERS.forEach(c => c.aka.forEach(a => { const k = unq(a); AKA_N[k] = (AKA_N[k] || 0) + 1; }));
  S.rv = LS.get("rv", { done: {}, at: 0 });

  const rvSong = r => `<li>🎬 <b>${reqLine(r)}</b> <small class="muted">「${esc(r.film)}」 · 강의 [${esc(r.wk)}]</small> ${pbtn(r, "", "xs")}</li>`;
  const rvCard = id => {
    const c = COMP[id], n = NODE[id] || c, pieces = reqOf(id), typo = RV_TYPO[id], trap = c.trap && !(typo && /Review엔 생년/.test(c.trap)) ? c.trap : "";
    return `<article class="rv-c" id="rv-${id}">
      <div class="rv-ch">${ava(n, "sm")}<div><b class="rv-cn">${esc(c.n)}</b><small class="muted">${esc(c.en)}</small></div><a class="rv-more" href="#composers/${id}">노트 →</a></div>
      <div class="rv-cm">${natb(c.nat, true)}<span class="rv-y"><span class="kc">${c.y[0]}–${c.y[1]}</span></span></div>
      ${typo ? `<p class="rv-typo">⚠ ${esc(typo)}</p>` : ""}
      ${c.aka.length ? `<p class="rv-aka">${c.aka.slice(0, 2).map(a => `“<span class="kc">${esc(unq(a))}</span>”`).join(" ")}</p>` : ""}
      ${pieces.length ? `<ul class="rv-songs">${pieces.map(rvSong).join("")}</ul>` : ""}
      ${trap ? `<p class="rv-trap">⚠ ${fmt(trap)}</p>` : ""}
      <details class="rv-facts"><summary>강의 내용 더 보기 (${c.facts.length})</summary><ul>${c.facts.map(f => `<li>${fmt(f)}</li>`).join("")}</ul>${c.works.length ? `<p class="small">🎼 ${esc(c.works.join(" · "))}</p>` : ""}</details>
    </article>`;
  };
  const rvKw = (name, extra) => { const k = kwOf(name); return `<div class="rv-kw"><b>${esc(name)}</b>${k ? `<p>${fmt(k.d)}</p>` : ""}${extra || ""}</div>`; };
  const rvCs = st => `<div class="rv-cs">${st.c.map(rvCard).join("")}</div>`;

  const RV_BODY = {
    eras: () => `<div class="rv-tlw"><div class="rv-tl">
        ${RV_BIG.map(([n, span, sub]) => `<div class="rv-big" style="grid-column:span ${span}"><b>${n}</b>${sub ? `<small>• <span class="kc">${sub}</span></small>` : ""}</div>`).join("")}
        ${RV_TL.map(([n, per, col]) => `<div class="rv-era" style="--c:${col}"><b>${n}</b><span>${per ? `<span class="kc">${per}</span>` : "&nbsp;"}</span></div>`).join("")}
      </div></div>
      <h3>시대를 나누는 사건</h3>
      <div class="tblwrap"><table class="tbl rv-ev"><thead><tr><th>연도</th><th>사건</th><th>의미</th></tr></thead><tbody>${RV_EV.map(([y, ev, m]) => `<tr><td><b>${y}</b></td><td><span class="kc">${ev}</span></td><td class="muted">${m}</td></tr>`).join("")}</tbody></table></div>
      <p class="rv-mn">💡 바로크 = 오페라 시작(1600) ~ 바흐 사망(1750) · 고전주의 = 바흐 사망(1750) ~ 베토벤 사망(1827)</p>
      <details class="rv-facts"><summary>시대 노트의 한 줄 설명 더 보기</summary><ul>${["medieval", "renaissance", "baroque", "classical", "romantic", "post"].map(e => `<li>${eb(e)} ${esc(ERA[e].bounds)}</li>`).join("")}</ul></details>`,
    feat: () => `<div class="rv-feats">${RV_FEAT.map(e => { const E = ERA[e]; return `<div class="rv-feat" style="--c:${E.color}"><h3>${esc(E.name)} <small>${esc(E.period)}</small></h3><ol>${E.features.map(f => { const [h, ...d] = f.split(" — "); return `<li><b>${fmt(h)}</b>${d.length ? `<small>${fmt(d.join(" — "))}</small>` : ""}</li>`; }).join("")}</ol><p class="rv-mn">💡 ${fmt(E.tip)}</p></div>`; }).join("")}</div>`,
    film: () => `<div class="tblwrap"><table class="tbl rv-wk"><thead><tr><th>주차</th><th>시대</th><th>그 시대 필수곡 (곡 · 작곡가 · 영화)</th></tr></thead><tbody>${RV_WK.map(([w, es]) => `<tr><td><b>${w}</b></td><td>${es.map(e => `<span class="kc">${ERA_NM[e]}</span><br><small class="muted">${esc(ERA[e].period)}</small>`).join("<br>")}</td><td><ul class="rv-songs">${REQ.filter(r => es.includes(r.era)).map(r => `<li><b>${reqLine(r)}</b> — ${r.c ? `<span class="kc">${esc(COMP[r.c].n)}</span>` : "작자 미상"} <small class="muted">🎬 「${esc(r.film)}」 · [${esc(r.wk)}]</small> ${pbtn(r, "", "xs")}</li>`).join("")}</ul></td></tr>`).join("")}</tbody></table></div>
      <p class="small muted">시험 범위 공지: 영화 내용(영화 소개 ~ OST)은 안 나와요 → 곡 ↔ 작곡가 연결만 확실히 외우면 돼요.</p>`,
    bar: st => { const greg = REQ.find(r => r.id === "greg"); return `<h3>중세음악</h3><div class="rv-kws">${rvKw("그레고리안 성가", `<ol>${ERA.medieval.features.map(f => `<li>${fmt(f)}</li>`).join("")}</ol>${greg ? `<ul class="rv-songs">${rvSong(greg)}</ul>` : ""}`)}</div>
      <h3>바로크음악</h3>${rvCs(st)}
      <h3>이 슬라이드의 키워드</h3><div class="rv-kws">${["오르페우스 신화", "카스트라토", "쳄발로"].map(k => rvKw(k)).join("")}</div>`; },
    cla: st => { const b = COMP.beethoven, pick = re => b.facts.filter(f => re.test(f)).map(f => `<li>${fmt(f)}</li>`).join(""), r1 = REQ.find(r => r.id === "moonlight"), r2 = REQ.find(r => r.id === "choral");
      return `${rvCs(st)}<h3>이 슬라이드의 키워드</h3><div class="rv-kws">
        ${rvKw("베토벤의 피아노 소나타", `<p>피아노 소나타 <span class="k">32</span>곡 — 8번 ‘<span class="k">비창</span>’(1799) · 14번 ‘<span class="k">월광</span>’(1801) · 23번 ‘<span class="k">열정</span>’(1805)</p><ul>${pick(/월광/)}<li>${fmt((kwOf("소나타 (장르)") || {}).d || "")}</li></ul>${r1 ? `<ul class="rv-songs">${rvSong(r1)}</ul>` : ""}`)}
        ${rvKw("베토벤의 교향곡", `<p>교향곡 <span class="k">9</span>곡 — 3번 ‘<span class="k">영웅</span>’(1804) · 5번 ‘<span class="k">운명</span>’(1808) · 9번 ‘<span class="k">합창</span>’(1824)</p><ul>${pick(/영웅|운명|합창/)}<li>${fmt((kwOf("교향곡") || {}).d || "")}</li></ul>${r2 ? `<ul class="rv-songs">${rvSong(r2)}</ul>` : ""}`)}
      </div>`; },
    rom1: st => rvCs(st),
    rom2: st => `${rvCs(st)}<h3>이 슬라이드의 키워드</h3><div class="rv-kws">${rvKw("오페라", `<ul>${["verdi", "wagner", "puccini"].map(id => `<li><b>${esc(COMP[id].n)}</b> <small class="muted">(${esc(COMP[id].nat)})</small> — ${esc(COMP[id].works.slice(0, 3).join(" · "))}</li>`).join("")}</ul>`)}${rvKw("벨칸토 오페라")}</div>`,
    post: st => rvCs(st),
    end: () => { const all = RV_ALL.map(id => COMP[id]);
      return `<p class="small muted" style="margin-top:0">가리개(H)를 켜고 한 칸씩 눌러 보면서 외우세요. 이름을 누르면 그 단계로 가요.</p>
      <div class="tblwrap"><table class="tbl rv-sum"><thead><tr><th>시대</th><th>음악가</th><th>국적</th><th>생몰</th></tr></thead><tbody>
        <tr><td class="rv-g">중세</td><td><a href="#review/bar">그레고리안 성가</a></td><td colspan="2" class="muted"><span class="kc">작가 미상 · 라틴어</span></td></tr>
        ${RV_STEPS.filter(s => s.c).map(s => s.c.map((id, k) => { const c = COMP[id]; return `<tr>${k === 0 ? `<td class="rv-g" rowspan="${s.c.length}">${esc(s.t)}</td>` : ""}<td><a href="#review/${s.id}">${esc(c.n)}</a></td><td><span class="kc">${esc(c.nat)}</span></td><td><span class="kc">${c.y[0]}–${c.y[1]}</span>${RV_TYPO[id] ? ' <small class="rv-typo" title="Review 표기 오류">⚠ Review 오기</small>' : ""}</td></tr>`; }).join("")).join("")}
      </tbody></table></div>
      <h3>나라별로 다시 묶기 <small class="muted">(시대 상관없이 나라별로 외우기)</small></h3>
      <div class="rv-nat">${NAT_ORDER.filter(n => all.some(c => c.nat === n)).map(n => `<div class="rv-natg">${natb(n)}<span>${all.filter(c => c.nat === n).map(c => `<span class="kc">${esc(c.n)}</span>`).join(" · ")}</span></div>`).join("")}</div>`; }
  };

  /* 확인 문제 (보기 고르기) */
  const mc = (q, a, pool, x) => ({ q, a, o: shuffle([a, ...shuffle([...new Set(pool)].filter(v => v !== a)).slice(0, 3)]), x: x || "" });
  const namesPool = ids => { const l = ids.map(id => COMP[id].n); return l.length >= 4 ? l : l.concat(shuffle(RV_ALL.filter(id => !ids.includes(id))).slice(0, 4 - l.length).map(id => COMP[id].n)); };
  const FEAT_ERAS = RV_FEAT.map(e => ERA_NM[e]), SONG_ERAS = ["바로크", "고전주의", "낭만주의", "포스트낭만주의"];
  const RV_X = {
    bar: () => { const ks = ["그레고리안 성가", "오르페우스 신화", "카스트라토", "쳄발로"]; return ks.map(k => mc(`“${esc(plain((kwOf(k) || {}).d))}” — 무엇일까요?`, k, ks)); },
    cla: () => { const nick = ["비창", "월광", "열정", "영웅", "운명", "합창"]; return [
      mc("베토벤 피아노 소나타 <b>8번</b>의 별명은?", "비창", nick), mc("베토벤 피아노 소나타 <b>14번</b>의 별명은?", "월광", nick), mc("베토벤 피아노 소나타 <b>23번</b>의 별명은?", "열정", nick),
      mc("베토벤 교향곡 <b>3번</b>의 별명은?", "영웅", nick), mc("베토벤 교향곡 <b>5번</b>의 별명은?", "운명", nick), mc("베토벤 교향곡 <b>9번</b>의 별명은?", "합창", nick),
      mc("베토벤이 남긴 <b>교향곡</b>은 모두 몇 곡?", "9곡", ["9곡", "32곡", "41곡", "100곡 이상"], "교향곡: 베토벤 9 · 모차르트 41 · 하이든 100+"),
      mc("베토벤이 남긴 <b>피아노 소나타</b>는 모두 몇 곡?", "32곡", ["9곡", "32곡", "41곡", "100곡 이상"])]; }
  };
  const compGen = st => () => {
    const cs = st.c.map(id => COMP[id]), pool = namesPool(st.c), qs = [];
    cs.forEach(c => qs.push(mc(`<b>${esc(c.n)}</b>의 국적은? <small class="muted">(Review 표기)</small>`, c.nat, NAT_ORDER.slice(0, 9), c.trap && /국적|출생|귀화/.test(c.trap) ? esc(plain(c.trap)) : `${esc(c.n)} = ${esc(c.nat)} · ${c.y[0]}–${c.y[1]}`)));
    cs.forEach(c => { const a = c.aka.map(unq).find(x => AKA_N[x] === 1); if (a) qs.push(mc(`“${esc(a)}” = 누구?`, c.n, pool)); });
    REQ.filter(r => st.c.includes(r.c)).forEach(r => qs.push(mc(`‘${esc(r.t)}’ <small class="muted">(🎬 ${esc(r.film)})</small>의 작곡가는?`, COMP[r.c].n, pool)));
    const yrs = {}; cs.forEach(c => { if (!yrs[c.y[0]]) yrs[c.y[0]] = c; });
    const dist = Object.values(yrs);
    if (dist.length >= 3) { const four = shuffle(dist).slice(0, 4), srt = four.slice().sort((a, b) => a.y[0] - b.y[0]); qs.push({ q: "이 중 <b>가장 먼저</b> 태어난 사람은?", a: srt[0].n, o: four.map(c => c.n), x: srt.map(c => `${esc(c.n)} ${c.y[0]}`).join(" → ") }); }
    if (RV_X[st.id]) qs.push(...RV_X[st.id]());
    return qs;
  };
  const RV_GEN = {
    eras: () => [
      ...RV_EV.map(([y, ev, m]) => mc(`<b>${y}년</b>에 일어난 일은?`, ev, RV_EV.map(e => e[1]), `${y} ${esc(ev)} → ${esc(m)}`)),
      ...RV_TL.slice(1).map(([n, per]) => mc(`<b>${n}</b> 음악의 시기는?`, per, RV_TL.slice(1).map(t => t[1]))),
      mc("‘<b>인본주의 사조</b>’와 함께 시작된 시기는?", "근대 (르네상스시대~)", RV_BIG.map(b => b[0])),
      mc("‘<b>포스트모더니즘</b>’은 어느 시기?", "현대 (20C~)", RV_BIG.map(b => b[0]))],
    feat: () => RV_FEAT.flatMap(e => ERA[e].features.map(f => { const [h, ...d] = f.split(" — "); return mc(`‘<b>${esc(plain(h))}</b>’ — 어느 시대의 특징?`, ERA_NM[e], FEAT_ERAS, d.length ? esc(plain(d.join(" — "))) : ""); })),
    film: () => [
      ...RV_WK.map(([w, es]) => mc(`<b>${w}</b>에 배운 시대는?`, es.map(e => ERA_NM[e]).join(" · "), RV_WK.map(r => r[1].map(e => ERA_NM[e]).join(" · ")))),
      ...REQ.filter(r => r.c).map(r => mc(`‘${esc(r.t)}’ <small class="muted">(🎬 ${esc(r.film)})</small> — 어느 시대 곡?`, ERA_NM[r.era], SONG_ERAS, `${esc(COMP[r.c].n)} · 강의 [${esc(r.wk)}]`))]
  };
  RV_STEPS.forEach(s => { if (s.c) RV_GEN[s.id] = compGen(s); });
  RV_GEN.end = () => RV_STEPS.filter(s => s.id !== "end").flatMap(s => RV_GEN[s.id]());
  const RV_N = { eras: 6, film: 6, end: 12 };

  function rvQuiz(box, gen, n) {
    let list = [], got = 0, ans = 0;
    const draw = () => {
      list = shuffle(gen()).slice(0, n); got = 0; ans = 0;
      box.innerHTML = `<div class="rvq-h"><h2>✅ 확인 문제</h2><span class="rvq-s" data-rvs>0 / ${list.length}</span><button class="btn ghost" data-rvnew>🔀 다른 문제</button></div>
        <ol class="rvq">${list.map((q, i) => `<li data-i="${i}"><p>${q.q}</p><div class="rvo">${q.o.map((o, j) => `<button type="button" data-j="${j}">${esc(o)}</button>`).join("")}</div><p class="rvq-x">${q.x}</p></li>`).join("")}</ol>`;
    };
    box.addEventListener("click", e => {
      if (e.target.closest("[data-rvnew]")) { draw(); return; }
      const b = e.target.closest(".rvo button"); if (!b) return;
      const li = b.closest("li"); if (li.classList.contains("done")) return;
      const q = list[+li.dataset.i], ok = q.o[+b.dataset.j] === q.a;
      li.classList.add("done", ok ? "ok" : "bad"); ans++; if (ok) got++;
      $$(".rvo button", li).forEach(x => { if (q.o[+x.dataset.j] === q.a) x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      $("[data-rvs]", box).textContent = `${got} / ${list.length}` + (ans === list.length ? (got === list.length ? " · 다 맞혔어요! 🎉" : " · 틀린 건 위 내용을 다시 보세요") : "");
    });
    draw();
  }

  /* 이 단계와 관련된 문제 은행 문제 */
  const RV_RE = {
    eras: /476|1453|서로마|동로마|인본주의|포스트모더니즘|시대 ?구분/,
    feat: /조성의 확립|근대화성학|화성음악|호모포니|통주저음|바소 콘티누오|숫자저음|기악곡|오페라의 탄생|카메라타|크리스토포리|소나타 ?형식|순수 표현|실용적 예술|일회적|영구적|비르투오소|예술가곡|(^|[^가-힣])리트|댐퍼|표제음악|교향시|병존|무조|12음기법|퓨전|테크놀로지/,
    bar: /그레고리안|네우마|오르페우스|카스트라토|쳄발로|하프시코드/
  };
  const qText = q => [q.q, q.exp || "", q.opts ? q.opts.join(" ") : "", typeof q.a === "string" ? q.a : ""].join(" ");
  const rvItems = id => {
    if (id === "end") { const m = new Map(); RV_STEPS.forEach(s => { if (s.id !== "end") rvItems(s.id).forEach(q => m.set(q.id, q)); }); return [...m.values()]; }
    const st = RV_STEPS.find(s => s.id === id); if (!st) return [];
    let l = st.c ? st.c.flatMap(cid => compItems(COMP[cid])) : [];
    if (RV_RE[id]) l = l.concat(["ox", "short", "multi"].flatMap(t => Q[t].filter(q => RV_RE[id].test(qText(q)))));
    return [...new Map(l.map(q => [q.id, q])).values()];
  };

  R.review = (p, sub) => {
    let i = RV_STEPS.findIndex(s => s.id === sub);
    if (i < 0) i = Math.min(S.rv.at || 0, RV_STEPS.length - 1);
    S.rv.at = i; save("rv");
    const st = RV_STEPS[i], prev = RV_STEPS[i - 1], next = RV_STEPS[i + 1], its = rvItems(st.id);
    const bank = its.length
      ? `<div class="rv-bank"><span>📝 이 부분과 관련된 기출·예상 문제 <b>${its.length}</b>개</span><span class="rv-bb">${its.length > 20 ? `<button class="btn ghost" data-go="quiz/rev/${st.id}.20">20문제만</button>` : ""}<button class="btn" data-go="quiz/rev/${st.id}">${its.length > 20 ? "전부 풀기" : "풀기"} ▶</button></span></div>`
      : `<div class="rv-bank"><span>🎬 곡 ↔ 작곡가 연결은 전용 퀴즈로 연습하세요</span><span class="rv-bb"><button class="btn" data-go="quiz/song">필수 23곡 → 작곡가 ▶</button></span></div>`;
    p.innerHTML = `${pagehead("Review 따라가기", "14주차 Review PPT(교수님 정리본) 순서 그대로 · PPT에 나온 것만 모았어요")}
      <nav class="rv-steps" aria-label="Review 단계">${RV_STEPS.map((s, k) => `<a href="#review/${s.id}" class="rv-st${k === i ? " on" : ""}${S.rv.done[s.id] ? " done" : ""}"${k === i ? ' aria-current="step"' : ""}><i>${S.rv.done[s.id] && k !== i ? "✓" : k + 1}</i>${esc(s.t)}</a>`).join("")}</nav>
      <p class="rv-tip">🟥 <button class="linkbtn" id="rvcover">가리개${S.set.cover ? " 끄기" : " 켜기"}</button> — 나라·연도·핵심어가 가려져요. 눌러서 하나씩 확인 · ← → 키로 단계 이동</p>
      <section class="card rv-sec"><span class="rv-slide">PPT · ${esc(st.slide)}</span><h2>${i + 1}. ${esc(st.t)}</h2>${RV_BODY[st.id](st)}</section>
      <section class="card rv-check"><div id="rvq"></div>${bank}</section>
      <div class="rv-nav">${prev ? `<a class="btn ghost" href="#review/${prev.id}">← ${esc(prev.t)}</a>` : "<span></span>"}<button class="btn" id="rvdone">${next ? `다 봤어요 ✓ 다음: ${esc(next.t)} →` : "다 봤어요 ✓ 처음으로"}</button></div>`;
    rvQuiz($("#rvq"), RV_GEN[st.id], RV_N[st.id] || 8);
    $("#rvcover").onclick = () => { toggleSet("cover"); $("#rvcover").textContent = S.set.cover ? "가리개 끄기" : "가리개 켜기"; };
    $("#rvdone").onclick = () => { S.rv.done[st.id] = 1; save("rv"); go(`review/${(next || RV_STEPS[0]).id}`); };
    const on = $(".rv-st.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center" });
    keyH = (e, typing) => {
      if (typing) return false;
      if (e.key === "ArrowLeft" && prev) { go(`review/${prev.id}`); return true; }
      if (e.key === "ArrowRight" && next) { go(`review/${next.id}`); return true; }
      return false;
    };
  };

  /* ═════════ 플래시카드 ═════════ */
  const DECKS = {
    nat: { name: "국적 맞히기", list: () => COMPOSERS.map(c => ({ f: `<b class="big">${esc(c.n)}</b><small class="muted">${esc(c.en)}</small>`, b: `<b class="big">${esc(c.nat)}</b>${c.birth ? `<p>(${esc(c.birth)}에서 태어남)</p>` : ""}${c.act ? `<p>활동: ${esc(c.act)}</p>` : ""}<p>${c.y[0]}–${c.y[1]} · ${ERA_SHORT[c.era]}</p>` })) },
    comp: { name: "음악가 → 핵심", list: () => COMPOSERS.map(c => ({ f: `<b class="big">${esc(c.n)}</b><small class="muted">${c.y[0]}–${c.y[1]}</small>`, b: `<p><b>${esc(c.nat)}</b> · ${ERA_SHORT[c.era]}</p>${c.aka.length ? `<p>“${esc(c.aka.join(" · "))}”</p>` : ""}${c.works.length ? `<p>🎼 ${esc(c.works.slice(0, 4).join(" / "))}</p>` : ""}${c.trap ? `<p class="small">⚠ ${fmt(c.trap)}</p>` : ""}` })) },
    works: { name: "작품 → 작곡가", list: () => WORKS.map(([w, c]) => ({ f: `<b class="big">${esc(w)}</b>`, b: `<b class="big">${esc(c)}</b>` })) },
    alias: { name: "수식어 → 음악가", list: () => ALIASES.map(([a, c]) => ({ f: `<p class="mid">${esc(a)}</p>`, b: `<b class="big">${esc(c)}</b>` })) },
    kw: { name: "키워드 뜻", list: () => KEYWORDS.map(k => ({ f: `<b class="big">${esc(k.k)}</b><small class="muted">${esc(k.c)} · ${ERA_SHORT[k.e]}</small>`, b: `<p>${fmt(k.d)}</p>` })) },
    trap: { name: "함정 Q&A", list: () => TRAPS.map(([q, a]) => ({ f: `<p class="mid">${esc(q)}</p>`, b: `<p class="mid">${fmt(a)}</p>` })) }
  };
  const FS = { deck: "nat", order: null, pos: 0, unk: false };
  R.flash = (p, sub) => {
    if (sub && DECKS[sub] && sub !== FS.deck) { FS.deck = sub; FS.order = null; }
    const cards = DECKS[FS.deck].list();
    if (!FS.order || FS.order.length !== cards.length) { FS.order = cards.map((_, i) => i); FS.pos = 0; }
    p.innerHTML = `${pagehead("플래시카드", "카드를 누르거나 스페이스바로 뒤집기 · ‘알아요’로 표시한 카드는 저장돼요")}
    <div class="filters"><div class="frow"><span class="fl">카드</span>${Object.keys(DECKS).map(k => `<a class="chip ${k === FS.deck ? "on" : ""}" href="#flash/${k}">${DECKS[k].name} <small>${DECKS[k].list().length}</small></a>`).join("")}</div>
      <div class="frow"><span class="fl">설정</span><button class="chip" id="fshuf">🔀 섞기</button><button class="chip" id="fseq">차례대로</button><label class="chip"><input type="checkbox" id="funk" ${FS.unk ? "checked" : ""}> 모르는 카드만</label><button class="chip" id="frst">‘알아요’ 기록 지우기</button><span class="muted small" id="fcnt"></span></div></div>
    <div class="flash" id="fcard"><div class="fin"><div class="ff" id="ffront"></div><div class="fbk" id="fback"></div></div></div>
    <div class="fbtns"><button class="btn ghost" id="fprev">← 이전</button><button class="btn ngbtn" id="fno">몰라요</button><button class="btn okbtn" id="fyes">알아요</button><button class="btn ghost" id="fnext">다음 →</button></div>
    <p class="kbd">스페이스 = 뒤집기 · ← → = 이전/다음 · 1 = 몰라요 · 2 = 알아요</p>`;
    const key = i => FS.deck + ":" + i;
    const visible = () => FS.unk ? FS.order.filter(i => !S.known[key(i)]) : FS.order;
    const card = $("#fcard");
    function show() {
      const vis = visible();
      $("#fcnt").textContent = `알아요 ${cards.filter((_, i) => S.known[key(i)]).length} / ${cards.length}`;
      card.classList.add("noanim"); card.classList.remove("flipped"); void card.offsetWidth; card.classList.remove("noanim");
      if (!vis.length) { $("#ffront").innerHTML = `<b class="big">다 외웠어요! 🎉</b><p>‘모르는 카드만’을 끄면 전체를 다시 볼 수 있어요.</p>`; $("#fback").innerHTML = ""; return; }
      if (FS.pos >= vis.length) FS.pos = 0;
      if (FS.pos < 0) FS.pos = vis.length - 1;
      const ci = vis[FS.pos], c = cards[ci];
      $("#ffront").innerHTML = `<span class="fpos">${FS.pos + 1} / ${vis.length}</span>${S.known[key(ci)] ? '<span class="known-tag">✓ 알아요</span>' : ""}${c.f}`;
      $("#fback").innerHTML = c.b;
    }
    const flip = () => { if (visible().length) card.classList.toggle("flipped"); };
    const mark = k => {
      const vis = visible(); if (!vis.length) return;
      const ci = vis[FS.pos];
      if (k) S.known[key(ci)] = 1; else delete S.known[key(ci)];
      save("known");
      if (!(FS.unk && k)) FS.pos++;
      show();
    };
    card.onclick = flip;
    $("#fprev").onclick = () => { FS.pos--; show(); };
    $("#fnext").onclick = () => { FS.pos++; show(); };
    $("#fyes").onclick = () => mark(true);
    $("#fno").onclick = () => mark(false);
    $("#fshuf").onclick = () => { FS.order = shuffle(FS.order); FS.pos = 0; show(); toast("섞었어요"); };
    $("#fseq").onclick = () => { FS.order = cards.map((_, i) => i); FS.pos = 0; show(); };
    $("#funk").onchange = e => { FS.unk = e.target.checked; FS.pos = 0; show(); };
    $("#frst").onclick = () => { if (!confirm("이 카드 묶음의 ‘알아요’ 기록을 지울까요?")) return; cards.forEach((_, i) => { delete S.known[key(i)]; }); save("known"); show(); };
    keyH = (e, typing) => {
      if (typing) return false;
      if (e.key === " ") { flip(); return true; }
      if (e.key === "ArrowLeft") { FS.pos--; show(); return true; }
      if (e.key === "ArrowRight") { FS.pos++; show(); return true; }
      if (e.key === "1") { mark(false); return true; }
      if (e.key === "2") { mark(true); return true; }
      return false;
    };
    show();
  };

  /* ═════════ 서술형 ═════════ */
  R.essay = p => {
    const checks = ["수강 전 생각 → 수강 후 생각의 변화가 드러난다", "수업에서 배운 용어가 2~3개 들어갔다", "영화 장면이나 곡 이름 같은 구체적인 예가 있다", "앞으로의 태도·다짐으로 마무리했다", "300자 이상 성의 있게 썼다"];
    p.innerHTML = `${pagehead("서술형 (참고용)", "지난 학기마다 나왔던 ‘0점 방지용’ 문제예요.")}
    <div class="sticky blue"><b>📢 이번 공지에는 서술형이 없어요.</b> 정오형 33 · 단답형 5 · 복수선다형 4만 나온다고 공지됐어요. 시간이 부족하면 이 탭은 건너뛰고, 여기 있는 용어는 단답형 대비로만 보세요.</div>
    <section class="card tape"><h2>예상 문제 <small>에타 4회 · 매 학기 같은 문제</small></h2><p class="qbig">${esc(ESSAY.prompt)}</p><div class="sticky">${fmt(ESSAY.note)}</div></section>
    <section class="card"><h2>답안 뼈대</h2><ol class="steps">${ESSAY.steps.map(([t, d]) => `<li><b>${esc(t)}</b><p>${fmt(d)}</p></li>`).join("")}</ol></section>
    <section class="card"><h2>내 답안 쓰기 <small id="ecount"></small></h2>
      <p class="small muted" style="margin:0">아래 용어를 누르면 답안의 커서 위치에 들어가요.</p>
      <div class="bank">${ESSAY.bank.map(b => `<button class="chip" data-bank="${esc(b)}">${esc(b)}</button>`).join("")}</div>
      <textarea id="etext" class="paper-ta" placeholder="여기에 답안을 써 보세요. 자동으로 저장돼요.">${esc(S.essay)}</textarea>
      <h3>점검표</h3>${checks.map(c => `<label class="chk"><input type="checkbox"> ${c}</label>`).join("")}
    </section>
    <section class="card"><details><summary><b>예시 답안 보기</b> <small class="muted">(약 ${ESSAY.sample.length}자 · 내 경험으로 바꿔 쓰세요)</small></summary><div class="sample">${fmt(ESSAY.sample)}</div></details></section>`;
    const ta = $("#etext");
    const cnt = () => { $("#ecount").textContent = `${ta.value.replace(/\s/g, "").length}자 (공백 제외) · 자동 저장`; };
    cnt();
    let t;
    ta.addEventListener("input", () => { S.essay = ta.value; cnt(); clearTimeout(t); t = setTimeout(() => save("essay"), 400); });
    p.querySelector(".bank").addEventListener("click", e => {
      const b = e.target.closest("[data-bank]"); if (!b) return;
      const s = ta.selectionStart, en = ta.selectionEnd, ins = b.dataset.bank;
      ta.value = ta.value.slice(0, s) + ins + ta.value.slice(en);
      ta.focus(); ta.selectionStart = ta.selectionEnd = s + ins.length;
      ta.dispatchEvent(new Event("input"));
    });
  };

  /* ═════════ 검색 ═════════ */
  let SIDX = null;
  function buildIndex() {
    const L = [];
    COMPOSERS.forEach(c => L.push({ g: "음악가", t: c.n, s: `${c.nat} · ${c.y[0]}–${c.y[1]} · ${ERA_SHORT[c.era]}${c.aka.length ? " · " + c.aka.join(", ") : ""}`, go: `composers/${c.id}`, x: compText(c) }));
    ERAS.forEach(e => L.push({ g: "시대", t: e.name, s: e.period, go: `eras/${e.id}`, x: strip([e.name, e.period, e.bounds, e.mood, ...e.features, ...e.points].join(" ")).toLowerCase() }));
    KEYWORDS.forEach((k, i) => L.push({ g: "키워드", t: k.k, s: strip(k.d), go: `keywords/terms/kw-${i}`, x: strip(k.k + " " + k.d).toLowerCase() }));
    WORKS.forEach(([w, c], i) => L.push({ g: "작품", t: w, s: c, go: `keywords/works/w-${i}`, x: (w + " " + c).toLowerCase() }));
    ALIASES.forEach(([a, c], i) => L.push({ g: "수식어", t: a, s: c, go: `keywords/aliases/a-${i}`, x: (a + " " + c).toLowerCase() }));
    NODES.filter(n => !n.comp).forEach(n => L.push({ g: "음악가 맵", t: n.n, s: `${regName(n)} · ${yrs(n)} · ${n.one}`, go: `map/${n.id}`, x: (n.n + " " + regName(n) + " " + n.one).toLowerCase() }));
    PEOPLE.forEach((x, i) => L.push({ g: "인물", t: x.n, s: `${x.nat} · ${x.one}`, go: `keywords/people/p-${i}`, x: (x.n + " " + x.nat + " " + x.one).toLowerCase() }));
    TRAPS.forEach(([q, a], i) => L.push({ g: "함정", t: q, s: strip(a), go: `compare/traps/t-${i}`, x: strip(q + " " + a).toLowerCase() }));
    COMPARE.forEach((c, i) => L.push({ g: "비교표", t: c.t, s: c.r.map(r => r[0]).join(" · "), go: `compare/t/cmp-${i}`, x: strip(c.t + " " + c.r.map(r => r.join(" ")).join(" ")).toLowerCase() }));
    Q.ox.forEach(it => L.push({ g: "정오형 문제", t: it.q, s: `정답 ${it.a ? "O" : "X"} — ${it.exp}`, x: (it.q + " " + it.exp).toLowerCase() }));
    Q.short.forEach(it => L.push({ g: "단답형 문제", t: it.q, s: `정답: ${it.a} — ${it.exp}`, x: (it.q + " " + it.a + " " + it.exp).toLowerCase() }));
    SIDX = L;
  }
  const hl = (s, toks) => {
    let h = esc(strip(s));
    toks.forEach(t => { if (!t) return; h = h.replace(new RegExp(esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), m => `<em>${m}</em>`); });
    return h;
  };
  function initSearch() {
    const inp = $("#q"), box = $("#sres");
    let sel = -1, links = [];
    const run = () => {
      const v = inp.value.trim().toLowerCase();
      if (!v) { box.hidden = true; return; }
      if (!SIDX) buildIndex();
      const toks = v.split(/\s+/);
      const hits = SIDX.filter(x => toks.every(t => x.x.includes(t) || x.t.toLowerCase().includes(t)));
      sel = -1;
      if (!hits.length) { box.innerHTML = `<div class="si muted">검색 결과가 없어요</div>`; box.hidden = false; links = []; return; }
      const groups = {};
      hits.forEach(h => { (groups[h.g] = groups[h.g] || []).push(h); });
      box.innerHTML = Object.keys(groups).map(g => {
        const l = groups[g];
        return `<h5>${g} ${l.length}</h5>${l.slice(0, 8).map(h => h.go ? `<a href="#${h.go}"><span class="st">${hl(h.t, toks)}</span><span class="ss">${hl(h.s, toks)}</span></a>` : `<div class="si"><span class="st">${hl(h.t, toks)}</span><span class="ss">${hl(h.s, toks)}</span></div>`).join("")}${l.length > 8 ? `<div class="si muted small">… 외 ${l.length - 8}개 (검색어를 더 넣어 보세요)</div>` : ""}`;
      }).join("");
      box.hidden = false;
      links = $$("a", box);
    };
    inp.addEventListener("input", run);
    inp.addEventListener("focus", run);
    inp.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); if (!links.length) return;
        sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links.forEach((a, i) => a.classList.toggle("sel", i === sel)); links[sel].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        const a = links[sel >= 0 ? sel : 0];
        if (a) { box.hidden = true; inp.blur(); go(a.getAttribute("href").slice(1)); }
      } else if (e.key === "Escape") { inp.value = ""; box.hidden = true; inp.blur(); }
    });
    box.addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); box.hidden = true; go(a.getAttribute("href").slice(1)); });
    document.addEventListener("click", e => { if (!e.target.closest(".search")) box.hidden = true; });
  }

  /* ═════════ 공통 이벤트 ═════════ */
  document.addEventListener("click", e => {
    const t = e.target;
    const k = t.closest(".k, .kc");
    if (k && document.body.classList.contains("cover") && !k.closest(".flash, .trap-card, .qwrap, .sres, .result, .mock")) { k.classList.toggle("show"); e.preventDefault(); return; }
    const j = t.closest("[data-jump]"); if (j) { jump(j.dataset.jump); return; }
    const st = t.closest("[data-star]"); if (st) { toggleStar(st.dataset.star, st); return; }
    const bmb = t.closest("[data-bm]"); if (bmb) { toggleBm(bmb.dataset.bm); return; }
    const rs = t.closest("[data-resume]"); if (rs) { go(rs.dataset.resume === "mock" ? "quiz/mock/resume" : "quiz/resume"); return; }
    const rd = t.closest("[data-resume-drop]");
    if (rd) {
      const isM = rd.dataset.resumeDrop === "mock";
      if (!confirm(isM ? "풀던 모의고사를 버릴까요? (채점 전이라 기록에 남지 않아요)" : "풀던 문제를 그만둘까요? (지금까지 푼 문제는 풀이 기록에 남아요)")) return;
      if (isM) { S.mocksv = null; save("mocksv"); } else archiveSess();
      route(); return;
    }
    const g = t.closest("[data-go]");
    if (g) { if (g.dataset.cover && !S.set.cover) toggleSet("cover"); go(g.dataset.go); }
  });
  let memoT;
  document.addEventListener("input", e => {
    const m = e.target.closest && e.target.closest("[data-memo]");
    if (m) { S.memo[m.dataset.memo] = m.value; if (!m.value) delete S.memo[m.dataset.memo]; clearTimeout(memoT); memoT = setTimeout(() => save("memo"), 400); }
  });
  /* ═════════ ▶ 자동 넘김 카드 (태블릿 · 휴대폰에 틀어 놓고 보기) ═════════
     나라 → (그 나라 안에서 태어난 순) 작곡가(나라) → 노래 → 특징 → 다음 작곡가 … 일정 시간마다 저절로 넘어감 */
  const PLAY = Object.assign({ scope: "req", era: "all", sec: 8, music: true }, LS.get("play", {}));
  const PERA = [["all", "전체 시대"], ["baroque", "중세·바로크"], ["classical", "고전주의"], ["romantic", "낭만주의"], ["post", "포스트낭만"]];
  const natColor = nat => (AT.REG[AT.NAT_REG[nat]] || {}).c || "#888";
  const natPill = nat => `<span class="pv-nat" style="--c:${natColor(nat)}">${esc(nat)}</span>`;
  function playComps(nat) {
    return COMPOSERS.filter(c => (PLAY.scope === "all" || REQ_SET.has(c.id)) && (PLAY.era === "all" || pageEra(c.era) === PLAY.era) && (!nat || nat === "all" || c.nat === nat))
      .sort((a, b) => bkey(a.id, a.y[0]) - bkey(b.id, b.y[0]));
  }
  function playDeck(nat) {
    const d = [];
    (nat === "all" ? NAT_ORDER : [nat]).forEach(na => {
      const l = playComps(na); if (!l.length) return;
      d.push({ k: "nat", nat: na, l });
      l.forEach((c, i) => {
        const ps = reqOf(c.id), at = { c, i, of: l.length, nat: na };
        d.push(Object.assign({ k: "who" }, at));
        if (ps.length) ps.forEach(r => d.push(Object.assign({ k: "song", r }, at))); else d.push(Object.assign({ k: "works" }, at));
        d.push(Object.assign({ k: "feat" }, at));
      });
    });
    return d;
  }
  const slideSec = s => s.k === "song" ? PLAY.sec * (PLAY.music && s.r.au ? 2 : 1.2) : s.k === "feat" ? PLAY.sec * 1.6 : s.k === "nat" ? Math.max(5, PLAY.sec * .8) : PLAY.sec;
  const STEP_OF = { who: 0, song: 1, works: 1, feat: 2 };

  /* 카드 그리기 */
  function pvCard(s, dir) {
    const cls = `pv-card ${dir < 0 ? "l" : ""}`;
    if (s.k === "nat") return `<div class="${cls} pv-natc" style="--c:${natColor(s.nat)}">
        <p class="pv-lab">나라</p><h1 class="pv-natn">${esc(s.nat)}</h1>
        <p class="pv-sub">${PLAY.scope === "req" ? "필수곡 작곡가" : "강의 음악가"} ${s.l.length}명 · 태어난 순서대로</p>
        <ol class="pv-tl">${s.l.map((c, k) => `<li><span class="pv-no">${k + 1}</span>${ava(NODE[c.id], "md")}<b>${esc(c.n)}</b><small>${c.y[0]}–${c.y[1]}<br>${ERA_SHORT[c.era]}</small></li>`).join("")}</ol></div>`;
    const c = s.c, n = NODE[c.id], x = AT.X[c.id] || {};
    const mini = `<div class="pv-mini">${ava(n, "sm")}<b>${esc(c.n)}</b>${natPill(c.nat)}<small>${c.y[0]}–${c.y[1]}</small></div>`;
    if (s.k === "who") return `<div class="${cls} pv-who">
        <div class="pv-ava" style="--rc:${natColor(c.nat)}">${n.img ? `<img src="${esc(n.img)}" alt="${esc(c.n)} 초상" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<b>${esc(ini(n))}</b></div>
        <div class="pv-info"><p class="pv-lab">${esc(s.nat)} · ${s.i + 1}번째 / ${s.of}명</p>
          <h1 class="pv-name">${esc(c.n)}</h1><p class="pv-en">${esc(c.en)}</p>
          <p class="pv-natline">${natPill(c.nat)}${c.birth && c.birth !== c.nat ? `<span class="pv-note">${esc(c.birth)}에서 태어남</span>` : ""}</p>
          <p class="pv-years">${c.y[0]} – ${c.y[1]} ${eb(c.era)}</p>
          ${c.act ? `<p class="pv-note">활동: ${esc(c.act)}</p>` : ""}</div></div>`;
    if (s.k === "song") {
      const r = s.r;
      return `<div class="${cls} pv-song">${mini}<p class="pv-lab">🎼 노래</p>
        <h1 class="pv-title">${esc(r.t)}</h1>${r.d ? `<p class="pv-d">${esc(r.d)}</p>` : ""}
        <p class="pv-film">🎬 영화 「${esc(r.film)}」</p><p class="pv-wk">${wkLbl(r)}${r.an ? ` · ${esc(r.an)}` : ""}</p>
        ${r.au ? (PLAY.music ? `<div class="pv-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>` : "") : `<p class="pv-note pv-noau">공개 음원이 없어서 앱에서는 못 들어요 · 유튜브로 들어 보세요</p>`}</div>`;
    }
    if (s.k === "works") return `<div class="${cls} pv-song">${mini}<p class="pv-lab">🎼 대표작</p><ul class="pv-works">${c.works.slice(0, 4).map(w => `<li>${esc(w)}</li>`).join("")}</ul></div>`;
    return `<div class="${cls} pv-feat">${mini}<p class="pv-lab">✨ 특징</p>
      ${c.aka.length ? `<p class="pv-aka">${c.aka.slice(0, 2).map(a => `“${esc(unq(a))}”`).join(" ")}</p>` : ""}
      ${x.fam ? `<p class="pv-fam">${esc(x.fam)}</p>` : ""}
      <ul class="pv-facts">${c.facts.slice(0, 3).map(f => `<li>${fmt(f)}</li>`).join("")}</ul>
      ${c.trap ? `<p class="pv-trap">⚠ ${fmt(c.trap)}</p>` : ""}</div>`;
  }

  /* 재생 */
  let PV = null;
  function playStart(nat) {
    const deck = playDeck(nat);
    if (!deck.length) { toast("고른 조건에 맞는 음악가가 없어요"); return; }
    if (PV) playStop(true);
    document.body.insertAdjacentHTML("beforeend", `<div class="pv" id="pv" tabindex="-1" role="dialog" aria-label="자동 넘김 카드">
      <div class="pv-bar" id="pvbar"></div>
      <div class="pv-top"><span class="pv-where" id="pvwhere"></span><span class="pv-steps" id="pvsteps"><b>작곡가</b><b>노래</b><b>특징</b></span>
        <span class="pv-btns"><button class="pvb" id="pvsec" title="넘김 간격">⏱ ${PLAY.sec}초</button><button class="pvb ${PLAY.music ? "" : "off"}" id="pvmus" title="음악 켜기/끄기 (M)">🎵 음악</button><button class="pvb" id="pvfs" title="화면 가득 (F)">⛶</button><button class="pvb" id="pvx" title="끝내기 (Esc)">✕</button></span></div>
      <div class="pv-stage" id="pvstage"></div>
      <div class="pv-bottom"><button class="pvb" id="pvprev" aria-label="이전">‹ 이전</button><button class="pvb pv-pp" id="pvpp" aria-label="멈춤">⏸</button><button class="pvb" id="pvnext" aria-label="다음">다음 ›</button><span class="pv-now" id="pvnow"></span><span class="pv-cnt" id="pvcnt"></span></div>
    </div>`);
    const el = $("#pv");
    PV = { deck, i: 0, nat, el, paused: false, timer: 0, t0: 0, left: 0, wake: null, idleT: 0, pushed: false, fs: false, apPaused: false };
    document.body.classList.add("playing");
    try { history.pushState(null, "", "#play/go"); PV.pushed = true; } catch (e) { /* 무시 */ }
    if (window.matchMedia && matchMedia("(pointer: coarse)").matches) { fsEnter(); PV.fs = true; }   // 태블릿·휴대폰은 화면 가득
    wakeOn();
    if (PLAY.music) AP.unlock();   // 태블릿·아이폰: 누른 순간에 소리를 한 번 열어 둬야 나중에 저절로 바뀌는 곡도 나옴
    /* 누르기 · 밀기: 오른쪽/왼쪽으로 밀기 = 다음/이전 · 화면 왼쪽 ⅓ = 이전 · 오른쪽 ⅓ = 다음 · 가운데 = 멈춤 */
    const st = $("#pvstage"); let p0 = null;
    st.addEventListener("pointerdown", e => { p0 = { x: e.clientX, y: e.clientY }; });
    st.addEventListener("pointerup", e => {
      if (!p0) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null; wakeUi();
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { pvGo(dx < 0 ? 1 : -1); return; }
      if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
      const fx = e.clientX / window.innerWidth;
      if (fx < .3) pvGo(-1); else if (fx > .7) pvGo(1); else pause(!PV.paused);
    });
    el.addEventListener("pointermove", wakeUi);
    $("#pvprev").onclick = () => pvGo(-1);
    $("#pvnext").onclick = () => pvGo(1);
    $("#pvpp").onclick = () => pause(!PV.paused);
    $("#pvx").onclick = () => playStop();
    $("#pvfs").onclick = () => { if (fsEl()) fsExit(); else { fsEnter(); PV.fs = true; } };
    $("#pvmus").onclick = () => setMusic(!PLAY.music);
    $("#pvsec").onclick = () => { const L = [5, 8, 12, 20], k = L.indexOf(PLAY.sec); PLAY.sec = L[(k + 1) % L.length]; LS.set("play", PLAY); $("#pvsec").textContent = `⏱ ${PLAY.sec}초`; toast(`${PLAY.sec}초마다 넘어가요`); arm(); };
    keyH = (e, typing) => {
      if (typing || !PV) return false;
      if (e.key === "ArrowRight" || e.key === "PageDown") { pvGo(1); return true; }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { pvGo(-1); return true; }
      if (e.key === " ") { pause(!PV.paused); return true; }
      if (e.key === "Escape") { playStop(); return true; }
      if (e.code === "KeyM") { setMusic(!PLAY.music); return true; }
      if (e.code === "KeyF") { $("#pvfs").click(); return true; }
      return false;
    };
    el.focus();
    show(0, 1);
    wakeUi();
  }
  function show(i, dir) {
    const n = PV.deck.length; PV.i = (i + n) % n;   // 끝까지 가면 처음부터 다시
    const s = PV.deck[PV.i], pc = s.k === "nat" ? natColor(s.nat) : natColor(s.c.nat);
    PV.el.style.setProperty("--pc", pc);
    $("#pvstage").innerHTML = pvCard(s, dir);
    $("#pvwhere").textContent = s.k === "nat" ? `${s.nat}` : `${s.nat} · ${s.c.n} (${s.i + 1}/${s.of})`;
    $$("#pvsteps b").forEach((b, k) => b.classList.toggle("on", s.k !== "nat" && STEP_OF[s.k] === k));
    $("#pvcnt").textContent = `${PV.i + 1} / ${n}`;
    music(s);
    arm();
  }
  function arm() {
    clearTimeout(PV.timer);
    const s = PV.deck[PV.i], ms = slideSec(s) * 1000;
    PV.left = ms; PV.t0 = performance.now();
    $("#pvbar").innerHTML = `<i style="animation-duration:${ms}ms"></i>`;
    if (!PV.paused) PV.timer = setTimeout(() => pvGo(1), ms);
  }
  function pvGo(d) { if (!PV) return; show(PV.i + d, d); }
  function pause(on) {
    if (!PV) return;
    PV.paused = on; PV.el.classList.toggle("paused", on);
    $("#pvpp").textContent = on ? "▶" : "⏸"; $("#pvpp").setAttribute("aria-label", on ? "다시 재생" : "멈춤");
    if (on) { clearTimeout(PV.timer); PV.left -= performance.now() - PV.t0; if (AP.cur && !AP.paused) { AP.toggle(); PV.apPaused = true; } toast("멈췄어요 · 가운데를 누르면 다시 넘어가요"); }
    else { PV.t0 = performance.now(); PV.timer = setTimeout(() => pvGo(1), Math.max(300, PV.left)); PV.apPaused = false; music(PV.deck[PV.i]); }
    wakeUi();
  }
  /* 음악: 작곡가 카드부터 그 작곡가의 필수곡이 흐르고, 노래 카드마다 그 곡으로 바뀜 (음원 없는 사람은 조용히) */
  function music(s) {
    if (!PLAY.music) { $("#pvnow").textContent = ""; return; }
    const cid = s.k === "nat" ? s.l[0].id : s.c.id;   // 나라 카드: 그 나라 첫 음악가의 곡으로 시작
    let want = null;
    if (s.k === "song") want = s.r.au ? s.r : null;
    else want = AP.cur && AP.cur.c === cid ? AP.cur : reqOf(cid).find(r => r.au) || null;
    if (want) { if ((AP.cur !== want || AP.paused) && !PV.paused) AP.play(want); }
    else if (AP.cur) AP.stop();
    $("#pvnow").textContent = AP.cur ? `♪ ${AP.cur.t} — ${AP.cur.c ? COMP[AP.cur.c].n : "작곡가 없음"}` : "";
  }
  function setMusic(on) {
    PLAY.music = on; LS.set("play", PLAY);
    $("#pvmus").classList.toggle("off", !on);
    if (!on) { AP.stop(); $("#pvnow").textContent = ""; toast("음악을 껐어요"); }
    else { toast("음악을 켰어요"); music(PV.deck[PV.i]); }
    const s = PV.deck[PV.i]; if (s.k === "song") { $("#pvstage").innerHTML = pvCard(s, 1); }
    arm();
  }
  function wakeUi() {
    if (!PV) return;
    PV.el.classList.remove("idle"); clearTimeout(PV.idleT);
    if (!PV.paused) PV.idleT = setTimeout(() => { if (PV && !PV.paused) PV.el.classList.add("idle"); }, 3500);   // 멈춘 동안엔 버튼을 계속 보여 줌
  }
  /* 화면 꺼짐 방지 (지원하는 브라우저에서만) */
  async function wakeOn() { try { if (PV && "wakeLock" in navigator) { PV.wake = await navigator.wakeLock.request("screen"); } } catch (e) { /* 지원 안 함 */ } }
  document.addEventListener("visibilitychange", () => {
    if (!PV) return;
    if (document.visibilityState === "visible") { wakeOn(); if (!PV.paused) { clearTimeout(PV.timer); PV.t0 = performance.now(); PV.timer = setTimeout(() => pvGo(1), Math.max(300, PV.left)); } }
    else if (!PV.paused) { clearTimeout(PV.timer); PV.left -= performance.now() - PV.t0; }
  });
  function playStop(fromRoute) {
    if (!PV) return;
    const P = PV; PV = null;
    clearTimeout(P.timer); clearTimeout(P.idleT);
    try { if (P.wake) P.wake.release(); } catch (e) { /* 무시 */ }
    if (P.fs) fsExit();
    AP.stop();
    P.el.remove(); document.body.classList.remove("playing");
    keyH = null;
    if (!fromRoute && P.pushed) history.back();
  }

  /* 시작 화면: 나라 고르기 */
  R.play = (p, sub) => {
    if (sub === "go" && !PV) { try { history.replaceState(null, "", "#play"); } catch (e) { /* 무시 */ } }   // 틀던 중에 새로 고침하면 시작 화면으로
    const chip = (k, v, l) => `<button class="chip ${String(PLAY[k]) === String(v) ? "on" : ""}" data-pk="${k}" data-v="${v}">${l}</button>`;
    const tile = na => {
      const l = playComps(na);
      return `<button class="pv-tile" data-nat="${esc(na)}" style="--c:${natColor(na)}" ${l.length ? "" : "disabled"}>
        <h3>${esc(na)}</h3><span class="pv-tn">${l.length ? `${l.length}명 · ${l.map(c => esc(c.n)).join(" → ")}` : "이 조건에선 없어요"}</span>
        <span class="pv-avs">${l.map(c => ava(NODE[c.id], "sm")).join("")}</span>${l.length ? `<span class="go">▶ 틀기</span>` : ""}</button>`;
    };
    const all = playComps("all");
    p.innerHTML = `${pagehead("▶ 자동 넘김 카드", "태블릿·휴대폰에 <b>틀어 놓고 보는 카드</b>예요. 나라를 고르면 그 나라 음악가가 <b>태어난 순서대로</b> <b>작곡가(나라) → 노래 → 특징</b> 차례로 저절로 넘어가요. 음악을 켜 두면 노래 카드에서 그 곡이 흘러나와요.")}
      <div class="card pv-set">
        <div class="frow"><span class="fl">누구</span>${chip("scope", "req", `⭐ 필수곡 작곡가 ${REQ_SET.size}명`)}${chip("scope", "all", `강의 음악가 ${COMPOSERS.length}명`)}</div>
        <div class="frow"><span class="fl">시대</span>${PERA.map(([v, l]) => chip("era", v, l)).join("")}</div>
        <div class="frow"><span class="fl">넘김</span>${[5, 8, 12, 20].map(v => chip("sec", v, `${v}초`)).join("")}<span class="small muted">(노래 카드는 음악이 있으면 2배로 길게)</span></div>
        <div class="frow"><span class="fl">음악</span>${chip("music", true, "🎵 같이 듣기")}${chip("music", false, "🔇 소리 없이")}</div>
      </div>
      <div class="pv-tiles">
        <button class="pv-tile pv-all" data-nat="all" style="--c:var(--ink)" ${all.length ? "" : "disabled"}><h3>🌍 전체</h3><span class="pv-tn">${all.length}명 · 나라별로 이어서 (${NAT_ORDER.filter(n => playComps(n).length).slice(0, 3).join(" → ")} → …)</span><span class="pv-avs">${all.map(c => ava(NODE[c.id], "sm")).join("")}</span><span class="go">▶ 처음부터 틀기</span></button>
        ${NAT_ORDER.map(tile).join("")}
      </div>
      <div class="card pv-help"><h3>조작법</h3><ul>
        <li><b>화면 오른쪽</b> 누르기 · <b>왼쪽으로 밀기</b> = 다음 카드 / <b>화면 왼쪽</b> 누르기 · <b>오른쪽으로 밀기</b> = 이전 카드</li>
        <li><b>화면 가운데</b> 누르기 = 멈춤 / 다시 넘기기 · 위쪽 <b>⏱</b> = 넘김 간격 · <b>🎵</b> = 음악 켜기/끄기 · <b>✕</b> = 끝내기</li>
        <li>키보드: → / ← 넘기기 · Space 멈춤 · M 음악 · F 화면 가득 · Esc 끝내기</li>
        <li>가만히 두면 버튼이 사라지고 카드만 보여요. 끝까지 가면 처음부터 다시 돌아요.</li>
        <li>화면 꺼짐 방지는 지원하는 브라우저(크롬 · 사파리 최신)에서만 돼요. 안 되면 태블릿 설정에서 화면 꺼짐 시간을 늘려 주세요.</li>
      </ul></div>`;
    p.querySelector(".pv-set").addEventListener("click", e => {
      const b = e.target.closest("[data-pk]"); if (!b) return;
      const k = b.dataset.pk, v = b.dataset.v;
      PLAY[k] = k === "sec" ? +v : k === "music" ? v === "true" : v;
      LS.set("play", PLAY); R.play(p);
    });
    p.querySelector(".pv-tiles").addEventListener("click", e => { const b = e.target.closest("[data-nat]"); if (b && !b.disabled) playStart(b.dataset.nat); });
  };

  /* 홈 음표 친구: 누르면 폴짝 뛰고 다른 말을 해요 */
  const cheerHop = c => {
    cheerI = (cheerI + 1 + Math.floor(Math.random() * (CHEERS.length - 1))) % CHEERS.length;
    const t = c.querySelector(".cheer-t"); if (t) t.textContent = CHEERS[cheerI];
    c.classList.remove("hop"); void c.offsetWidth; c.classList.add("hop");
    clearTimeout(c._hop); c._hop = setTimeout(() => c.classList.remove("hop"), 600);
  };
  document.addEventListener("click", e => { const c = e.target.closest && e.target.closest(".cheer"); if (c) cheerHop(c); });
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("cheer")) { e.preventDefault(); cheerHop(e.target); } });
  document.addEventListener("keydown", e => {
    const tg = e.target;
    const typing = tg.matches && tg.matches("textarea, select, input:not([type]), input[type=text], input[type=search], input[type=date]");
    if (!typing && e.key === "/" && !e.ctrlKey) { e.preventDefault(); $("#q").focus(); return; }
    if (keyH && !e.ctrlKey && !e.metaKey && !e.altKey && keyH(e, typing)) { e.preventDefault(); if (tg.tagName === "BUTTON") tg.blur(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyH") toggleSet("cover");
    else if (e.code === "KeyN") toggleSet("night");
  });

  /* 다른 탭에서 바뀐 기록 반영 (탭 두 개를 열어도 기록이 덮어써지지 않게) */
  window.addEventListener("storage", e => {
    if (!e.key || e.key.indexOf("ycl_") !== 0) return;
    const k = e.key.slice(4);
    if (k in S) { if (k === "set") Object.assign(S.set, LS.get("set", {})); else S[k] = LS.get(k, S[k]); }
  });

  /* ═════════ 시작 ═════════ */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* 지원 안 함 */ }
  if (!LS.ok) $(".topbar").insertAdjacentHTML("afterend", '<div class="savewarn">⚠ 지금 이 창에서는 기록이 저장되지 않아요 (시크릿 창이거나 저장이 막힌 환경). 일반 창에서 index.html을 열어 주세요.</div>');
  $("#tCover").onclick = () => toggleSet("cover");
  $("#tHl").onclick = () => toggleSet("hl");
  $("#tNight").onclick = () => toggleSet("night");
  $("#tFm").onclick = () => { S.set.font = Math.max(14, S.set.font - 1); save("set"); applySet(); toast(`글자 크기 ${S.set.font}`); };
  $("#tFp").onclick = () => { S.set.font = Math.min(23, S.set.font + 1); save("set"); applySet(); toast(`글자 크기 ${S.set.font}`); };
  $("#tPrint").onclick = () => window.print();
  applySet();
  initSearch();
  window.addEventListener("hashchange", route);
  route();
})();
