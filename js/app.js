(function () {
  const GAMES = window.GAMES || [];
  const state = { cat: "all", q: "", sort: "hot" };

  const $ = (s) => document.querySelector(s);
  const grid = $("#grid");
  const empty = $("#empty");

  const CATS = ["all", ...new Set(GAMES.map((g) => g.cat))];

  function coverStyle(g) {
    return `background:radial-gradient(120% 120% at 20% 0%, ${g.c1}44, transparent 62%),
            linear-gradient(140deg, ${g.c1}2e, ${g.c2}55),
            #151a26;`;
  }

  function cardHTML(g) {
    return `<article class="card" data-id="${g.id}" tabindex="0">
      <div class="cover" style="${coverStyle(g)}">
        <span class="cover-cat">${g.cat}</span>
        <span class="cover-emoji">${g.icon}</span>
        <div class="cover-play"><span>▶</span></div>
      </div>
      <div class="card-body">
        <div class="card-title">${g.title}${g.hot ? '<span class="hot">热门</span>' : ""}</div>
        <p class="card-tagline">${g.tagline}</p>
        <div class="card-meta">
          <span>${g.tags[0]}</span><i>·</i><span>${g.tags[1] || ""}</span>
          <i>·</i><span>🔥 ${g.heat}</span>
        </div>
      </div>
    </article>`;
  }

  function render() {
    const q = state.q.trim().toLowerCase();
    let list = GAMES.filter((g) => {
      const okCat = state.cat === "all" || g.cat === state.cat;
      const hay = (g.title + g.tagline + g.tags.join("") + g.cat).toLowerCase();
      return okCat && (!q || hay.includes(q));
    });
    if (state.sort === "hot") list = list.slice().sort((a, b) => b.heat - a.heat);
    if (state.sort === "new") list = list.slice().sort((a, b) => b.added.localeCompare(a.added));
    if (state.sort === "az") list = list.slice().sort((a, b) => a.title.localeCompare(b.title, "zh"));

    grid.innerHTML = list.map(cardHTML).join("");
    empty.hidden = list.length > 0;
  }

  function renderChips() {
    $("#catChips").innerHTML = CATS.map(
      (c) => `<button class="chip${state.cat === c ? " active" : ""}" data-cat="${c}">${
        c === "all" ? "全部" : c
      }</button>`
    ).join("");
  }

  function renderTags() {
    const words = ["2048", "贪吃蛇", "打砖块", "扫雷", "五子棋", "记忆翻牌"];
    $("#hotTags").innerHTML = words
      .map((w) => `<button class="hot-tag" data-q="${w}">${w}</button>`)
      .join("");
  }

  /* ---- 弹层 ---- */
  const modal = $("#modal");
  const frame = $("#mFrame");
  let current = null;

  function openGame(g) {
    current = g;
    $("#mIco").textContent = g.icon;
    $("#mTitle").textContent = g.title;
    $("#mTagline").textContent = g.tagline;
    $("#mTags").textContent = g.tags.join(" / ");
    $("#mHowto").innerHTML = g.howto.map((h) => `<li>${h}</li>`).join("");
    $("#mScene").textContent = g.scene;
    frame.src = g.file;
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
      const g = GAMES.find((x) => x.id === card.dataset.id);
      if (g) openGame(g);
      return;
    }
    const chip = e.target.closest(".chip");
    if (chip) {
      state.cat = chip.dataset.cat;
      renderChips();
      render();
      document.getElementById("all").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const tag = e.target.closest(".hot-tag");
    if (tag) {
      state.q = tag.dataset.q;
      $("#searchInput").value = state.q;
      render();
      document.getElementById("all").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const jump = e.target.closest("[data-jump]");
    if (jump) {
      e.preventDefault();
      const c = jump.dataset.jump;
      state.cat = c === "all" ? "all" : c;
      document.querySelectorAll(".nav-link").forEach((n) => n.classList.remove("active"));
      jump.classList.add("active");
      renderChips();
      render();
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

  $("#searchInput").addEventListener("input", (e) => {
    state.q = e.target.value;
    render();
  });

  $("#sortSel").addEventListener("change", (e) => {
    state.sort = e.target.value;
    render();
  });

  $("#btnRestart").addEventListener("click", () => {
    if (!current) return;
    const src = current.file;
    frame.src = "about:blank";
    setTimeout(() => (frame.src = src), 60);
  });

  $("#btnLive").addEventListener("click", () => {
    if (!current) return;
    window.open(`live.html?id=${current.id}`, "_blank", "noopener");
  });

  $("#liveBtn").addEventListener("click", () => {
    const g = current || GAMES.find((x) => x.hot) || GAMES[0];
    if (g) window.open(`live.html?id=${g.id}`, "_blank", "noopener");
  });

  /* ---- 初始化 ---- */
  $("#statCount").textContent = GAMES.length;
  $("#year").textContent = new Date().getFullYear();
  renderTags();
  renderChips();
  render();
})();