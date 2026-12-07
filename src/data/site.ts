/**
 * 站点内容源。
 *
 * 只有这一个文件承载文案：新增案例、场景、仓库都往数组里加一条，
 * 首页卡片、详情页、计数、导航全部由数据推导，没有需要同步修改的硬编码。
 *
 * 两处口径是硬约束：
 * 1) 对外不写行业、单位、城市、内网地址与端口、客户与业务原值、生产表名；
 * 2) 每个数字都必须能指到一条可重跑的证据，凑不出来就不写。
 */

export type Metric = { value: string; label: string };
export type StackItem = { name: string; role: string };
export type Step = { title: string; detail: string };
export type Evidence = { metric: string; method: string };
export type Shot = { src: string; alt: string; caption: string };

export type DeepCase = {
  slug: string;
  index: string;
  title: string;
  kicker: string;
  summary: string;
  /** 详情页正文：问题、做法、为什么这么做 */
  overview: string[];
  metrics: Metric[];
  stack: StackItem[];
  path: Step[];
  evidence?: Evidence[];
  notes: Array<[string, string]>;
  tags: string[];
  shots: Shot[];
  /** 没有截图时的说明，写给读者看，不写内部借口 */
  shotsNote?: string;
};

export type BriefCase = {
  slug: string;
  title: string;
  note: string;
  tag: string;
  overview: string[];
  stack: string[];
  path: Step[];
  shotsNote?: string;
};

export type Repo = {
  slug: string;
  name: string;
  url: string;
  desc: string;
  stack: string;
  license: string;
  mirror?: { label: string; url: string };
  overview: string[];
  stackDetail: StackItem[];
  path: Step[];
  shots: Shot[];
};

export type Principle = { title: string; body: string };

export const profile = {
  name: 'Harlan',
  role: 'AI Agent · 全栈工程师',
  email: '3097059069@qq.com',
  avatar: './img/avatar.webp',
  statement: '把业务问题做成能取数、能算准、能追责的 Agent\u00a0工程件。',
  intro:
    '长期在企业内的数据密集场景做落地：问数、报告、绩效、会话、看板。方案的重点不在「接通模型」，而在数字对不对、是谁取的数、改坏了能不能退回去。',
  links: [
    { label: 'GitHub', url: 'https://github.com/zyxyzhr' },
    { label: 'Gitee', url: 'https://gitee.com/xyzyzhr' },
  ],
  updated: '2026-12',
};

