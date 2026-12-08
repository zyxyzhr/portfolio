/**
 * 本地内容编辑器。
 *
 * 只有 npm run edit 起的那台本地服务会打开这个页面，公网部署里它是死页面
 * （没有 /api/content，保存会直接失败并红字提示）。
 *
 * 编辑的直接结果是一份 content.json：文本就地改写、数组可增删、截图可上传，
 * 每次改动 700ms 后自动 POST 回服务端写盘，另一处打开的只读页 1.5 秒内跟上。
 */

import './editor.css';
import { canLiveReload, fetchContent } from '../data/content';
import type { BriefCase, DeepCase, Principle, Repo, Shot, SiteContent } from '../data/types';

const root = document.querySelector<HTMLElement>('#ed-root');
const statusEl = document.querySelector<HTMLElement>('#ed-status');

if (!root || !statusEl) throw new Error('编辑器缺少挂载节点');

const status: HTMLElement = statusEl;
const mount: HTMLElement = root;

let content: SiteContent;
let saveTimer: number | undefined;
let retried = false;

/* ---------- 基础工具 ---------- */

const esc = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });

const pad = (n: number): string => String(n).padStart(2, '0');

const readPath = (path: string): unknown =>
  path.split('.').reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined) return undefined;
    return (acc as Record<string, unknown>)[key];
  }, content);

const writePath = (path: string, value: unknown): void => {
  const keys = path.split('.');
  const last = keys.pop();
  if (!last) return;

  let target: unknown = content;
  for (const key of keys) {
    if (target === null || target === undefined) return;
    target = (target as Record<string, unknown>)[key];
  }
  if (target === null || target === undefined) return;
  (target as Record<string, unknown>)[last] = value;
};

const setStatus = (text: string, state: 'idle' | 'busy' | 'ok' | 'error'): void => {
  status.textContent = text;
  status.dataset.state = state;
};

/* ---------- 保存 ---------- */

const saveNow = async (): Promise<void> => {
  window.clearTimeout(saveTimer);
  saveTimer = undefined;

  setStatus('正在保存…', 'busy');

  try {
    const res = await fetch('/api/content', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(content, null, 2),
    });

    const payload = (await res.json()) as { ok?: boolean; error?: string };

    if (!res.ok || !payload.ok) throw new Error(payload.error ?? `HTTP ${res.status}`);

    retried = false;
    setStatus(`已保存 ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`, 'ok');
  } catch (error) {
    setStatus(`保存失败：${(error as Error).message}`, 'error');

    // 只重试一次，避免服务没起来时无限打点
    if (!retried) {
      retried = true;
      window.setTimeout(() => void saveNow(), 3000);
    }
  }
};

const queueSave = (delay = 700): void => {
  window.clearTimeout(saveTimer);
  setStatus('未保存…', 'busy');
  saveTimer = window.setTimeout(() => void saveNow(), delay);
};

/* ---------- 字段拼装 ---------- */

type FieldOpts = { multiline?: boolean; mono?: boolean; placeholder?: string; type?: 'text' | 'number' };

const field = (label: string, path: string, opts: FieldOpts = {}): string => {
  const value = readPath(path);
  const kind = opts.type === 'number' ? ' data-type="number"' : '';

  return `<div class="ed-field">
    <span class="ed-label">${esc(label)}</span>
    <div class="ed-input${opts.multiline ? ' is-multi' : ''}${opts.mono ? ' is-mono' : ''}"${kind}
         contenteditable="plaintext-only" spellcheck="false"
         data-path="${esc(path)}" data-placeholder="${esc(opts.placeholder ?? '')}">${esc(value)}</div>
  </div>`;
};

const grid = (inner: string): string => `<div class="ed-grid">${inner}</div>`;

