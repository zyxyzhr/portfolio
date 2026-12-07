/**
 * 渲染入口。
 *
 * 页面结构全部由 src/data/site.ts 推导：计数、序号、导航高亮、指标格子
 * 都不是手写在 HTML 里的常量，新增一条数据即自动出现在页面上。
 */
import '@fontsource-variable/noto-sans-sc';
import '@fontsource-variable/space-grotesk';
import './style.css';

import {
  briefCases,
  deepCases,
  meta,
  principles,
  profile,
  repos,
  type BriefCase,
  type DeepCase,
  type Repo,
} from './data/site.ts';

const esc = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => {
    switch (char) {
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

const el = <T extends Element>(selector: string): T => {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`缺少节点：${selector}`);
  return node;
};

/* ---------- 关键数据：全部由数据数组推导 ---------- */
const renderPlate = (): void => {
  const rows = [
    { label: '落地场景', value: String(meta.sceneCount), unit: '个' },
    { label: '深度案例', value: String(deepCases.length).padStart(2, '0'), unit: '篇' },
    { label: '取数金标', value: deepCases[0]?.metrics[0]?.value ?? '—', unit: '通过' },
    { label: '开源仓库', value: String(repos.length), unit: '个' },
  ];

  el<HTMLDListElement>('#spec-plate').innerHTML = rows
    .map(
      (row) => `
      <div>
        <dt>${esc(row.label)}</dt>
        <dd>${esc(row.value)}<small>${esc(row.unit)}</small></dd>
      </div>`,
    )
    .join('');
};

/* ---------- 深度案例 ---------- */
const renderCase = (item: DeepCase, i: number): string => `
  <article class="case" data-reveal style="--d:${i * 70}ms">
    <header class="case-head">
      <span class="case-index">${esc(item.index)}</span>
      <div>
        <h3>${esc(item.title)}</h3>
        <p class="case-kicker">${esc(item.kicker)}</p>
      </div>
    </header>
    <p class="case-summary">${esc(item.summary)}</p>
    <div class="metrics">
      ${item.metrics
        .map(
          (metric) => `
        <div>
          <span class="metric-value">${esc(metric.value)}</span>
          <span class="metric-label">${esc(metric.label)}</span>
        </div>`,
        )
        .join('')}
    </div>
    <ul class="notes">
      ${item.notes
        .map(
          ([key, text]) => `
        <li><span class="k">${esc(key)}</span><span>${esc(text)}</span></li>`,
        )
        .join('')}
    </ul>
    <ul class="tags">
      ${item.tags.map((tag) => `<li class="tag">${esc(tag)}</li>`).join('')}
    </ul>
  </article>`;

const renderCases = (): void => {
  el<HTMLDivElement>('#case-grid').innerHTML = deepCases.map(renderCase).join('');
};

/* ---------- 更多落地 ---------- */
const renderBrief = (): void => {
  const rows = briefCases.map(
    (item: BriefCase, i: number) => `
    <li data-reveal style="--d:${Math.min(i, 8) * 45}ms">
      <h3>${esc(item.title)}</h3>
      <span class="tag">${esc(item.tag)}</span>
      <p>${esc(item.note)}</p>
    </li>`,
  );

  el<HTMLUListElement>('#brief-list').innerHTML = rows.join('');
};

/* ---------- 开源仓库 ---------- */
const renderRepos = (): void => {
  const cards = repos.map(
    (repo: Repo, i: number) => `
    <article class="repo" data-reveal style="--d:${i * 90}ms">
      <h3 class="repo-name">${esc(repo.name)}</h3>
      <p class="repo-desc">${esc(repo.desc)}</p>
      <p class="repo-meta">
        <span>${esc(repo.stack)}</span>
        <span class="dot" aria-hidden="true"></span>
        <span>${esc(repo.license)}</span>
      </p>
      <div class="repo-foot">
        <a class="repo-cta" href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer">
          查看仓库<span class="arrow" aria-hidden="true">→</span>
        </a>
        ${
          repo.mirror
            ? `<a class="repo-mirror" href="${esc(repo.mirror.url)}" target="_blank" rel="noopener noreferrer">${esc(repo.mirror.label)}</a>`
            : ''
        }
      </div>
    </article>`,
  );

  el<HTMLDivElement>('#repo-grid').innerHTML = cards.join('');
};

/* ---------- 做法 ---------- */
const renderPrinciples = (): void => {
  el<HTMLDivElement>('#principles').innerHTML = principles
    .map(
      (item, i) => `
    <div data-reveal style="--d:${i * 90}ms">
      <p class="principle-num">${String(i + 1).padStart(2, '0')}</p>
      <h3>${esc(item.title)}</h3>
      <p>${esc(item.body)}</p>
    </div>`,
    )
    .join('');
};

/* ---------- 文案与页脚 ---------- */
const renderMeta = (): void => {
  const statement = document.querySelector('.statement');
  const intro = document.querySelector('.intro');
  if (statement) statement.textContent = profile.statement;
  if (intro) intro.textContent = profile.intro;

  const casesEyebrow = document.querySelector('#cases .eyebrow');
  if (casesEyebrow) {
    casesEyebrow.textContent = `企业级落地案例 · ${String(deepCases.length).padStart(2, '0')}`;
  }
  const moreEyebrow = document.querySelector('#more .eyebrow');
  if (moreEyebrow) moreEyebrow.textContent = `更多落地 · ${briefCases.length}`;

  const year = new Date().getFullYear();
  el<HTMLSpanElement>('#footer-year').textContent = `© ${year} ${profile.name}`;
  el<HTMLSpanElement>('#footer-updated').textContent = `更新于 ${profile.updated}`;
  document.title = `${profile.name} · ${profile.role}`;
};

/* ---------- 交互 ---------- */
const setupReveal = (): void => {
  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');

  if (!('IntersectionObserver' in window)) {
    targets.forEach((node) => node.classList.add('is-in'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

  targets.forEach((node) => observer.observe(node));
};

const setupNav = (): void => {
  const topbar = document.querySelector('.topbar');
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.nav a'));
  const sections = links
    .map((link) => document.querySelector<HTMLElement>(link.getAttribute('href') ?? ''))
    .filter((node): node is HTMLElement => Boolean(node));

  const onScroll = (): void => {
    topbar?.classList.toggle('is-stuck', window.scrollY > 12);
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if (!('IntersectionObserver' in window) || sections.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        links.forEach((link) => {
          const isActive = link.getAttribute('href') === id;
          link.classList.toggle('is-active', isActive);
          if (isActive) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      });
    },
    { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));
};

/* ---------- boot ---------- */
renderPlate();
renderCases();
renderBrief();
renderRepos();
renderPrinciples();
renderMeta();
setupReveal();
setupNav();
