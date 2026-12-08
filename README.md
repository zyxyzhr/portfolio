# 个人主页

Harlan 的项目主页。Vite + TypeScript，纯静态、零后端，构建产物可以直接扔到任何静态托管上。

卡片可交互：点任意案例 / 场景 / 仓库进入详情页（`#/p/<slug>`），含技术栈、实现路径、指标与证据、真实运行截图。

风格：新拟物（Neumorphism）——页面与元素共用同一底色，只靠两对阴影（左上高光 / 右下阴影）表达凸起与凹陷；
一个光源、一种饱和色，不加描边。参考 [StyleKit · Neumorphism](https://www.stylekit.top/en/styles/neumorphism) 的 token 与用法约束。

## 改内容：不用碰代码

内容全部存在 `public/content.json`，页面在运行时读它。所以有两种改法：

**A. 点着改（推荐）**

```bash
npm run edit
```

它会先构建一次，再在 `http://127.0.0.1:4180/edit.html` 打开编辑器，同时把只读页挂在 `http://127.0.0.1:4180/`。

- 点任何一段文字就能直接改，停手 0.7 秒自动存进 `public/content.json`；
- 卡片可以上移 / 下移 / 删除 / 新增，序号自动重排；
- 截图和头像可以在页面里上传（头像自动裁成 520×520 的 webp）；
- 同时开着只读页，改完 1.5 秒内它会自己变，不用刷新；
- 覆盖前会把旧版本备份到 `public/.backups/`。

编辑器要写你本机的文件，所以只有这个本地服务能提供；部署到公网后打开 `edit.html` 会提示「这是本地编辑器」，只读不可写。

**B. 直接改 JSON**

编辑 `public/content.json`，存盘后只读页刷新即生效（本地服务下会自动跟随）。字段含义见 `src/data/types.ts`。

改完要发布，一条命令：

```bash
npm run publish    # 构建 + 提交 + 推送，GitHub Actions 自动部署
```

它做的事：`npm run build`（先校验 content.json 与截图文件）→ `git add -A` → 有改动才提交 → `git push` → 打印 Actions 进度与站点地址。
没有改动时直接退出，不会产生空提交。约 40 秒后线上生效，打开站点按 Ctrl+F5 强刷。

线上地址：https://zyxyzhr.github.io/portfolio/ （仓库 zyxyzhr/portfolio，公开，Pages 走 Actions）

## 本地跑

```bash
npm install
npm run dev        # http://localhost:5173，改前端即时热更新
npm run build      # 校验 + 构建，输出 dist/
npm run edit       # 构建 + 起编辑器服务（4180）
npm run serve      # 只起服务，不重新构建
npm run preview    # 预览构建产物
```

## 结构

```
index.html              首屏身份段（静态，作为无 JS 兜底）+ 各区块容器
edit.html               本地编辑器外壳（只在本机服务下可用）
public/content.json     ★ 唯一内容源：4 个深度案例 / 12 个落地场景 / 2 个开源仓库 / 3 条做法
src/data/types.ts       内容类型
src/data/content.ts     读取 / 校验 / 轮询 content.json
src/main.ts             首页渲染 + hash 路由（#/p/<slug>）详情页 + 滚动与导航交互
src/editor/editor.ts    点选编辑器：就地改写字段、增删排序、上传图片
scripts/editor-server.mjs    本地写回服务（只绑 127.0.0.1:4180）
scripts/validate-content.mjs 构建前校验：JSON 合法、必填字段、截图文件真实存在
public/img/avatar.webp  头像（520×520，multiply 混色融进底色）
public/shots/           详情页的真实运行截图
src/style.css           设计 token（材质、文字色阶、阴影、排印、栅格）
vite.config.ts          base: './'，根域与子路径都能部署；两个入口
.github/workflows/deploy.yml  推 main 自动构建并发布 GitHub Pages
```

## 加内容

用编辑器点「＋ 新增」即可；手改 JSON 时：

- 深度案例：往 `deepCases` 里加一条（`index` 两位数字，删掉中间条目要顺手改后面的）
- 落地场景：往 `briefCases` 里加一条
- 开源仓库：往 `repos` 里加一条（`mirror` 可选）
- 做法：往 `principles` 里加一条（布局按三列设计，超过三条要一起调栅格）

页面的计数、序号、导航、首屏「现状」面板全部由数组长度推导，不用手动改。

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