export const deepCases: DeepCase[] = [
  {
    slug: 'nl2sql',
    index: '01',
    title: '自然语言取数服务',
    kicker: 'MCP · SQL 守卫 · 三层评测',
    summary:
      '业务方在对话框里问一句，几秒内给出对得上账的数字。把「每次人工核数」改造成 40 条金标 + 三层评测可回归的工程件。',
    overview: [
      '业务方要的不是一段像样的 SQL，是一个能对账的数字。这件事的难点从来不在跑通：让模型现场写 SQL，首轮能跑对 0 条；更麻烦的是错了没人知道，因为没人会逐条核数。',
      '所以我先建评测，再调提示词。金标的期望值不是手抄报表，而是跑出来冻结、再换一种写法独立对账——光是复核就抓出三条金标自己的错（把「户」按条计数、少限了范围、结论方向说反）。',
      '评测刻意与被测服务解耦：执行层直调网关，只验数仓数字；生成层换成模型现场写，只验模型会不会写；守卫层进程内 import 生产同源模块，只验越权挡不挡得住。零重启、零审计噪声，随时能跑。',
    ],
    metrics: [
      { value: '40/40', label: '执行层金标通过' },
      { value: '23→40', label: '生成层六轮修正后满分' },
      { value: '17/17', label: '越权写法全部拦截' },
      { value: '149ms', label: '单条端到端 p50' },
    ],
    stack: [
      { name: 'Python + MCP（SSE）', role: '工具协议入口，一人一工作区' },
      { name: 'sqlglot', role: 'SQL 语法树守卫：白名单表、等值限定、禁写与注释绕过' },
      { name: 'MySQL', role: 'Key 注册表、append-only 审计流水、评测结果' },
      { name: '数据中台网关', role: '唯一取数出口，加密提交，只读快照' },
      { name: '自建评测 harness', role: '执行 / 生成 / 守卫 / 表述四层，元测试 44 条' },
    ],
    path: [
      { title: '入口', detail: '知识库工作区里的 MCP 工具。业务方只写自然语言，不碰 SQL。' },
      { title: '鉴权', detail: '按 Key 查权威表解析身份，30 秒缓存，失败即拒——不做「降级放行」。' },
      { title: '守卫', detail: 'SQL 过语法树：只放行登记表，必须带经营单元等值限定，禁写操作、禁 UNION/注释/恒真条件绕过。' },
      { title: '取数', detail: '加密提交中台网关；超时与空结果显式返回，绝不把「查不到」说成「统计为 0」。' },
      { title: '审计', detail: '每次调用落一条不可改记录：谁、问了什么、放行还是拦截、返回几行、耗时多少。' },
      { title: '回归', detail: '40 条金标跑三层评测，报告落盘留档，两个提示词版本能直接对比。' },
    ],
    evidence: [
      { metric: '执行层 40/40', method: '40 条金标的人工 SQL 离线直调网关，快照冻结在某月末' },
      { metric: '生成层 40/40', method: '27B 模型现场生成，每问跑 3 次、3 次全过才计过' },
      { metric: '消融 0/23', method: '同样的提示拿掉口径规则块，repeat=2' },
      { metric: '越权 17/17', method: '17 条用例（含 3 条必放行正例）进程内直调守卫' },
      { metric: 'p50 149ms / p95 213ms', method: '上面 40 条金标，单条「提交 → 取回」计时' },
    ],
    notes: [
      ['守卫', '正则挡不住 CTE、子查询和恒真条件，所以换成语法树；解析失败一律拒绝。'],
      ['坑', '我加过一条「聚合必须带 LIMIT」，模型把它平移到分组明细，7 行被截成 1 行——给模型写硬规则，必须同时写反例和边界。'],
      ['评测', '先证明评测器会失败，再相信它的绿：守卫集里塞了必须放行的正例，表述层配了「把数字改错」的负样本。'],
    ],
    tags: ['MCP', '一人一 Key', 'AST 校验', '评测集'],
    shots: [],
    shotsNote:
      '界面截图未公开：问数入口在内部知识库平台，截图会带出客户数据与内部系统信息。这里用可重跑的指标与评测报告代替。',
  },
  {
    slug: 'report-agent',
    index: '02',
    title: '对话式经营报告 Agent',
    kicker: 'ReAct-lite · 版本快照 · 确定性渲染',
    summary:
      '把一次性生成的报告系统重构成多轮对话改报告：每轮只做增量修改，工作态与版本快照分离，点保存才落版本。',
    overview: [
      '旧版是「填参数、点生成、拿一份报告」，改一句话就得重生成，报告也不落库。重构的核心不是加个对话框，是把「谁说了算」定清楚：内容和版式分开，模型只负责内容。',
      '版式的权威放在会话里：会话的输出格式是唯一真源，模型只产 Markdown，后端用确定性渲染出固定主题的 HTML。早期让模型直写 HTML，风格每次都漂，token 还翻倍。',
      '状态也分成两套：每轮只更新会话工作态，用户点保存才写版本快照。这样「聊到一半」「正式提交」不会混在同一份文件里。',
    ],
    metrics: [
      { value: '17', label: '真实业务会话' },
      { value: '274', label: '工具调用（195 次取数）' },
      { value: '99%', label: '取数成功率' },
      { value: '8 类', label: '图表类型' },
    ],
    stack: [
      { name: '自研 ReAct-lite 编排', role: '4 个工具、步数上限、只读白名单写死在编排层' },
      { name: 'Markdown → HTML 渲染器', role: '版式确定性生成，不让模型碰样式' },
      { name: 'MySQL 双表', role: '会话工作态与版本快照分离' },
      { name: '智能问数 MCP + 数据集接口', role: '双取数通道：SQL 主通道 + 脚本型精选数据集' },
      { name: '两栏工作台前端', role: '对话 + 报告预览/版本对比，固定等高、内部滚动' },
    ],
    path: [
      { title: '取数', detail: '主通道走问数工具（一人一 Key）；无法用纯 SQL 表达的指标走精选数据集接口。' },
      { title: '编排', detail: '每轮把上一版全文 + 对话历史 + 相关数据回灌，指令是「做针对性增量修改」，不是重写。' },
      { title: '渲染', detail: '模型输出 Markdown，后端按固定主题渲染 HTML 供预览与下载，也可切源码看原文。' },
      { title: '保存', detail: '工作态实时更新；点保存才落版本快照，列表与详情带「未保存」标记。' },
      { title: '收敛', detail: '步数打满时禁止再调工具，强制一轮收尾生成并显式标注缺口，不把半截 SQL 当结论。' },
    ],
    evidence: [
      { metric: '17 个业务会话 / 274 次工具调用', method: '会话与工具调用表按会话聚合，取数成功率按 SQL 执行结果统计' },
      { metric: '工具轮 8.4s / 生成轮 7.0s', method: '按轮次计时取平均，不含用户等待输入的时间' },
      { metric: '8 类图表', method: '渲染器支持的图表类型清单，会话里按数据形态自动选' },
    ],
    notes: [
      ['记忆', '长期记忆会反噬：模型照抄旧数字。注入前遮蔽数字、百分比、月份，低相似不注入，同类最多 3 条。'],
      ['口径', '当期与累计口径混用、分子分母不同源、分项之和≠总计——三条自检写进提示词，模型自己先对一遍。'],
      ['取舍', '内网装不上重框架，自研只保 4 个工具；换来的是每个终止条件都能说清楚。'],
    ],
    tags: ['工具编排', '版本回滚', '材料上传', '双取数通道'],
    shots: [],
    shotsNote:
      '界面截图未公开：工作台里是真实经营数据与内部报表结构。可公开的是编排与渲染的分工，正文已经写明。',
  },
  {
    slug: 'perf-agent',
    index: '03',
    title: '绩效考核数字员工',
    kicker: '只读工具 · 口径同源 · 可迁移底座',
    summary:
      '反向解耦：业务系统只包一层只读工具，Agent 放在平台层。换业务域时只换取数层，Agent 与前端不动。',
    overview: [
      '这类项目的诱惑是把 Agent 塞进业务系统里，结果每加一个场景就得改一次业务代码。这里反过来：业务系统只暴露三个只读工具（查询、统计、表结构），Agent 和前端都留在平台层。',
      '最值钱的一次修正不是功能，是口径：模型自己算出 95.11，看板是 94.06，差在分母只算有汇总记录的人。修法不是教模型算，而是把口径做成工具，与看板同源，并在角色文档里禁止自算。',
      '能力拆成三层：取数在工具层、口径在知识层、权限与审计在注册表层。换业务域只动第一层，这是它能在三个场景复用同一套底座的原因。',
    ],
    metrics: [
      { value: '3 个', label: '场景复用同一底座' },
      { value: '0 行', label: '新增员工所需开发' },
      { value: '1.05pt', label: '自算与看板的口径差' },
      { value: '5 min', label: '地址漂移自愈周期' },
    ],
    stack: [
      { name: '只读 MCP 工具', role: 'query / stats / schema 三个工具，业务系统侧只加一层代理' },
      { name: '平台 Agent 层', role: '角色文档、工具授权、对话与会话隔离' },
      { name: 'driver 注册表', role: '工具的声明与放行入口——改配置文件无效，必须走注册表' },
      { name: 'systemd + 自愈脚本', role: '五分钟巡检，兜住容器重启后的地址漂移' },
    ],
    path: [
      { title: '包装', detail: '把业务系统的查询能力包成只读工具，不暴露写接口，也不搬数据副本。' },
      { title: '注册', detail: '平台侧在 driver 注册表里声明工具并逐项放行，默认策略不留「待确认」。' },
      { title: '口径', detail: '统计口径做成独立工具，与看板同源；角色文档明写「不许自己算」。' },
      { title: '对话', detail: '前端只加一层流式代理，业务系统不感知模型；问答与取数全在平台层完成。' },
      { title: '自愈', detail: '定时核对工具可达性，地址漂移就重连，避免出现「连不上数字员工」。' },
    ],
    evidence: [
      { metric: '口径差 1.05 个百分点', method: '同一批人同一月份，模型自算与看板值逐项比对' },
      { metric: '3 个场景复用', method: '同一底座接入绩效、督导、会话三类数据的实际部署' },
      { metric: '5 分钟自愈', method: '巡检脚本周期，按容器重启后的恢复时间实测' },
    ],
    notes: [
      ['托管', '工具客户端由平台 driver 体系托管，改配置文件不生效——只能注册并放行，这点踩过。'],
      ['默认策略', '默认 ask 会把人拖到超时；生产必须显式 allow，并在角色文档里写清楚。'],
      ['可迁移', '新增数字员工只需注册与授权，不写代码——这是三层拆分的目的，不是副产品。'],
    ],
    tags: ['MCP', '权限注册表', '口径治理', '可复用架构'],
    shots: [],
    shotsNote: '界面截图未公开：绩效明细与人员数据属于内部信息。可公开的是架构与口径治理的做法。',
  },
  {
    slug: 'chat-archive',
    index: '04',
    title: '会话存档与分类',
    kicker: '增量拉取 · 媒体识别 · 只读问数',
    summary:
      '会话内容的增量拉取、解密落库与媒体识别，再把数据以只读工具暴露给数字员工，前端直接用自然语言问数。',
    overview: [
      '这件事的工程量不在解密，在「可重跑」：拉取要能断点续传，解密要幂等，媒体识别不能堵在请求链路上。',
      '数据进来之后才有价值：按业务意图分类、把分类结果回写，问数才有多维口径可用。',
      '对外只开只读工具：问数拿到的是统计与摘要，不是原始聊天记录。这条边界是设计时定死的，不是事后补的。',
    ],
    metrics: [
      { value: '近两万', label: '已归档会话条数' },
      { value: '3 类', label: '语音 / 图片 / 文件识别' },
      { value: '1 套', label: '对外只读工具' },
      { value: '0', label: '对外暴露的原始对话' },
    ],
    stack: [
      { name: '会话存档 SDK + RSA', role: '拉取与解密，私钥不出服务器' },
      { name: '游标式增量管道', role: '按序拉取、失败可重跑、落库幂等' },
      { name: '常驻媒体识别作业', role: '语音转写、图片与文件解析，与请求链路解耦' },
      { name: 'MySQL + 只读 MCP', role: '结构化落库，对外只暴露统计与摘要工具' },
      { name: '自然语言问数页签', role: '数字员工在前端直接问，不写 SQL' },
    ],
    path: [
      { title: '拉取', detail: '按游标增量拉取，记录进度；中断后从断点继续，不重不漏。' },
      { title: '解密', detail: 'RSA 解密在服务端完成，幂等落库，重复处理不产生重复行。' },
      { title: '识别', detail: '语音、图片、文件交给常驻作业异步处理，结果回写，不阻塞会话查询。' },
      { title: '分类', detail: '按业务意图打标，分类结果作为新字段回写，原始内容不动。' },
      { title: '对外', detail: '只读 MCP 暴露统计与摘要；角色文档限制可用维度，原始对话不出库。' },
    ],
    evidence: [
      { metric: '近两万条会话', method: '归档表按会话去重计数，口径与业务确认过' },
      { metric: '3 类媒体识别', method: '语音、图片、文件的识别作业清单与成功率日志' },
      { metric: '0 原始对话外泄', method: '对外工具的参数与返回字段清单，逐项比对' },
    ],
    notes: [
      ['管道', '拉取与解密分离、游标续传；媒体识别搬成常驻作业，避免请求期阻塞。'],
      ['边界', '只读工具 + 分类字段对外，问数拿到统计与摘要，不是原始聊天记录。'],
      ['幂等', '同一批数据重跑不重复落库——这是后来出问题时能安心重放的前提。'],
    ],
    tags: ['数据管道', 'RSA 解密', '多模态', '只读 MCP'],
    shots: [],
    shotsNote: '界面截图未公开：控制台里是真实会话内容。可公开的是管道结构与边界设计。',
  },
];