/** 字符串数组：标签、速卡的技术栈、overview 段落 */
const stringList = (label: string, coll: string, opts: { multiline?: boolean } = {}): string => {
  const items = (readPath(coll) as string[]) ?? [];

  return `<div class="ed-list">
    <div class="ed-list-head">
      <span class="ed-label">${esc(label)}（${items.length}）</span>
      <button class="ed-btn sm" type="button" data-action="push" data-coll="${esc(coll)}" data-kind="scalar">＋ 新增一条</button>
    </div>
    ${items
      .map(
        (text, i) => `<div class="ed-row">
          <div class="ed-input${opts.multiline ? ' is-multi' : ''}" contenteditable="plaintext-only" spellcheck="false" data-path="${esc(coll)}.${i}">${esc(text)}</div>
          <button class="ed-btn icon danger" type="button" data-action="remove" data-coll="${esc(coll)}" data-index="${i}" title="删除">✕</button>
        </div>`,
      )
      .join('')}
  </div>`;
};

const objectList = (label: string, coll: string, kind: string, row: (item: unknown, path: string) => string): string => {
  const items = (readPath(coll) as unknown[]) ?? [];

  return `<div class="ed-list">
    <div class="ed-list-head">
      <span class="ed-label">${esc(label)}（${items.length}）</span>
      <button class="ed-btn sm" type="button" data-action="push" data-coll="${esc(coll)}" data-kind="${kind}">＋ 新增</button>
    </div>
    ${items
      .map(
        (item, i) => `<div class="ed-row three">
          ${row(item, `${coll}.${i}`)}
          <button class="ed-btn icon danger" type="button" data-action="remove" data-coll="${esc(coll)}" data-index="${i}" title="删除">✕</button>
        </div>`,
      )
      .join('')}
  </div>`;
};

/* ---------- 小结构 ---------- */

const metricRow = (entry: unknown, path: string): string => {
  const item = entry as { value?: string; label?: string };
  return `<div class="ed-input is-mono" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.value">${esc(item?.value)}</div>
   <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.label">${esc(item?.label)}</div>`;
};

const stepRow = (entry: unknown, path: string): string => {
  const item = entry as { title?: string; detail?: string };
  return `<div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.title">${esc(item?.title)}</div>
   <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.detail">${esc(item?.detail)}</div>`;
};

const shotCard = (item: Shot, path: string, index: number, coll: string): string => `
  <div class="ed-shot">
    ${item?.src ? `<img src="${esc(item.src)}" alt="" />` : '<div class="ed-shot-img"></div>'}
    <div class="ed-fields">
      <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.caption" data-placeholder="图说">${esc(item?.caption)}</div>
      <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.alt" data-placeholder="alt 文本（读屏用）">${esc(item?.alt)}</div>
      <div class="ed-input is-mono" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.src" data-placeholder="./shots/xxx.png">${esc(item?.src)}</div>
    </div>
    <div class="ed-tools">
      <button class="ed-btn sm" type="button" data-action="upload" data-coll="${esc(coll)}" data-index="${index}">换图</button>
      <button class="ed-btn icon danger" type="button" data-action="remove" data-coll="${esc(coll)}" data-index="${index}" title="删除">✕</button>
    </div>
  </div>`;

const shotsBlock = (coll: string, label = '运行截图'): string => {
  const shots = (readPath(coll) as Shot[]) ?? [];

  return `<div class="ed-list">
    <div class="ed-list-head">
      <span class="ed-label">${esc(label)}（${shots.length}）</span>
      <button class="ed-btn sm" type="button" data-action="upload" data-coll="${esc(coll)}" data-index="-1">＋ 上传一张</button>
    </div>
    ${shots.map((shot, i) => shotCard(shot, `${coll}.${i}`, i, coll)).join('')}
  </div>`;
};

