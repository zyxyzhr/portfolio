import type { DetailRoute, SiteContent } from './types';

/**
 * 内容层：只负责把 public/content.json 读进来、校验、必要时轮询变更。
 *
 * 页面不 import 内容本身，因此改 JSON 后刷新即生效，不需要重新构建；
 * 在本地编辑器服务下运行时，还会每 1.5 秒比对一次，变了就原地重绘。
 */

export type Loaded = { data: SiteContent; raw: string };

const CONTENT_URL = new URL('content.json', document.baseURI).toString();

const missing = (value: unknown): boolean =>
  typeof value !== 'string' || value.trim().length === 0;

/** 结构校验：只报问题，不抛错——一条卡片写错不该让整站白屏 */
export const validate = (data: SiteContent): string[] => {
  const problems: string[] = [];

  if (!data || typeof data !== 'object') return ['内容不是对象'];

  if (missing(data.profile?.name)) problems.push('profile.name 缺失');
  if (missing(data.profile?.role)) problems.push('profile.role 缺失');
  if (!Array.isArray(data.profile?.links)) problems.push('profile.links 不是数组');
  if (!data.meta || typeof data.meta.goldLabelCount !== 'number') {
    problems.push('meta.goldLabelCount 缺失或不是数字');
  }

  (data.deepCases ?? []).forEach((item, i) => {
    if (missing(item.slug)) problems.push(`deepCases[${i}].slug 缺失`);
    if (missing(item.title)) problems.push(`deepCases[${i}].title 缺失`);
    if (!Array.isArray(item.metrics)) problems.push(`deepCases[${i}].metrics 不是数组`);
    if (!Array.isArray(item.path)) problems.push(`deepCases[${i}].path 不是数组`);
    if (!Array.isArray(item.shots)) problems.push(`deepCases[${i}].shots 不是数组`);
  });

  (data.briefCases ?? []).forEach((item, i) => {
    if (missing(item.slug)) problems.push(`briefCases[${i}].slug 缺失`);
    if (missing(item.title)) problems.push(`briefCases[${i}].title 缺失`);
    if (!Array.isArray(item.path)) problems.push(`briefCases[${i}].path 不是数组`);
  });

  (data.repos ?? []).forEach((item, i) => {
    if (missing(item.slug)) problems.push(`repos[${i}].slug 缺失`);
    if (missing(item.name)) problems.push(`repos[${i}].name 缺失`);
    if (!Array.isArray(item.shots)) problems.push(`repos[${i}].shots 不是数组`);
  });

  const slugs = [
    ...(data.deepCases ?? []).map((x) => x.slug),
    ...(data.briefCases ?? []).map((x) => x.slug),
    ...(data.repos ?? []).map((x) => x.slug),
  ];
  const dup = slugs.filter((slug, i) => slugs.indexOf(slug) !== i);
  if (dup.length) problems.push(`slug 重复：${[...new Set(dup)].join('、')}`);

  return problems;
};

export const fetchContent = async (): Promise<Loaded> => {
  const res = await fetch(`${CONTENT_URL}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`内容加载失败：HTTP ${res.status}`);

  const raw = await res.text();
  let data: SiteContent;
  try {
    data = JSON.parse(raw) as SiteContent;
  } catch (error) {
    throw new Error(`content.json 不是合法 JSON：${(error as Error).message}`);
  }

  const problems = validate(data);
  if (problems.length) console.warn('[content] 结构问题：\n' + problems.join('\n'));

  return { data, raw };
};

/** 只在本地编辑器服务下为真：公网部署没有这个端点 */
export const canLiveReload = async (): Promise<boolean> => {
  try {
    const res = await fetch('/api/ping', { cache: 'no-store' });
    if (!res.ok) return false;

    // 静态托管普遍会把未知路径回落到 index.html（也是 200），所以必须验内容
    const payload = (await res.json()) as { ok?: boolean; editor?: boolean };
    return payload?.ok === true && payload?.editor === true;
  } catch {
    return false;
  }
};

/** 轮询比对原文，变了就回调；返回停止函数 */
export const pollContent = (
  initialRaw: string,
  onChange: (loaded: Loaded) => void,
  interval = 1500,
): (() => void) => {
  let lastRaw = initialRaw;
  let stopped = false;

  const tick = async () => {
    if (stopped) return;
    try {
      const res = await fetch(`${CONTENT_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const raw = await res.text();
        if (raw !== lastRaw) {
          lastRaw = raw;
          const data = JSON.parse(raw) as SiteContent;
          const problems = validate(data);
          if (problems.length) console.warn('[content] 结构问题：\n' + problems.join('\n'));
          onChange({ data, raw });
        }
      }
    } catch {
      /* 服务重启期间静默跳过 */
    }
    if (!stopped) window.setTimeout(tick, interval);
  };

  window.setTimeout(tick, interval);
  return () => {
    stopped = true;
  };
};

/* ---------- 派生：详情页路由用 ---------- */

export const findDetail = (site: SiteContent, slug: string): DetailRoute | undefined => {
  const deep = site.deepCases.find((item) => item.slug === slug);
  if (deep) return { kind: 'deep', item: deep };

  const brief = site.briefCases.find((item) => item.slug === slug);
  if (brief) return { kind: 'brief', item: brief };

  const repo = site.repos.find((item) => item.slug === slug);
  if (repo) return { kind: 'repo', item: repo };

  return undefined;
};

/** 详情页「上一项 / 下一项」的顺序：深卡 → 速卡 → 仓库 */
export const flatOrder = (site: SiteContent): Array<{ slug: string; title: string }> => [
  ...site.deepCases.map((item) => ({ slug: item.slug, title: item.title })),
  ...site.briefCases.map((item) => ({ slug: item.slug, title: item.title })),
  ...site.repos.map((item) => ({ slug: item.slug, title: item.name })),
];