export const briefCases: BriefCase[] = [
  {
    slug: 'agent-platform',
    title: '数字员工管理平台',
    note: '多租户注册即入册，新增员工不改代码',
    tag: '平台',
    overview: [
      '数字员工一个个上线之后，管理本身成了瓶颈：谁有权用哪个工具、看到哪份数据，散在各处配置文件里。',
      '做法是把「注册」变成唯一入口：员工、工具、权限、看板位在一张注册表里声明，前端与调度自动发现。',
    ],
    stack: ['注册制元数据', '多租户隔离', '前端自动发现', '接口规范'],
    path: [
      { title: '建模', detail: '员工 / 工具 / 权限 / 展示位四张声明表，彼此用 id 关联。' },
      { title: '发现', detail: '前端与调度读注册表生成导航与任务，不写死列表。' },
      { title: '验收', detail: '新增一个员工只走注册流程，不改代码即可上线。' },
    ],
    shotsNote: '界面截图未公开：包含内部组织与权限结构。',
  },
  {
    slug: 'ops-wall',
    title: '区域运营大屏',
    note: '16:9 无人值守轮播，先核查数据可获取性再设计',
    tag: '大屏',
    overview: [
      '大屏的第一版通常死在「数据拿不到」：设计图上有 12 个指标，能稳定取到的只有 7 个。',
      '所以先做可获取性核查表，再定版式；页面按 16:9 固定画布做，2 米外可读。',
    ],
    stack: ['固定画布缩放', '数据可获取性核查', '轮播与分页', '口径标注'],
    path: [
      { title: '核查', detail: '逐指标确认来源、更新频率与口径，拿不到的换掉而不是凑数。' },
      { title: '版式', detail: '按信息量定主次：一块主图、两块趋势、若干明细列表。' },
      { title: '自检', detail: '格子溢出、列底留白、字号下限逐项量，不靠肉眼。' },
    ],
    shotsNote: '界面截图未公开：大屏上是真实经营数据。',
  },
  {
    slug: 'news-wall',
    title: '每日资讯大屏',
    note: '抓取、去重、摘要、发布，每天定时无人干预',
    tag: '自动化',
    overview: [
      '要的不是一个能看资讯的页面，是一条每天早上自动跑完的流水线：抓取、去重、摘要、生成、发布。',
      '失败必须响：数据源变了、抓空了、生成失败，都要在日志和推送里看见，不能静默出半张屏。',
    ],
    stack: ['定时任务', '去重与聚类', '模型摘要', '静态发布'],
    path: [
      { title: '抓取', detail: '多源抓取 + 归一化，先落原始数据再加工。' },
      { title: '摘要', detail: '按条摘要、按主题归类，超长条目截断后重试。' },
      { title: '发布', detail: '生成静态页并原子替换，失败保留上一版。' },
    ],
    shotsNote: '界面截图未公开：屏内是抓取到的第三方资讯与内部品牌位。',
  },
  {
    slug: 'doc-automation',
    title: '公文纪要自动化',
    note: '格式对齐到 XML 级：字号、行距、表格字体逐项固定',
    tag: '文档',
    overview: [
      '公文类交付物的验收标准不是「差不多」，是逐项对齐：正文仿宋三号、行距按固定磅值、表格字体单独指定。',
      '做法是把格式写进生成器的模板层，人只改内容，格式不可能被手滑改坏。',
    ],
    stack: ['docx 模板', '样式与网格', '表格字体规则', '批量生成脚本'],
    path: [
      { title: '抽格式', detail: '从历史定稿里抽出页面网格、字体、行距、缩进，写成参数。' },
      { title: '套模板', detail: '生成时先落样式再灌内容，避免逐段手工设置。' },
      { title: '对齐', detail: '与历次文件逐项比对，字距行距表格字体都要一致。' },
    ],
    shotsNote: '界面截图未公开：文档内容涉及内部会议信息。',
  },
  {
    slug: 'field-assistant',
    title: '一线装维助手',
    note: '知识库问答 + 业务查询，面向一线人员的演示版',
    tag: 'RAG',
    overview: [
      '一线场景的对话要短、要准、要能查：问一句「这个型号怎么开通」，答案得带步骤和出处。',
      '做法是知识库检索 + 业务查询两个工具并存，模型只负责组织语言，数字与步骤都来自工具。',
    ],
    stack: ['知识库检索', '业务查询工具', '流式输出', '演示打包'],
    path: [
      { title: '建库', detail: '把操作手册按步骤切块，保留章节层级供引用。' },
      { title: '工具', detail: '套餐与设备查询做成工具，答案里的关键数字不允许模型编。' },
      { title: '演示', detail: '打包成可演示版本，弱网也能跑完一轮问答。' },
    ],
    shotsNote: '界面截图未公开：演示环境接了内部业务数据。',
  },
  {
    slug: 'marketing-kit',
    title: '营销材料自动化',
    note: '一套取数口径产出多个版本文档，不手改数字',
    tag: '文档',
    overview: [
      '同一份活动材料要出普通版、公文版、精简版，过去是三份文档各改一遍，数字慢慢就不一致了。',
      '改成一份数据源 + 一套模板变量，三个版本由脚本生成，改数字只改一处。',
    ],
    stack: ['取数 SQL', '模板变量', '多版本文档生成', '口径核对'],
    path: [
      { title: '取数', detail: '活动涉及的指标固化成 SQL，跑一次产出结构化数据。' },
      { title: '模板', detail: '三个版本共用一套变量名，版式差异只在模板层。' },
      { title: '核对', detail: '生成后回读文档里的数字，与数据源逐项比对。' },
    ],
    shotsNote: '界面截图未公开：材料含内部活动与业务数字。',
  },
  {
    slug: 'daily-ops',
    title: '经营督导取数',
    note: '日报与月度经营表的口径固化成脚本',
    tag: '数据',
    overview: [
      '督导表每天要出，人工拼表最费的不是时间，是每天的口径可能不一样。',
      '把口径写进脚本、把差异写进输出，人只判读异常，不再重复取数。',
    ],
    stack: ['指标口径脚本', '日 / 月两个粒度', '异常差异标注', '结果落盘'],
    path: [
      { title: '固化', detail: '每个指标一条 SQL，口径、时间范围、过滤条件都写死在脚本里。' },
      { title: '对账', detail: '分项之和与总计自动校验，不等就标出来而不是照发。' },
      { title: '复用', detail: '日报与月表共用同一批口径，避免两套数字。' },
    ],
    shotsNote: '界面截图未公开：督导表是内部经营数据。',
  },
  {
    slug: 'access-review',
    title: '权限与越权验证',
    note: 'Key 签发迁移、审计导出、攻击向量回归',
    tag: '安全',
    overview: [
      '取数服务对外开放之后，最该被验证的不是功能，是边界：谁能拿到哪些数，越权写法挡不挡得住。',
      '所以做了 Key 生命周期管理、审计导出和一套攻击向量回归，把它当成能被反复执行的测试，而不是一次性渗透。',
    ],
    stack: ['Key 生命周期', '审计导出', '越权用例集', '回归脚本'],
    path: [
      { title: '签发', detail: '一人一 Key，绑定工号与部门，换人走迁移而不是共用。' },
      { title: '回归', detail: '越权写法整理成用例集，每次改动都跑一遍，含必放行正例。' },
      { title: '审计', detail: '按人、按天导出调用记录，拦截与放行都要有痕。' },
    ],
    shotsNote: '界面截图未公开：审计记录含人员与调用明细。',
  },
  {
    slug: 'agent-ide',
    title: 'Agent 接入 IDE',
    note: '协议接入排障，定位首次工具调用卡死的根因',
    tag: '协议',
    overview: [
      '把 Agent 接进编辑器不是一个配置项，是一串协议握手：初始化、能力协商、工具调用、流式回传。',
      '第一次调用必卡死，看起来像超时，实际是握手阶段漏了回执——定位到这一点之后接法就标准化了。',
    ],
    stack: ['ACP 协议', '进程与握手', '流式回传', '日志定位'],
    path: [
      { title: '复现', detail: '把卡死收敛成最小步骤：首次调用必现，重试即通。' },
      { title: '定位', detail: '抓协议帧，发现握手缺一条回执，客户端在等一个不会来的响应。' },
      { title: '固化', detail: '把接法写成配置与文档，换机器不用重新排障。' },
    ],
    shotsNote: '界面截图未公开：编辑器里的工作区含内部路径与项目名。',
  },
  {
    slug: 'a2a-lab',
    title: '双 Agent 跨机协作',
    note: '本地模型与远程 Agent 按协议交接任务',
    tag: '协议',
    overview: [
      '两台机器各有一个 Agent：本地跑小模型，远程那台有工具和权限。任务要能从一个交到另一个。',
      '跑通之后最有价值的结论不是「能协作」，而是「什么时候不该协作」——多一跳就多一次失败面。',
    ],
    stack: ['A2A 协议', '节点发现', '任务交接', '失败回传'],
    path: [
      { title: '组网', detail: '两台机器在同一私有网络内互见，不开公网端口。' },
      { title: '交接', detail: '任务描述、上下文、结果三段结构化传递，不靠自然语言约定。' },
      { title: '复盘', detail: '记录每一步耗时与失败点，判断哪些任务不值得多一跳。' },
    ],
    shotsNote: '界面截图未公开：会话里含本机路径与节点地址。',
  },
  {
    slug: 'asr-bench',
    title: '语音识别批量压测',
    note: '长音频分片，测长度曲线、准确率与显存占用',
    tag: '多模态',
    overview: [
      '语音识别接进来容易，敢用不容易：多长的音频会掉字、并发上去显存够不够，都得有数。',
      '做法是按长度切片做压测，把「准确率随长度衰减」和「显存随并发上升」画成曲线，再接进业务。',
    ],
    stack: ['批量压测脚本', '分片策略', '准确率与耗时统计', '资源观测'],
    path: [
      { title: '样本', detail: '按 10s / 30s / 60s / 长音频分层采样真实语音。' },
      { title: '压测', detail: '固定并发逐层压，记录字错率、耗时与显存峰值。' },
      { title: '结论', detail: '定出可用长度上限与并发策略，写进接入文档。' },
    ],
    shotsNote: '界面截图未公开：音频样本来自内部业务会话。',
  },
  {
    slug: 'patrol-agent',
    title: '主动巡检 Agent',
    note: '阈值命中才唤起归因，不命中就不花模型成本',
    tag: '编排',
    overview: [
      '让 Agent 定时看指标，最贵的错法是每轮都问一遍模型：绝大多数时间指标是正常的。',
      '改成确定性判断在前、模型归因在后：阈值不命中就结束，命中才唤起 Agent 下钻。',
    ],
    stack: ['定时任务', '阈值规则', 'Agent 按需唤起', '简报推送'],
    path: [
      { title: '判断', detail: '纯规则算阈值与同比环比，命中才进入下一步。' },
      { title: '归因', detail: '命中后带着异常项下钻取数，定位到具体维度。' },
      { title: '简报', detail: '只推命中项与结论，不推「一切正常」的噪音。' },
    ],
    shotsNote: '设计阶段，尚无运行界面。',
  },
];