const notesBlock = (item: DeepCase, path: string): string => {
  const notes = item.notes ?? [];

  return `<div class="ed-list">
    <div class="ed-list-head">
      <span class="ed-label">取舍与踩坑（${notes.length}）</span>
      <button class="ed-btn sm" type="button" data-action="push" data-coll="${esc(path)}.notes" data-kind="note">＋ 新增</button>
    </div>
    ${notes
      .map(
        ([k, v], i) => `<div class="ed-row two">
          <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.notes.${i}.0">${esc(k)}</div>
          <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.notes.${i}.1">${esc(v)}</div>
          <button class="ed-btn icon danger" type="button" data-action="remove" data-coll="${path}.notes" data-index="${i}" title="删除">✕</button>
        </div>`,
      )
      .join('')}
  </div>`;
};

const evidenceBlock = (item: DeepCase, path: string): string => {
  const list = item.evidence ?? [];

  return `<div class="ed-list">
    <div class="ed-list-head">
      <span class="ed-label">数字怎么来的（${list.length}）</span>
      <button class="ed-btn sm" type="button" data-action="push" data-coll="${esc(path)}.evidence" data-kind="evidence">＋ 新增</button>
    </div>
    ${list
      .map(
        (row, i) => `<div class="ed-row">
          <div class="ed-input is-mono" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.evidence.${i}.metric">${esc(row.metric)}</div>
          <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${path}.evidence.${i}.method">${esc(row.method)}</div>
          <button class="ed-btn icon danger" type="button" data-action="remove" data-coll="${path}.evidence" data-index="${i}" title="删除">✕</button>
        </div>`,
      )
      .join('')}
  </div>`;
};

/* ---------- 卡片 ---------- */

const cardHead = (title: string, subtitle: string, coll: string, index: number, total: number): string => `
  <div class="ed-item-head">
    <span class="ed-item-title">${esc(title)}<em>${esc(subtitle)}</em></span>
    <div class="ed-tools">
      <button class="ed-btn sm" type="button" data-action="move" data-coll="${esc(coll)}" data-index="${index}" data-dir="-1" ${index === 0 ? 'disabled' : ''}>↑</button>
      <button class="ed-btn sm" type="button" data-action="move" data-coll="${esc(coll)}" data-index="${index}" data-dir="1" ${index === total - 1 ? 'disabled' : ''}>↓</button>
      <button class="ed-btn sm danger" type="button" data-action="remove" data-coll="${esc(coll)}" data-index="${index}">删除</button>
    </div>
  </div>`;

