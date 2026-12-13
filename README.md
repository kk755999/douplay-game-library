# 抖玩库 DouPlay · 直播游戏库

一个纯静态、零依赖的网页游戏库，为直播间场景设计：打开即玩、无需安装，可直接用 OBS「浏览器源」把游戏画面推进直播间。

- 6 款原生 HTML5 小游戏（2048 / 贪吃蛇 / 打砖块 / 记忆翻牌 / 扫雷 / 五子棋）
- 搜索、分类筛选、热度排序、游戏弹层试玩
- 「直播模式」：`live.html?id=xxx` 全屏纯净页，适合直接给 OBS 抓取
- 无需构建、无需服务器，纯 HTML + CSS + JS

## 目录结构

```
game-library/
├── index.html            # 主页：搜索 / 分类 / 卡片 / 试玩弹层
├── live.html             # 直播模式：单游戏全屏页（OBS 浏览器源用这个）
├── css/style.css         # 全站样式
├── js/games.js           # 游戏库数据（改这里就能增删游戏）
├── js/app.js             # 主页渲染与交互逻辑
└── games/                # 每个游戏一个自包含 HTML
    ├── 2048.html
    ├── snake.html
    ├── breakout.html
    ├── memory.html
    ├── minesweeper.html
    └── gomoku.html
```

## 本地预览

任选一种：

```bash
# Python
python3 -m http.server 8080

# Node
npx serve .
```

然后打开 http://localhost:8080

> 直接双击 `index.html` 也能跑，但用本地服务器更接近线上环境。

## 部署到 GitHub Pages

```bash
git init
git add .
git commit -m "init: DouPlay game library"
git branch -M main
git remote add origin https://github.com/<你的用户名>/game-library.git
git push -u origin main
```

推送后在仓库 **Settings → Pages** 里把 Source 设为 `main` 分支 `/ (root)`，几十秒后访问：

```
https://<你的用户名>.github.io/game-library/
```

## 新增一款游戏

1. 把游戏页面放进 `games/`，建议保持自包含（CSS/JS 写在同一个文件里），宽高自适应。
2. 在 `js/games.js` 里加一条数据：

```js
{
  id: "mygame",                 // 唯一 id，也用于 live.html?id=mygame
  title: "游戏名",
  tagline: "一句话简介",
  cat: "休闲",                  // 分类，会自动出现在筛选栏
  tags: ["标签1", "标签2"],
  hot: false,
  heat: 60,                     // 热度，用于排序
  added: "2026-12-13",
  icon: "🎯",
  c1: "#25f4ee", c2: "#fe2c55", // 卡片封面渐变色
  file: "games/mygame.html",
  desc: "详细介绍",
  howto: ["操作 1", "操作 2"],
  scene: "适合怎样的直播场景"
}
```

3. 刷新页面即可看到，筛选栏和统计数字都会自动更新。

## 直播用法（OBS）

1. 把站点部署上线，拿到公开网址。
2. OBS → 来源 → 加号 → **浏览器**。
3. URL 填 `https://<你的域名>/live.html?id=snake`，勾选「关闭源时关闭页面」，宽高设 1080×1920（竖屏）或 1920×1080。
4. 想完全去掉角落标识，加参数 `&clean=1`。
5. 场景里可以叠加摄像头、贴纸、弹幕插件。

## 合规提示

抖音直播间**不能**挂第三方网站链接（属于「诱导第三方」违规），直播中展示网址、二维码、联系方式同样违规。合规的直播挂载只有平台自带能力：游戏「小手柄」（需游戏厂商通过开放平台接入）、小程序挂载等。

所以这个站的正确定位是：

- 站外/私域的游戏库官网，用于主页作品、粉丝群、私信里的正常分享
- OBS 里作为**游戏画面素材源**推流（画面本身不违规，但直播内容仍受《直播行为规范》约束：不能虚假宣传福利、不能挂非官方棋牌、不能诱导私下交易）
- 后续想接官方游戏推广，需要走抖音开放平台的小手柄/小游戏接入流程，用官方通道挂载

另外无人直播本身风险高：平台对「使用作弊工具伪装直播」「循环录播」有明确处罚，建议以真人出镜/真人操作 + 这个库作为游戏素材为主。

## License

代码 MIT。游戏均为原生实现，未使用任何第三方素材或平台官方素材。