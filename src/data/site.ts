/**
 * 站点内容源。
 *
 * 只有这一个文件承载文案：新增一个案例 / 一个仓库，往数组里加一条即可，
 * 页面结构、计数、导航、spec plate 全部由数据推导，不存在需要同步修改的硬编码。
 * 数字口径要求：可指到一条能重跑的证据；对外不出现客户数据、内网地址、业务原值。
 */

export type Metric = {
  /** 数值，走等宽数字排版 */
  value: string;
  /** 口径说明，一句话 */
  label: string;
};

export type DeepCase = {
  /** 卡片序号，01 起 */
  index: string;
  title: string;
  /** 标题下一行的领域标签 */
  kicker: string;
  summary: string;
  metrics: Metric[];
  /** 难点与取舍：[标签, 说明] */
  notes: Array<[string, string]>;
  tags: string[];
};

export type BriefCase = {
  title: string;
  note: string;
  tag: string;
};

export type Repo = {
  name: string;
  url: string;
  desc: string;
  /** 技术栈，斜杠分隔 */
  stack: string;
  license: string;
  /** 可选：镜像或补充链接 */
  mirror?: { label: string; url: string };
};

export type Principle = {
  title: string;
  body: string;
};

export const profile = {
  name: '赵浩然',
  role: 'AI Agent · 应用工程',
  statement: '把业务问题做成能取数、能算准、能追责的 Agent 工程件。',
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
    index: '01',
    title: '自然语言取数服务',
    kicker: 'MCP · SQL 守卫 · 三层评测',
    summary:
      '业务方在对话框里问一句，几秒内给出对得上账的数字。把「每次人工核数」改造成 40 条金标 + 三层评测可回归的工程件。',
    metrics: [
      { value: '40/40', label: '执行层金标通过' },
      { value: '23→40', label: '生成层六轮修正后满分' },
      { value: '17/17', label: '越权写法全部拦截' },
      { value: '149ms', label: '单条端到端 p50' },
    ],
    notes: [
      ['守卫', 'SQL 过语法树：只放行登记表，必须按经营单元等值限定，禁写、禁注释与恒真条件绕过。'],
      ['审计', '每次调用落一条 append-only 记录——谁问、问了什么、放行还是拦截、返回几行、耗时多少。'],
      ['评测', '执行层直调网关、守卫层进程内 import 生产同源模块：零重启、零审计噪声，可反复跑。'],
    ],
    tags: ['MCP', '一人一 Key', 'AST 校验', '评测集'],
  },
  {
    index: '02',
    title: '对话式经营报告 Agent',
    kicker: 'ReAct-lite · 版本快照 · 确定性渲染',
    summary:
      '把一次性生成的报告系统重构成多轮对话改报告：每轮只做增量修改，工作态与版本快照分离，点保存才落版本。',
    metrics: [
      { value: '17', label: '真实业务会话' },
      { value: '274', label: '工具调用（195 次取数）' },
      { value: '99%', label: '取数成功率' },
      { value: '8 类', label: '图表类型' },
    ],
    notes: [
      ['格式', '会话里的输出格式是唯一权威；模型只产 Markdown，版式交给后端确定性渲染，风格不再漂移。'],
      ['收敛', '步数打满时禁止再调工具，强制收尾生成并显式标注缺口，不把半截 SQL 当结论。'],
      ['记忆', '长期记忆会反噬——注入前遮蔽数字与月份，禁止复用旧值，低相似度不注入。'],
    ],
    tags: ['工具编排', '版本回滚', '材料上传', '双取数通道'],
  },
  {
    index: '03',
    title: '绩效考核数字员工',
    kicker: '只读工具 · 口径同源 · 可迁移底座',
    summary:
      '反向解耦：业务系统只包一层只读工具，Agent 放在平台层。换业务域时只换取数层，Agent 与前端不动。',
    metrics: [
      { value: '3 个', label: '场景复用同一底座' },
      { value: '0 行', label: '新增员工所需开发' },
      { value: '1.05pt', label: '自算与看板的口径差' },
      { value: '5 min', label: '地址漂移自愈周期' },
    ],
    notes: [
      ['口径', '模型自算与看板差 1.05 个百分点（分母范围不同）。口径做成工具，与看板同源，并禁止模型自算。'],
      ['托管', '工具客户端由平台 driver 体系托管，改配置文件无效——只能在注册表里声明，并逐项放行。'],
      ['稳定性', '容器重启后地址漂移会表现为「连不上数字员工」，加一个五分钟自愈脚本兜住。'],
    ],
    tags: ['MCP', '权限注册表', '口径治理', '可复用架构'],
  },
  {
    index: '04',
    title: '会话存档与分类',
    kicker: '增量拉取 · 媒体识别 · 只读问数',
    summary:
      '会话内容的增量拉取、解密落库与媒体识别，再把数据以只读工具暴露给数字员工，前端直接用自然语言问数。',
    metrics: [
      { value: '近两万', label: '已归档会话条数' },
      { value: '3 类', label: '语音 / 图片 / 文件识别' },
      { value: '1 套', label: '对外只读工具' },
      { value: '0', label: '对外暴露的原始对话' },
    ],
    notes: [
      ['管道', '拉取与解密分离、游标续传，失败可重跑且不重复落库；媒体识别搬成常驻作业，不阻塞请求期。'],
      ['边界', '只读工具 + 分类字段对外，问数拿到的是统计与摘要，不是原始聊天记录。'],
      ['分类', '会话按业务意图分类后，问数才有可用的维度；分类结果回写而非覆盖原始数据。'],
    ],
    tags: ['数据管道', 'RSA 解密', '多模态', '只读 MCP'],
  },
];