const deepCard = (item: DeepCase, index: number, total: number): string => {
  const path = `deepCases.${index}`;

  return `<article class="ed-item">
    ${cardHead(item.title || '未命名案例', `#${index + 1}`, 'deepCases', index, total)}
    ${grid(field('序号', `${path}.index`, { mono: true }) + field('slug（详情页地址）', `${path}.slug`, { mono: true }) + field('标题', `${path}.title`) + field('副标 kicker', `${path}.kicker`))}
    ${grid(field('一句话 summary', `${path}.summary`, { multiline: true }))}
    ${stringList('问题与做法（一段一个框）', `${path}.overview`, { multiline: true })}
    ${objectList('关键指标', `${path}.metrics`, 'metric', metricRow)}
    ${objectList('技术栈', `${path}.stack`, 'stackItem', (entry, p) => {
      const stack = entry as { name?: string; role?: string };
      return `<div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${p}.name">${esc(stack?.name)}</div>
        <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${p}.role">${esc(stack?.role)}</div>`;
    })}
    ${objectList('实现路径', `${path}.path`, 'step', stepRow)}
    ${evidenceBlock(item, path)}
    ${notesBlock(item, path)}
    ${stringList('标签', `${path}.tags`)}
    ${shotsBlock(`${path}.shots`)}
    ${grid(field('没有截图时的说明 shotsNote', `${path}.shotsNote`, { multiline: true }))}
  </article>`;
};

const briefCard = (item: BriefCase, index: number, total: number): string => {
  const path = `briefCases.${index}`;

  return `<article class="ed-item">
    ${cardHead(item.title || '未命名场景', `#${index + 1}`, 'briefCases', index, total)}
    ${grid(field('标题', `${path}.title`) + field('标签', `${path}.tag`) + field('slug', `${path}.slug`, { mono: true }))}
    ${grid(field('一句话说明', `${path}.note`, { multiline: true }))}
    ${stringList('背景与做法', `${path}.overview`, { multiline: true })}
    ${stringList('技术栈', `${path}.stack`)}
    ${objectList('实现路径', `${path}.path`, 'step', stepRow)}
    ${shotsBlock(`${path}.shots`)}
    ${grid(field('没有截图时的说明 shotsNote', `${path}.shotsNote`, { multiline: true }))}
  </article>`;
};

const repoCard = (item: Repo, index: number, total: number): string => {
  const path = `repos.${index}`;

  return `<article class="ed-item">
    ${cardHead(item.name || '未命名仓库', `#${index + 1}`, 'repos', index, total)}
    ${grid(field('仓库名', `${path}.name`) + field('slug', `${path}.slug`, { mono: true }) + field('地址', `${path}.url`, { mono: true }) + field('许可', `${path}.license`))}
    ${grid(field('技术栈（一行文字）', `${path}.stack`) + field('镜像 label（可空）', `${path}.mirror.label`) + field('镜像地址（可空）', `${path}.mirror.url`, { mono: true }))}
    ${grid(field('一句话简介', `${path}.desc`, { multiline: true }))}
    ${stringList('为什么写它', `${path}.overview`, { multiline: true })}
    ${objectList('技术栈明细', `${path}.stackDetail`, 'stackItem', (entry, p) => {
      const stack = entry as { name?: string; role?: string };
      return `<div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${p}.name">${esc(stack?.name)}</div>
        <div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${p}.role">${esc(stack?.role)}</div>`;
    })}
    ${objectList('实现路径', `${path}.path`, 'step', stepRow)}
    ${shotsBlock(`${path}.shots`)}
  </article>`;
};

/* ---------- 整页渲染 ---------- */

const render = (): void => {
  const { profile } = content;

  mount.innerHTML = `
    <nav class="ed-nav">
      <a href="#ed-profile">个人信息</a>
      <a href="#ed-deep">深度案例（${content.deepCases.length}）</a>
      <a href="#ed-brief">落地场景（${content.briefCases.length}）</a>
      <a href="#ed-repos">开源仓库（${content.repos.length}）</a>
      <a href="#ed-principles">做法（${content.principles.length}）</a>
    </nav>
    <div class="ed-main">
      <section class="ed-section" id="ed-profile">
        <div class="ed-section-head">
          <h2>个人信息</h2>
          <p>首屏、顶栏、页脚都读这里</p>
        </div>
        <div class="ed-avatar">
          <img src="${esc(profile.avatar)}" alt="头像预览" />
          <div>
            <button class="ed-btn" type="button" data-action="upload" data-kind="avatar">更换头像</button>
            <p class="ed-note">上传后自动裁成 520×520 的 webp，白底会融进页面底色。</p>
          </div>
        </div>
        ${grid(field('名字', 'profile.name') + field('角色', 'profile.role') + field('邮箱', 'profile.email', { mono: true }) + field('更新于（YYYY-MM）', 'profile.updated', { mono: true }))}
        ${grid(field('首屏那句话', 'profile.statement', { multiline: true }))}
        ${grid(field('自我介绍', 'profile.intro', { multiline: true }))}
        ${objectList('外链', 'profile.links', 'link', (entry, p) => {
          const link = entry as { label?: string; url?: string };
          return `<div class="ed-input" contenteditable="plaintext-only" spellcheck="false" data-path="${p}.label">${esc(link?.label)}</div>
            <div class="ed-input is-mono" contenteditable="plaintext-only" spellcheck="false" data-path="${p}.url">${esc(link?.url)}</div>`;
        })}
        <div class="ed-list">
          <div class="ed-list-head">
            <span class="ed-label">首屏「现状」面板的评测金标数</span>
          </div>
          ${field('评测金标（条）', 'meta.goldLabelCount', { mono: true, type: 'number' })}
        </div>
        <p class="ed-note">
          <b>口径提醒：</b>对外不写单位、行业、城市、内网地址与端口、客户与业务原值、生产表名、同事姓名；
          每个数字都要能指到一条可重跑的证据，凑不出来就改表述。
        </p>
      </section>

      <section class="ed-section" id="ed-deep">
        <div class="ed-section-head">
          <h2>深度案例</h2>
          <p>首页大卡 + 详情页；序号按顺序自动重排</p>
        </div>
        ${content.deepCases.map((item, i) => deepCard(item, i, content.deepCases.length)).join('')}
        <button class="ed-btn" type="button" data-action="push" data-coll="deepCases" data-kind="deepCase">＋ 新增一张深卡</button>
      </section>

      <section class="ed-section" id="ed-brief">
        <div class="ed-section-head">
          <h2>落地场景</h2>
          <p>首页「更多落地」列表 + 详情页</p>
        </div>
        ${content.briefCases.map((item, i) => briefCard(item, i, content.briefCases.length)).join('')}
        <button class="ed-btn" type="button" data-action="push" data-coll="briefCases" data-kind="brief">＋ 新增一个场景</button>
      </section>

      <section class="ed-section" id="ed-repos">
        <div class="ed-section-head">
          <h2>开源仓库</h2>
          <p>首页开源区 + 详情页（含 GitHub 外链）</p>
        </div>
        ${content.repos.map((item, i) => repoCard(item, i, content.repos.length)).join('')}
        <button class="ed-btn" type="button" data-action="push" data-coll="repos" data-kind="repo">＋ 新增一个仓库</button>
      </section>

      <section class="ed-section" id="ed-principles">
        <div class="ed-section-head">
          <h2>做法</h2>
          <p>首页底部三条原则（多于三条会挤，建议 ≤3）</p>
        </div>
        ${content.principles
          .map(
            (item: Principle, i) => `<article class="ed-item">
              ${cardHead(item.title || '未命名', `#${i + 1}`, 'principles', i, content.principles.length)}
              ${grid(field('标题', `principles.${i}.title`))}
              ${grid(field('说明', `principles.${i}.body`, { multiline: true }))}
            </article>`,
          )
          .join('')}
        <button class="ed-btn" type="button" data-action="push" data-coll="principles" data-kind="principle">＋ 新增一条</button>
      </section>
    </div>`;
};

/* ---------- 新条目模板 ---------- */

const key = (): string => Date.now().toString(36);

const templates: Record<string, () => unknown> = {
  deepCase: () => ({
    slug: `case-${key()}`,
    index: '00',
    title: '新案例',
    kicker: '关键技术',
    summary: '一句话说明这个案例解决了什么。',
    overview: ['背景：原来是怎么做的。', '做法：改了哪一层，为什么这么改。'],
    metrics: [{ value: '—', label: '指标名' }],
    stack: [{ name: '工具', role: '在这一层做什么' }],
    path: [{ title: '第一步', detail: '具体做法。' }],
    evidence: [],
    notes: [['取舍', '为什么选它、代价是什么。']],
    tags: ['标签'],
    shots: [],
    shotsNote: '',
  }),
  brief: () => ({
    slug: `scene-${key()}`,
    title: '新场景',
    note: '一句话说明。',
    tag: '数据',
    overview: ['背景与做法。'],
    stack: ['工具'],
    path: [{ title: '第一步', detail: '具体做法。' }],
    shots: [],
    shotsNote: '',
  }),
  repo: () => ({
    slug: `repo-${key()}`,
    name: 'new-repo',
    url: 'https://github.com/zyxyzhr/',
    desc: '一句话说明这个仓库做什么。',
    stack: '语言 / 运行时',
    license: 'MIT',
    overview: ['为什么写它。'],
    stackDetail: [{ name: '组件', role: '作用' }],
    path: [{ title: '第一步', detail: '具体做法。' }],
    shots: [],
  }),
  principle: () => ({ title: '新规矩', body: '说明。' }),
  metric: () => ({ value: '—', label: '指标名' }),
  step: () => ({ title: '新步骤', detail: '具体做法。' }),
  stackItem: () => ({ name: '新工具', role: '作用' }),
  evidence: () => ({ metric: '—', method: '这个数字怎么来的' }),
  note: () => ['标签', '说明'],
  link: () => ({ label: '链接', url: 'https://' }),
  scalar: () => '',
};

/* ---------- 结构变动后的收尾 ---------- */

const afterMutate = (): void => {
  // 深卡序号跟着顺序走，避免删掉中间一条后出现 01 03 04
  content.deepCases.forEach((item, i) => {
    item.index = pad(i + 1);
  });

  render();
  queueSave(200);
};

/* ---------- 图片上传 ---------- */

const pickFile = (): Promise<File | null> =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/gif';
    input.style.display = 'none';
    document.body.append(input);

    const done = (file: File | null): void => {
      input.remove();
      resolve(file);
    };

    input.addEventListener('change', () => done(input.files?.[0] ?? null), { once: true });
    input.addEventListener('cancel', () => done(null), { once: true });
    input.click();
  });

