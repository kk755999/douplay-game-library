// 从 GameDistribution 公开游戏目录抓取游戏元数据，生成 data/gd-games.js
// 用法：node scripts/import-gd.mjs [目标数量]
// 数据来源：gamedistribution.com 页面内嵌的 __NEXT_DATA__（Next.js SSR 数据）
import fs from "node:fs/promises";
import path from "node:path";

const TARGET = Number(process.argv[2] || 260);
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const CONCURRENCY = 8;

const CAT = {
  Casual: "休闲", Action: "动作", Puzzle: "益智", Arcade: "街机", Racing: "竞速",
  Sports: "体育", Shooting: "射击", Strategy: "策略", Adventure: "冒险", Board: "棋盘",
  Girls: "女生", Kids: "儿童", Cooking: "烹饪", ".io": "多人竞技", Hypercasual: "超休闲",
  Simulation: "模拟", Word: "文字", Card: "卡牌", Match3: "消除", Mahjong: "麻将",
  Clicker: "放置", Entertainment: "娱乐", Multiplayer: "多人", Art: "绘画", Music: "音乐",
  Physics: "物理", Bubble: "泡泡", Merge: "合成", Tower: "塔防", Idle: "放置",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getHtml(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" } });
      if (res.ok) return await res.text();
      if (res.status === 404) return "";
    } catch {
      /* 重试 */
    }
    await sleep(300 * i);
  }
  return "";
}

function nextData(html) {
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

/** 从页面数据里取「完整游戏对象」（含 categories / mobileMode / instruction） */
function pickFullGame(data) {
  let found = null;
  (function walk(n) {
    if (!n || typeof n !== "object" || found) return;
    if (Array.isArray(n)) return n.forEach(walk);
    if (n.objectID && n.title && Array.isArray(n.categories)) {
      found = n;
      return;
    }
    Object.values(n).forEach(walk);
  })(data);
  return found;
}

/** 从页面数据里取所有「相似游戏」条目，用于扩展目录 */
function pickHits(data) {
  const hits = [];
  (function walk(n) {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(walk);
    if (n.objectID && n.title && /^[0-9a-f]{32}$/.test(n.objectID)) {
      const slug = n.slugs?.[0]?.name;
      if (slug) hits.push({ id: n.objectID, title: String(n.title).trim(), slug });
    }
    Object.values(n).forEach(walk);
  })(data);
  return hits;
}

function firstSentence(text, len = 90) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  const cut = t.split(/(?<=[.!?。！？])\s/)[0];
  return cut.length > len ? cut.slice(0, len) + "…" : cut;
}

function normalize(g) {
  const cats = (g.categories || []).map((c) => CAT[c]).filter(Boolean);
  // 优先取更具体的分类（Casual 太笼统，放最后）
  const cat = cats.find((c) => c !== "休闲") || cats[0] || "休闲";
  return {
    id: g.objectID,
    title: String(g.title).trim(),
    cat,
    orient: g.mobileMode === "Portrait" ? "P" : "L",
    company: (g.company || "").trim(),
    ins: firstSentence(g.instruction || g.description || "", 110),
    tags: (g.tags || []).filter((t) => typeof t === "string").slice(0, 3),
  };
}

async function main() {
  const games = new Map();
  const visited = new Set();
  const queue = [];

  console.log("拉取首页…");
  const homeData = nextData(await getHtml("https://gamedistribution.com/games/"));
  for (const h of homeData ? pickHits(homeData) : []) {
    if (!visited.has(h.slug)) {
      visited.add(h.slug);
      queue.push(h);
    }
  }
  console.log(`首页拿到 ${queue.length} 个入口`);

  let cursor = 0;
  let done = 0;
  while (games.size < TARGET && cursor < queue.length) {
    const batch = queue.slice(cursor, cursor + CONCURRENCY);
    cursor += CONCURRENCY;

    const pages = await Promise.all(
      batch.map(async (item) => {
        if (games.has(item.id)) return null;
        const html = await getHtml(`https://gamedistribution.com/games/${item.slug}/`);
        const data = nextData(html);
        if (!data) return null;
        const full = pickFullGame(data);
        if (!full) return null;
        return { full, hits: pickHits(data) };
      })
    );

    for (const page of pages) {
      if (!page) continue;
      const g = normalize(page.full);
      if (g.id && !games.has(g.id)) {
        games.set(g.id, g);
        done++;
      }
      for (const h of page.hits) {
        if (!visited.has(h.slug)) {
          visited.add(h.slug);
          queue.push(h);
        }
      }
    }

    if (done && done % 8 < CONCURRENCY) {
      console.log(`已收集 ${games.size} 款 / 目标 ${TARGET}（待抓入口 ${queue.length - cursor}）`);
    }
  }

  const list = [...games.values()].slice(0, TARGET);
  const rows = list.map((g) => JSON.stringify([g.id, g.title, g.cat, g.orient, g.company, g.ins]));
  const body =
    `/* 自动生成：node scripts/import-gd.mjs —— 数据来源 GameDistribution 公开目录\n` +
    `   字段：[对象ID, 名称, 中文分类, 横竖屏(P/L), 开发商, 玩法说明] */\n` +
    `window.GD_GAMES=[\n${rows.join(",\n")}\n];\n`;
  await fs.mkdir(path.join(process.cwd(), "data"), { recursive: true });
  await fs.writeFile(path.join(process.cwd(), "data", "gd-games.js"), body, "utf8");
  const stat = await fs.stat(path.join(process.cwd(), "data", "gd-games.js"));
  console.log(`写入 data/gd-games.js：${list.length} 款，${(stat.size / 1024).toFixed(1)} KB`);

  const byCat = {};
  for (const g of list) byCat[g.cat] = (byCat[g.cat] || 0) + 1;
  console.log("分类分布：", byCat);
  console.log(`竖屏 ${list.filter((g) => g.orient === "P").length} 款`);
}

main().catch((e) => {
  console.error("失败:", e);
  process.exit(1);
});
