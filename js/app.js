(function () {
  const ORIGINAL = (window.GAMES || []).map((g) => ({ ...g, source: "dp" }));
  const GD = (window.GD_GAMES || []).map(([gid, title, cat, orient, company, ins], i) => ({
    id: "gd:" + gid,
    gid,
    title,
    cat: cat || "休闲",
    orient: orient === "P" ? "竖屏" : "横屏",
    company: company || "",
    ins: ins || "",
    source: "gd",
    heat: 1000 - i,
    tagline: company || (cat ? cat + " 游戏" : ""),
    tags: [cat || "休闲", orient === "P" ? "竖屏" : "横屏"],
    howto: [
      ins || "进入游戏后有画面内操作提示",
      orient === "P" ? "竖屏游戏，适合手机端观众看" : "横屏游戏，适合横屏直播画面",
      "画面自带加载页与广告，属正常授权流程",
    ],
    scene: "第三方授权游戏：开播即玩，适合放进自动轮播队列长时间挂播。",
  }));

  const ALL = [...ORIGINAL, ...GD];
  const PAGE = 48;
  const state = { cat: "all", q: "", sort: "hot", shown: PAGE };

  const $ = (s) => document.querySelector(s);
  const grid = $("#grid");
  const empty = $("#empty");
  const moreWrap = $("#moreWrap");

  const catCount = GD.reduce((m, g) => ((m[g.cat] = (m[g.cat] || 0) + 1), m), {});
  const CATS = ["all", "自研原创", ...Object.keys(catCount).sort((a, b) => catCount[b] - catCount[a]).slice(0, 9)];

  function thumb(g) {
    return `https://img.gamedistribution.com/${g.gid}-512x384.jpg`;
  }

  // 封面加载失败：先换 512x512 素材，再退化为渐变占位
  window.__coverErr = function (img) {
    if (!img.dataset.retried) {
      img.dataset.retried = "1";
      img.src = img.src.replace("-512x384.jpg", "-512x512.jpg");
      return;
    }
    const wrap = img.parentNode;
    const span = document.createElement("span");
    span.className = "cover-emoji";
    span.textContent = "🎮";
    wrap.appendChild(span);
    img.remove();
  };

  function coverStyle(g) {
    const hues = ["#ffb648", "#25f4ee", "#7c5cff", "#ff8fb1", "#5b6cff", "#fe2c55"];
    const c = hues[(g.id.length + g.title.length) % hues.length];
    return `background:radial-gradient(120% 120% at 20% 0%, ${c}33, transparent 62%),linear-gradient(140deg,#1a2030,#10141f);`;
  }

  function cardHTML(g) {
    const isOrig = g.source === "dp";
    const media = isOrig
      ? `<span class="cover-emoji">${g.icon}</span>`
      : `<img class="cover-img" loading="lazy" src="${thumb(g)}" alt="${g.title}" onerror="window.__coverErr(this)">`;
    return `<article class="card" data-id="${g.id}" tabindex="0">
      <div class="cover" style="${coverStyle(g)}">
        <span class="cover-cat">${isOrig ? "自研" : g.cat}</span>
        ${media}
        <div class="cover-play"><span>▶</span></div>
      </div>
      <div class="card-body">
        <div class="card-title">${g.title}${g.hot ? '<span class="hot">热门</span>' : ""}</div>
        <p class="card-tagline">${g.tagline}</p>
        <div class="card-meta">
          <span>${g.tags[0]}</span><i>·</i><span>${g.tags[1] || ""}</span>
        </div>
      </div>
    </article>`;
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    let list = ALL.filter((g) => {
      const okCat =
        state.cat === "all" ||
        (state.cat === "自研原创" ? g.source === "dp" : g.cat === state.cat);
      const hay = (g.title + " " + (g.tagline || "") + " " + g.tags.join(" ")).toLowerCase();
      return okCat && (!q || hay.includes(q));
    });
    if (state.sort === "az") list = list.slice().sort((a, b) => a.title.localeCompare(b.title, "zh"));
    if (state.sort === "hot") list = list.slice().sort((a, b) => b.heat - a.heat);
    return list;
  }

  function render(reset) {
    if (reset) state.shown = PAGE;
    const list = filtered();
    grid.innerHTML = list.slice(0, state.shown).map(cardHTML).join("");
    empty.hidden = list.length > 0;
    $("#statCount").textContent = ALL.length;
    $("#resultCount").textContent = list.length;
    if (moreWrap) {
      moreWrap.hidden = list.length <= state.shown;
      $("#moreBtn").textContent = `再加载 ${Math.min(PAGE, list.length - state.shown)} 款（还有 ${list.length - state.shown} 款）`;
    }
  }

  function renderChips() {
    $("#catChips").innerHTML = CATS.map(
      (c) => `<button class="chip${state.cat === c ? " active" : ""}" data-cat="${c}">${c === "all" ? "全部" : c}</button>`
    ).join("");
  }

  function renderTags() {
    const words = ["2048", "贪吃蛇", "match", "puzzle", "racing", "麻将"];
    $("#hotTags").innerHTML = words.map((w) => `<button class="hot-tag" data-q="${w}">${w}</button>`).join("");
  }

  /* ---- 播放地址 ---- */
  function playUrl(g, raw) {
    if (g.source === "dp") return g.file;
    if (raw) return `https://html5.gamedistribution.com/rvvASMiM/${g.gid}/index.html`;
    const ref = encodeURIComponent(location.origin + location.pathname);
    return `https://html5.gamedistribution.com/${g.gid}/?gd_sdk_referrer_url=${ref}`;
  }

  const modal = $("#modal");
  const frame = $("#mFrame");
  let current = null;

  function openGame(g) {
    current = g;
    $("#mIco").textContent = g.source === "dp" ? g.icon : "🎮";
    $("#mTitle").textContent = g.title;
    $("#mTagline").textContent = g.source === "dp" ? g.tagline : `${g.cat} · ${g.orient}`;
    $("#mTags").textContent = (g.tags || []).join(" / ");
    $("#mHowto").innerHTML = (g.howto || ["点击开始进入游戏", "游戏内自带操作提示", "卡住了按「重开一局」"])
      .map((h) => `<li>${h}</li>`).join("");
    $("#mScene").textContent =
      g.scene || "第三方授权游戏，画面自带加载与开始界面，适合放进轮播队列长时间挂播。";
    frame.src = playUrl(g);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeGame() {
    modal.hidden = true;
    frame.src = "about:blank";
    current = null;
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (card) {
      const g = ALL.find((x) => x.id === card.dataset.id);
      if (g) openGame(g);
      return;
    }
    const chip = e.target.closest(".chip");
    if (chip) {
      state.cat = chip.dataset.cat;
      renderChips(); render(true);
      document.getElementById("all").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const tag = e.target.closest(".hot-tag");
    if (tag) {
      state.q = tag.dataset.q;
      $("#searchInput").value = state.q;
      state.cat = "all"; renderChips(); render(true);
      document.getElementById("all").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const jump = e.target.closest("[data-jump]");
    if (jump) {
      e.preventDefault();
      state.cat = jump.dataset.jump;
      document.querySelectorAll(".nav-link").forEach((n) => n.classList.remove("active"));
      jump.classList.add("active");
      renderChips(); render(true);
      document.getElementById("all").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (e.target.closest("[data-close]")) closeGame();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeGame();
    const c = document.activeElement;
    if (e.key === "Enter" && c && c.classList && c.classList.contains("card")) c.click();
  });

  $("#searchInput").addEventListener("input", (e) => { state.q = e.target.value; render(true); });
  $("#sortSel").addEventListener("change", (e) => { state.sort = e.target.value; render(true); });

  $("#btnRestart").addEventListener("click", () => {
    if (!current) return;
    const url = playUrl(current);
    frame.src = "about:blank";
    setTimeout(() => (frame.src = url), 60);
  });

  $("#btnLive").addEventListener("click", () => {
    if (!current) return;
    const q = current.source === "dp" ? `id=${current.id}` : `gid=${current.gid}`;
    window.open(`live.html?${q}`, "_blank", "noopener");
  });

  const rawBtn = $("#btnRaw");
  if (rawBtn) rawBtn.addEventListener("click", () => {
    if (!current) return;
    const q = current.source === "dp" ? `id=${current.id}` : `gid=${current.gid}&raw=1`;
    window.open(`live.html?${q}`, "_blank", "noopener");
  });

  $("#liveBtn").addEventListener("click", () => {
    window.open("auto.html", "_blank", "noopener");
  });

  if ($("#moreBtn")) $("#moreBtn").addEventListener("click", () => { state.shown += PAGE; render(false); });

  /* ---- 初始化 ---- */
  const yEl = $("#year"); if (yEl) yEl.textContent = new Date().getFullYear();
  const sEl = $("#statCount"); if (sEl) sEl.textContent = ALL.length;
  const tEl = $("#totalStat"); if (tEl) tEl.textContent = ALL.length;
  const cEl = $("#catCount"); if (cEl) cEl.textContent = Math.max(CATS.length - 2, 1);
  renderTags();
  renderChips();
  render(true);
})();