export const briefCases: BriefCase[] = [
  { title: '数字员工管理平台', note: '多租户注册即入册，新增员工不改代码', tag: '平台' },
  { title: '区域运营大屏', note: '16:9 无人值守轮播，先核查数据可获取性再设计', tag: '大屏' },
  { title: '每日资讯大屏', note: '抓取、去重、摘要、发布，每天定时无人干预', tag: '自动化' },
  { title: '公文纪要自动化', note: '格式对齐到 XML 级：字号、行距、表格字体逐项固定', tag: '文档' },
  { title: '一线装维助手', note: '知识库问答 + 业务查询，面向一线人员的演示版', tag: 'RAG' },
  { title: '营销材料自动化', note: '一套取数口径产出多个版本文档，不手改数字', tag: '文档' },
  { title: '经营督导取数', note: '日报与月度经营表的口径固化成脚本', tag: '数据' },
  { title: '权限与越权验证', note: 'Key 签发迁移、审计导出、攻击向量回归', tag: '安全' },
  { title: 'Agent 接入 IDE', note: '协议接入排障，定位首次工具调用卡死的根因', tag: '协议' },
  { title: '双 Agent 跨机协作', note: '本地模型与远程 Agent 按协议交接任务', tag: '协议' },
  { title: '语音识别批量压测', note: '长音频分片，测长度曲线、准确率与显存占用', tag: '多模态' },
  { title: '主动巡检 Agent', note: '阈值命中才唤起归因，不命中就不花模型成本', tag: '编排' },
];

export const repos: Repo[] = [
  {
    name: 'hermes-remote-kit',
    url: 'https://github.com/zyxyzhr/hermes-remote-kit',
    desc: '把 Agent 装在口袋里：手机经组网直连家里的机器，不开公网端口、不走第三方中继。含 Android 客户端与自助打包。',
    stack: 'Android / Node / Tailscale',
    license: 'MIT',
  },
  {
    name: 'my-agent',
    url: 'https://github.com/zyxyzhr/my-agent',
    desc: '六讲、纯标准库、零依赖、约 500 行：从裸 HTTP 手写一个 Agent 骨架，而不是 import 一个框架。',
    stack: 'Python / stdlib',
    license: 'MIT',
    mirror: { label: 'Gitee 镜像', url: 'https://gitee.com/xyzyzhr/MyAgent' },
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
  /** 落地场景总数，由数据推导，不手写 */
  get sceneCount(): number {
    return deepCases.length + briefCases.length;
  },
};
