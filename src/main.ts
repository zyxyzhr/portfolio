// 自托管可变字体：中文用 Noto Sans SC，数字与拉丁用 Space Grotesk（按 unicode-range 分片，浏览器按需取）
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/noto-sans-sc';
import './style.css';

import {
  canLiveReload,
  fetchContent,
  findDetail,
  flatOrder,
  pollContent,
  type Loaded,
} from './data/content';
import type { DeepCase, Repo, SiteContent } from './data/types';

/* ---------- 状态 ---------- */

let site: SiteContent;
let rawContent = '';

/* ---------- 小工具 ---------- */

const esc = (value: string): string =>
  value.replace(/[&<>"']/g, (ch) => {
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

/** 两位数序号：01 / 02 … */
const pad = (n: number): string => String(n).padStart(2, '0');

const must = <T extends Element>(node: T | null): T => {
  if (!node) throw new Error('缺少挂载节点');
  return node;
};

const block = (title: string, inner: string): string =>
  `<section class="detail-block"><h2 class="block-title">${title}</h2>${inner}</section>`;

const prose = (paragraphs: string[]): string =>
  `<div class="prose">${(paragraphs ?? []).map((p) => `<p>${esc(p)}</p>`).join('')}</div>`;

const chips = (items: string[]): string =>
  `<div class="tags">${(items ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`;

const rows = (items: Array<{ k: string; v: string }>, variant = ''): string =>
  `<ul class="row-list${variant}">${items
    .map((item) => `<li><span class="k">${esc(item.k)}</span><span class="v">${esc(item.v)}</span></li>`)
    .join('')}</ul>`;

const pathList = (steps: Array<{ title: string; detail: string }>): string =>
  `<ol class="path-list">${(steps ?? [])
    .map(
      (step, i) =>
        `<li class="path-step"><span class="path-num">${pad(i + 1)}</span><div class="path-body"><h4>${esc(
          step.title,
        )}</h4><p>${esc(step.detail)}</p></div></li>`,
    )
    .join('')}</ol>`;

const shotsBlock = (
  shots: Array<{ src: string; alt: string; caption: string }>,
  note?: string,
): string => {
  if (!shots || !shots.length) {
    return note ? `<p class="shots-note">${esc(note)}</p>` : '';
  }

  const figures = shots
    .map(
      (shot) =>
        `<figure class="shot"><img src="${esc(shot.src)}" alt="${esc(shot.alt)}" loading="lazy" decoding="async" /><figcaption>${esc(
          shot.caption,
        )}</figcaption></figure>`,
    )
    .join('');

  return `<div class="shots">${figures}</div>`;
};

/* ---------- 身份段：首屏静态文本与 content.json 对齐 ---------- */

const setText = (selector: string, value: string): void => {
  document.querySelectorAll<HTMLElement>(selector).forEach((node) => {
    node.textContent = value;
  });
};

const homeTitle = (): string =>
  `${site.profile.name} · ${site.profile.role.split(' · ').pop() ?? site.profile.role}`;

const syncProfile = (): void => {
  const { profile } = site;

  setText('[data-profile="name"]', profile.name);
  setText('[data-profile="role"]', profile.role);
  setText('[data-profile="statement"]', profile.statement);
  setText('[data-profile="intro"]', profile.intro);

  document.querySelectorAll<HTMLImageElement>('[data-profile="avatar"]').forEach((img) => {
    img.src = profile.avatar;
  });

  document.querySelectorAll<HTMLAnchorElement>('[data-mailto]').forEach((link) => {
    link.href = `mailto:${profile.email}`;
    if (link.dataset.mailto === 'text') link.textContent = profile.email;
  });

  document.title = homeTitle();
};

/* ---------- 首屏「现状」面板 ---------- */

const renderPlate = (): void => {
  const mount = must(document.querySelector('#spec-plate'));
  const items: Array<[string, string, string]> = [
    ['落地场景', String(site.deepCases.length + site.briefCases.length), '个'],
    ['深度案例', String(site.deepCases.length), '篇'],
    ['开源仓库', String(site.repos.length), '个'],
    ['评测金标', String(site.meta.goldLabelCount), '条'],
  ];

  mount.innerHTML = items
    .map(([label, value, unit]) => `<div><dt>${label}</dt><dd>${value}<small>${unit}</small></dd></div>`)
    .join('');
};

/* ---------- 首页卡片 ---------- */

const renderCases = (): void => {
  const mount = must(document.querySelector('#case-grid'));

  mount.innerHTML = site.deepCases
    .map(
      (item: DeepCase) => `
      <a class="case" href="#/p/${item.slug}" data-reveal>
        <div class="case-head">
          <span class="case-index">${esc(item.index)}</span>
          <div>
            <h3>${esc(item.title)}</h3>
            <p class="case-kicker">${esc(item.kicker)}</p>
          </div>
        </div>
        <p class="case-summary">${esc(item.summary)}</p>
        <div class="metrics">${(item.metrics ?? [])
          .map(
            (metric) =>
              `<div><span class="metric-value">${esc(metric.value)}</span><span class="metric-label">${esc(
                metric.label,
              )}</span></div>`,
          )
          .join('')}</div>
        <ul class="notes">${(item.notes ?? [])
          .map(([k, v]) => `<li><span class="k">${esc(k)}</span><span>${esc(v)}</span></li>`)
          .join('')}</ul>
        <div class="case-foot">
          ${chips(item.tags)}
          <span class="case-more">技术栈与实现路径 <span class="arrow" aria-hidden="true">→</span></span>
        </div>
      </a>`,
    )
    .join('');
};

const renderBriefs = (): void => {
  const mount = must(document.querySelector('#brief-list'));

  mount.innerHTML = site.briefCases
    .map(
      (item) => `
      <li>
        <a class="brief-link" href="#/p/${item.slug}">
          <h3>${esc(item.title)}</h3>
          <span class="tag">${esc(item.tag)}</span>
          <p>${esc(item.note)}</p>
        </a>
      </li>`,
    )
    .join('');
};

const renderRepos = (): void => {
  const mount = must(document.querySelector('#repo-grid'));

  mount.innerHTML = site.repos
    .map(
      (repo: Repo) => `
      <article class="repo" data-reveal>
        <h3 class="repo-name">${esc(repo.name)}</h3>
        <p class="repo-desc">${esc(repo.desc)}</p>
        <div class="repo-meta">
          <span>${esc(repo.stack)}</span>
          <span class="dot" aria-hidden="true"></span>
          <span>${esc(repo.license)}</span>
        </div>
        <div class="repo-foot">
          <a class="repo-cta" href="#/p/${repo.slug}">详情与运行截图 <span class="arrow" aria-hidden="true">→</span></a>
          <a class="repo-cta" href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer"
            >GitHub <span class="arrow" aria-hidden="true">↗</span></a
          >
        </div>
      </article>`,
    )
    .join('');
};

const renderPrinciples = (): void => {
  const mount = must(document.querySelector('#principles'));

  mount.innerHTML = site.principles
    .map((item) => `<div><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p></div>`)
    .join('');
};

const renderFooter = (): void => {
  const updated = must(document.querySelector('#footer-updated'));
  updated.textContent = `更新于 ${site.profile.updated}`;
};

/* ---------- 详情页 ---------- */

const backTarget: Record<string, { href: string; label: string }> = {
  deep: { href: '#cases', label: '返回案例' },
  brief: { href: '#more', label: '返回更多落地' },
  repo: { href: '#code', label: '返回开源' },
};

const detailNav = (slug: string): string => {
  const order = flatOrder(site);
  const index = order.findIndex((item) => item.slug === slug);
  if (index < 0) return '';

  const prev = index > 0 ? order[index - 1] : undefined;
  const next = index < order.length - 1 ? order[index + 1] : undefined;

  const link = (item: typeof prev, dir: string, cls: string) =>
    item
      ? `<a class="${cls}" href="#/p/${item.slug}"><span class="dir">${dir}</span><span class="to">${esc(
          item.title,
        )}</span></a>`
      : '';

  return `<nav class="detail-nav" aria-label="相邻条目">${link(prev, '上一项', 'prev')}${link(
    next,
    '下一项',
    'next',
  )}</nav>`;
};

const renderDetail = (route: ReturnType<typeof findDetail>): void => {
  if (!route) return;

  const mount = must(document.querySelector('#detail'));
  const back = backTarget[route.kind];

  const shell = (inner: string): string => `
    <a class="detail-back" href="${back.href}"><span aria-hidden="true">←</span>${back.label}</a>
    ${inner}`;

  if (route.kind === 'deep') {
    const item = route.item;
    const head = `
      <header class="detail-head">
        <p class="eyebrow">企业级落地案例 · ${esc(item.index)}</p>
        <h1>${esc(item.title)}</h1>
        <p class="detail-kicker">${esc(item.kicker)}</p>
        <p class="detail-summary">${esc(item.summary)}</p>
        <div class="tags">${(item.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
      </header>`;

    const metrics = `<div class="detail-metrics">${(item.metrics ?? [])
      .map(
        (metric) =>
          `<div class="detail-metric"><span class="v">${esc(metric.value)}</span><span class="l">${esc(
            metric.label,
          )}</span></div>`,
      )
      .join('')}</div>`;

    mount.innerHTML = shell(`
      ${head}
      ${block('关键指标', metrics)}
      ${block('问题与做法', prose(item.overview))}
      ${block('技术栈', rows((item.stack ?? []).map((s) => ({ k: s.name, v: s.role }))))}
      ${block('实现路径', pathList(item.path))}
      ${item.evidence?.length ? block('数字怎么来的', rows(item.evidence.map((e) => ({ k: e.metric, v: e.method })), ' is-evidence')) : ''}
      ${block('取舍与踩坑', `<ul class="notes">${(item.notes ?? [])
        .map(([k, v]) => `<li><span class="k">${esc(k)}</span><span>${esc(v)}</span></li>`)
        .join('')}</ul>`)}
      ${block('运行截图', shotsBlock(item.shots, item.shotsNote))}
      ${detailNav(item.slug)}
    `);
    document.title = `${item.title} · ${site.profile.name}`;
    return;
  }

  if (route.kind === 'brief') {
    const item = route.item;
    mount.innerHTML = shell(`
      <header class="detail-head">
        <p class="eyebrow">落地场景 · ${esc(item.tag)}</p>
        <h1>${esc(item.title)}</h1>
        <p class="detail-summary">${esc(item.note)}</p>
      </header>
      ${block('这个场景要解决什么', prose(item.overview))}
      ${block('技术栈', chips(item.stack))}
      ${block('实现路径', pathList(item.path))}
      ${block('运行截图', shotsBlock(item.shots ?? [], item.shotsNote))}
      ${detailNav(item.slug)}
    `);
    document.title = `${item.title} · ${site.profile.name}`;
    return;
  }

  const item = route.item;
  const actions = `
    <div class="detail-actions">
      <a class="btn btn-primary" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"
        >在 GitHub 打开</a
      >
      ${
        item.mirror
          ? `<a class="btn" href="${esc(item.mirror.url)}" target="_blank" rel="noopener noreferrer">${esc(
              item.mirror.label,
            )}</a>`
          : ''
      }
    </div>`;

  mount.innerHTML = shell(`
    <header class="detail-head">
      <p class="eyebrow">开源 · ${esc(item.license)}</p>
      <h1>${esc(item.name)}</h1>
      <p class="detail-kicker">${esc(item.stack)}</p>
      <p class="detail-summary">${esc(item.desc)}</p>
      ${actions}
    </header>
    ${block('为什么写它', prose(item.overview))}
    ${block('技术栈', rows((item.stackDetail ?? []).map((s) => ({ k: s.name, v: s.role }))))}
    ${block('实现路径', pathList(item.path))}
    ${block('运行截图', shotsBlock(item.shots))}
    ${detailNav(item.slug)}
  `);
  document.title = `${item.name} · ${site.profile.name}`;
};

/* ---------- 路由：首页 ↔ 详情 ---------- */

const home = must(document.querySelector<HTMLElement>('#home'));
const detail = must(document.querySelector<HTMLElement>('#detail'));

/**
 * 首页锚点定位。
 * 不用 scrollIntoView：全局开了 scroll-behavior: smooth，从详情页返回时段落刚从
 * display:none 恢复，浏览器的原生锚点滚动会落空，这里直接算绝对位置、instant 跳。
 */
const scrollToSection = (hash: string): void => {
  if (!hash || hash === '#' || hash === '#top') {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    return;
  }

  const target = document.querySelector(hash);
  if (!target) return;

  const style = getComputedStyle(document.documentElement);
  const pad = Number.parseFloat(style.scrollPaddingTop) || 0;
  const top = target.getBoundingClientRect().top + window.scrollY - pad;
  window.scrollTo({ top: Math.max(top, 0), behavior: 'instant' as ScrollBehavior });
};

const syncNav = (hash: string): void => {
  document.querySelectorAll<HTMLAnchorElement>('.nav a').forEach((link) => {
    const href = link.getAttribute('href') ?? '';
    link.classList.toggle('is-active', href === hash);
  });
};

const showHome = (hash: string): void => {
  detail.hidden = true;
  home.hidden = false;
  document.title = homeTitle();
  syncNav(hash);
  // 从详情页回来时段落刚从 hidden 恢复，浏览器原生锚点滚动落在旧几何上（直接停在 0）：
  // 先同步算一次（getBoundingClientRect 会强制布局），再用定时器补一次。
  // 不用 rAF——后台标签页里 rAF 会被挂起，补位永远不执行。
  scrollToSection(hash);
  window.setTimeout(() => {
    if (location.hash === hash) scrollToSection(hash);
  }, 60);
};

const route = (): void => {
  const hash = location.hash;
  const match = /^#\/p\/([a-z0-9-]+)$/i.exec(hash);

  if (match) {
    const found = findDetail(site, match[1]);
    if (!found) {
      history.replaceState(null, '', '#cases');
      showHome('#cases');
      return;
    }

    renderDetail(found);
    home.hidden = true;
    detail.hidden = false;
    syncNav('');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    return;
  }

  showHome(hash);
};

/* ---------- 顶栏投影 + 区块高亮 ---------- */

const topbar = must(document.querySelector('.topbar'));

const onScroll = (): void => {
  topbar.classList.toggle('is-stuck', window.scrollY > 6);
};

let revealObserver: IntersectionObserver | undefined;

const observeReveals = (): void => {
  const revealables = document.querySelectorAll('[data-reveal]');

  if (!('IntersectionObserver' in window)) {
    revealables.forEach((el) => el.classList.add('is-in'));
    return;
  }

  revealObserver ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver?.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

  revealables.forEach((el) => revealObserver?.observe(el));
};

const setupSectionSpy = (): void => {
  if (!('IntersectionObserver' in window)) return;

  const spy = new IntersectionObserver(
    (entries) => {
      if (home.hasAttribute('hidden')) return;

      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const hash = `#${entry.target.id}`;
        if (hash === '#cases' || hash === '#more' || hash === '#code' || hash === '#how') {
          syncNav(hash);
        }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );

  document.querySelectorAll<HTMLElement>('#home section[id]').forEach((section) => spy.observe(section));
};

/* ---------- 整站重绘（内容变了就重画，保留滚动位置） ---------- */

const paint = (loaded: Loaded): void => {
  site = loaded.data;
  rawContent = loaded.raw;

  syncProfile();
  renderPlate();
  renderCases();
  renderBriefs();
  renderRepos();
  renderPrinciples();
  renderFooter();

  observeReveals();

  if (/^#\/p\//.test(location.hash)) route();
};

/* ---------- 启动 ---------- */

const boot = async (): Promise<void> => {
  try {
    paint(await fetchContent());
  } catch (error) {
    must(document.querySelector('#home')).innerHTML =
      `<p class="shots-note" style="margin-top:2rem">内容加载失败：${esc((error as Error).message)}<br />` +
      '确认 public/content.json 存在且是合法 JSON。</p>';
    console.error(error);
    return;
  }

  setupSectionSpy();
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', route);
  route();

  // 本地编辑器服务下：内容一改，另开的只读页自动跟上
  if (await canLiveReload()) {
    pollContent(rawContent, (next) => {
      const y = window.scrollY;
      paint(next);
      requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }));
    });
  }
};

void boot();