/** 头像统一裁成 520×520，居中取最大正方形 */
const cropAvatar = async (file: File): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = Math.round((bitmap.width - side) / 2);
  const sy = Math.round((bitmap.height - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 520;
  canvas.getContext('2d')?.drawImage(bitmap, sx, sy, side, side, 0, 0, 520, 520);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
  if (!blob) throw new Error('头像转码失败');
  return blob;
};

const upload = async (blob: Blob, filename: string, kind: 'avatar' | 'shot'): Promise<string> => {
  const res = await fetch(`/api/upload?kind=${kind}`, {
    method: 'POST',
    headers: {
      'content-type': blob.type || 'image/png',
      'x-filename': encodeURIComponent(filename),
    },
    body: blob,
  });

  const payload = (await res.json()) as { ok?: boolean; src?: string; error?: string };
  if (!res.ok || !payload.ok || !payload.src) throw new Error(payload.error ?? `HTTP ${res.status}`);
  return payload.src;
};

const handleUpload = async (action: HTMLElement): Promise<void> => {
  const kind = action.dataset.kind;
  const coll = action.dataset.coll;
  const index = Number(action.dataset.index ?? '-1');

  const file = await pickFile();
  if (!file) return;

  setStatus('上传中…', 'busy');

  try {
    if (kind === 'avatar') {
      const blob = await cropAvatar(file);
      content.profile.avatar = await upload(blob, 'avatar.webp', 'avatar');
    } else if (coll) {
      const src = await upload(file, file.name, 'shot');
      const shots = readPath(coll) as Shot[];

      if (index >= 0 && shots[index]) {
        shots[index].src = src;
        if (!shots[index].alt) shots[index].alt = shots[index].caption || '运行截图';
      } else {
        shots.push({ src, alt: file.name.replace(/\.[^.]+$/, ''), caption: '' });
      }
    }

    render();
    queueSave(200);
  } catch (error) {
    setStatus(`上传失败：${(error as Error).message}`, 'error');
  }
};

/* ---------- 交互 ---------- */

const normaliseSlug = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const duplicateSlug = (path: string, value: string): boolean => {
  const slugs = [
    ...content.deepCases.map((x) => x.slug),
    ...content.briefCases.map((x) => x.slug),
    ...content.repos.map((x) => x.slug),
  ];
  const self = readPath(path);
  return slugs.filter((slug) => slug === value).length > (self === value ? 1 : 0);
};

mount.addEventListener('input', (event) => {
  const el = (event.target as HTMLElement).closest<HTMLElement>('[data-path]');
  if (!el) return;

  const path = el.dataset.path;
  if (!path) return;

  let value: string | number = (el.innerText ?? '').replace(/\u00a0/g, ' ').replace(/\n+$/, '');

  if (el.dataset.type === 'number') {
    value = Number(String(value).replace(/[^\d.]/g, '')) || 0;
  } else if (!el.classList.contains('is-multi') && !path.endsWith('.overview.0')) {
    value = String(value).replace(/\n+/g, ' ');
  }

  writePath(path, value);
  queueSave();
});

mount.addEventListener('focusout', (event) => {
  const el = (event.target as HTMLElement).closest<HTMLElement>('[data-path]');
  if (!el) return;

  const path = el.dataset.path ?? '';

  // slug 只允许小写字母/数字/短横线，否则详情页路由匹配不到
  if (path.endsWith('.slug')) {
    const fixed = normaliseSlug(el.innerText ?? '');

    if (fixed !== el.innerText) {
      el.innerText = fixed;
      writePath(path, fixed);
    }

    const bad = !fixed || duplicateSlug(path, fixed);
    el.classList.toggle('ed-bad', bad);
    if (bad) {
      setStatus(fixed ? `slug 重复：${fixed}` : 'slug 不能为空', 'error');
      return;
    }
    queueSave(0);
    return;
  }

  void saveNow();
});

mount.addEventListener('click', (event) => {
  const action = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!action) return;

  const kind = action.dataset.action;
  const coll = action.dataset.coll;
  const index = Number(action.dataset.index ?? '-1');
  const collArr = coll ? (readPath(coll) as unknown[]) : undefined;

  if (kind === 'upload') {
    void handleUpload(action);
    return;
  }

  if (!coll || !collArr) return;

  if (kind === 'remove') {
    const item = collArr[index];
    const label =
      (item as { title?: string; name?: string })?.title ??
      (item as { name?: string })?.name ??
      String(item).slice(0, 20);

    if (!window.confirm(`删除「${label}」？删掉保存后不可从页面恢复，但 content.json 有备份。`)) return;

    collArr.splice(index, 1);
    afterMutate();
    return;
  }

  if (kind === 'move') {
    const dir = Number(action.dataset.dir ?? '0');
    const to = index + dir;
    if (to < 0 || to >= collArr.length) return;

    const [item] = collArr.splice(index, 1);
    collArr.splice(to, 0, item);
    afterMutate();
    return;
  }

  if (kind === 'push') {
    const template = templates[action.dataset.kind ?? ''];
    if (!template) return;

    collArr.push(template());
    afterMutate();
  }
});

