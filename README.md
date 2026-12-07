# 个人主页

Harlan 的项目主页。Vite + TypeScript，纯静态、零后端，构建产物可以直接扔到任何静态托管上。

卡片可交互：点任意案例 / 场景 / 仓库进入详情页（`#/p/<slug>`），含技术栈、实现路径、指标与证据、真实运行截图。

风格：新拟物（Neumorphism）——页面与元素共用同一底色，只靠两对阴影（左上高光 / 右下阴影）表达凸起与凹陷；
一个光源、一种饱和色，不加描边。参考 [StyleKit · Neumorphism](https://www.stylekit.top/en/styles/neumorphism) 的 token 与用法约束。

## 本地跑

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 输出 dist/
npm run preview    # 预览构建产物
```

## 结构

```
index.html              首屏身份段（静态，作为无 JS 兜底）+ 各区块容器
src/data/site.ts        ★ 唯一内容源：4 个深度案例 / 12 个落地场景 / 2 个开源仓库 / 3 条做法
src/main.ts             首页渲染 + hash 路由（#/p/<slug>）详情页 + 滚动与导航交互
public/img/avatar.webp  头像（520×520，multiply 混色融进底色）
public/shots/           详情页的真实运行截图
src/style.css           设计 token（材质、文字色阶、阴影、排印、栅格）
public/favicon.svg
vite.config.ts          base: './'，根域与子路径都能部署
.github/workflows/deploy.yml  推 main 自动构建并发布 GitHub Pages
```

## 加内容

改 `src/data/site.ts` 一个文件就够了，页面上的计数、序号、导航、首屏「现状」面板全部由数组长度推导：

- 深度案例：往 `deepCases` 里加一条（`index` 用两位数字字符串）
- 落地场景：往 `briefCases` 里加一条
- 开源仓库：往 `repos` 里加一条（`mirror` 可选）
- 做法：往 `principles` 里加一条（布局按三列设计，超过三条要一起调栅格）

## 对外口径（重要）

对外只写「企业级落地案例」，不写行业、单位、城市、内网地址与端口。
每个数字都要能指到一条可重跑的证据；对不上就改表述，不改证据。
公开仓库是公开的——提交前按能力库的 `sanitize.py --strict` 过一遍，或至少自查：
工号、内网 IP 与端口、客户与业务原值、生产表名、同事姓名，一律不出现。

## 部署到 GitHub Pages

仓库 Settings → Pages → Source 选 **GitHub Actions**，然后推 `main` 即可，
`.github/workflows/deploy.yml` 会自动 `npm ci && npm run build` 并发布 `dist/`。

访问地址：

- 仓库名 `zyxyzhr.github.io` → `https://zyxyzhr.github.io/`
- 其它仓库名 → `https://zyxyzhr.github.io/<仓库名>/`

`base: './'` 让两种路径都能正常加载资源，无需改配置。

想换自定义域名（路线 B/C）时：在 Pages 里填域名，再在 DNS 加一条 CNAME 指向 `zyxyzhr.github.io`，
站点代码一行都不用改。

## 字体

`@fontsource-variable` 自带按 unicode-range 切片：构建产物列了全部分片文件，
但浏览器只会按页面实际用到的字取分片，中文不必额外做子集化，文本改动也不会掉字。