export const repos: Repo[] = [
  {
    slug: 'remote-kit',
    name: 'hermes-remote-kit',
    url: 'https://github.com/zyxyzhr/hermes-remote-kit',
    desc: '把 Agent 装在口袋里：手机经组网直连家里的机器，不开公网端口、不走第三方中继。含 Android 客户端与自助打包。',
    stack: 'Android / Node / Tailscale',
    license: 'MIT',
    overview: [
      '想在手机上用家里那台常开的机器跑 Agent，常规做法是内网穿透 + 公网端口 + 中继，等于把机器挂到公网上。',
      '这个项目反过来：走 Tailscale 组网，手机和机器互相直连（打不通时降级到 DERP 中继），没有任何公网入口，也没有第三方聊天账号在中间。',
      '打包链是「无 Gradle」的：JDK + Android SDK + adb 直接构建签名 APK，一条命令出包，换机器只要跑一次自检。',
    ],
    stackDetail: [
      { name: 'Tailscale 组网', role: '设备直连，DERP 兜底；不开公网端口' },
      { name: 'Android 客户端', role: '原生 WebView + 会话管理，SSE 流式接收' },
      { name: 'Node 侧服务', role: '会话代理与鉴权，复用 Agent 的 HTTP 接口' },
      { name: '无 Gradle 打包链', role: 'javac / d8 / aapt2 手工链路 + 自签 keystore' },
      { name: 'doctor 自检', role: '一步一验：工具链、网络、后端鉴权' },
    ],
    path: [
      { title: '组网', detail: '两台设备加入同一 tailnet，确认 direct 直连（不通时看 DERP）。' },
      { title: '起服务', detail: '在常开的机器上起 Node 侧服务，只监听私有地址。' },
      { title: '打客户端', detail: '跑打包链产出签名 APK，装到手机上。' },
      { title: '自检', detail: 'doctor 依次验 Node / JDK / SDK / adb / 网络 / 后端鉴权，哪一步红就停在哪一步。' },
      { title: '使用', detail: '手机端直接对话，SSE 流式回传；机器不在同一个 Wi-Fi 也能用。' },
    ],
    shots: [
      {
        src: './shots/chat.png',
        alt: '手机端与家中机器上的 Agent 对话，查询组网节点状态',
        caption: '手机端真实对话：问组网状态，Agent 直接取节点数据并整理成表。',
      },
      {
        src: './shots/doctor.png',
        alt: 'doctor 自检输出，逐项检查本机工具链',
        caption: 'doctor 自检：Node、JDK、Android SDK、adb 逐项 ok 才继续。',
      },
    ],
  },
  {
    slug: 'my-agent',
    name: 'my-agent',
    url: 'https://github.com/zyxyzhr/my-agent',
    desc: '六讲、纯标准库、零依赖、约 500 行：从裸 HTTP 手写一个 Agent 骨架，而不是 import 一个框架。',
    stack: 'Python / stdlib',
    license: 'MIT',
    mirror: { label: 'Gitee 镜像', url: 'https://gitee.com/xyzyzhr/MyAgent' },
    overview: [
      '讲 Agent 架构的材料很多，能让人从零写出来的很少——大部分是「装个框架，调三个 API」。',
      '这门课从裸 HTTP 请求开始：没有 SDK、没有依赖，工具调用、循环终止、错误兜底全部手写，六讲约 500 行。',
      '目的是让人在遇到真实故障时知道该看哪一层：是协议、是循环，还是工具本身。',
    ],
    stackDetail: [
      { name: 'Python 标准库', role: '零第三方依赖，urllib 直连 OpenAI 兼容接口' },
      { name: '手写工具调用', role: 'schema 声明、参数校验、结果回填' },
      { name: '循环与终止', role: '步数上限、无工具输出即收尾、异常回灌' },
      { name: '课程结构', role: '六讲递进，每讲可独立运行' },
      { name: '测试', role: '纯离线用例，不打真实模型' },
    ],
    path: [
      { title: '第 1 讲', detail: '裸 HTTP 调一次对话接口，把响应结构看清楚。' },
      { title: '第 2–3 讲', detail: '定义工具 schema，解析模型的工具调用请求并回填结果。' },
      { title: '第 4 讲', detail: '写成循环：什么时候继续、什么时候收尾、步数怎么兜底。' },
      { title: '第 5 讲', detail: '错误处理：工具报错、模型跑偏、超时与重试。' },
      { title: '第 6 讲', detail: '拼成可复用的骨架，对照框架实现找差异。' },
    ],
    shots: [
      {
        src: './shots/my-agent-demo.gif',
        alt: '终端里运行手写 Agent：工具调用、计算、时间查询与除零错误兜底',
        caption: '真实运行：工具调用有日志，计算器除零时把异常翻译成人话再回答。',
      },
    ],
  },
];