/* ---------- 启动 ---------- */

const reload = async (): Promise<void> => {
  setStatus('加载中…', 'busy');

  // 公网部署也有这个页面，但没有 /api/content，只能看不能存 —— 直接说明白
  if (!(await canLiveReload())) {
    setStatus('未连接到本地服务', 'error');
    mount.classList.add('is-offline');
    mount.innerHTML = `<div class="ed-offline">
      <h2>这是本地编辑器</h2>
      <p>它要写你电脑上的 <code>content.json</code>，所以只在你自己机器上跑得起来。当前打开的是线上/静态版本，没有写入接口。</p>
      <p>要改内容：在项目目录执行 <code>npm run edit</code>，然后打开 <code>http://127.0.0.1:4180/edit.html</code>。</p>
      <p><a href="./">返回主页</a></p>
    </div>`;
    return;
  }

  try {
    const loaded = await fetchContent();
    content = loaded.data;
    render();
    setStatus('已就绪', 'ok');
  } catch (error) {
    setStatus(`加载失败：${(error as Error).message}`, 'error');
    mount.innerHTML = `<p class="ed-note">读不到 content.json。先确认 <b>npm run edit</b> 是在项目根目录起的服务。</p>`;
  }
};

document.querySelector('#ed-reload')?.addEventListener('click', () => void reload());

window.addEventListener('beforeunload', (event) => {
  if (saveTimer !== undefined) {
    event.preventDefault();
    event.returnValue = '';
  }
});

void reload();