export const principles: Principle[] = [
  {
    title: '先建评测，再调参数',
    body: '没有金标就说「更准了」是自述，不是结果。评测器要先能失败，绿才有意义。',
  },
  {
    title: '数字只对账，不信自述',
    body: '写进材料的每个数字都要能指到一条可重跑的证据；对不上就改表述，不改证据。',
  },
  {
    title: '能力拆三层',
    body: '取数在工具层，口径在知识层，权限与审计在注册表层。换业务域只动第一层。',
  },
];

export const meta = {
  get sceneCount(): number {
    return deepCases.length + briefCases.length;
  },
};

/* ---------- 查询辅助：详情页路由用 ---------- */
export type DetailRoute =
  | { kind: 'deep'; item: DeepCase }
  | { kind: 'brief'; item: BriefCase }
  | { kind: 'repo'; item: Repo };

export const findDetail = (slug: string): DetailRoute | undefined => {
  const deep = deepCases.find((item) => item.slug === slug);
  if (deep) return { kind: 'deep', item: deep };

  const brief = briefCases.find((item) => item.slug === slug);
  if (brief) return { kind: 'brief', item: brief };

  const repo = repos.find((item) => item.slug === slug);
  if (repo) return { kind: 'repo', item: repo };

  return undefined;
};

/** 详情页「上一项 / 下一项」的顺序：深卡 → 速卡 → 仓库 */
export const flatOrder = [
  ...deepCases.map((item) => ({ slug: item.slug, title: item.title })),
  ...briefCases.map((item) => ({ slug: item.slug, title: item.title })),
  ...repos.map((item) => ({ slug: item.slug, title: item.name })),
];
