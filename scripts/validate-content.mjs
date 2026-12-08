/**
 * 构建前置校验：public/content.json 结构 + 图片文件是否真的存在。
 * 它是内容搬到运行时读取之后唯一还留在构建里的类型兜底 —— JSON 骗不过这里。
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, 'public', 'content.json');
const PUBLIC = path.join(ROOT, 'public');

const errors = [];
const warnings = [];

if (!fs.existsSync(CONTENT)) {
  console.error('✗ 缺少 public/content.json');
  process.exit(1);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(CONTENT, 'utf8'));
} catch (error) {
  console.error(`✗ content.json 不是合法 JSON：${error.message}`);
  process.exit(1);
}

const needStr = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) errors.push(`${label} 必须是非空字符串`);
};

const needArr = (value, label) => {
  if (!Array.isArray(value)) errors.push(`${label} 必须是数组`);
};

const checkShots = (shots, label) => {
  if (!Array.isArray(shots)) {
    errors.push(`${label} 必须是数组`);
    return;
  }

  shots.forEach((shot, i) => {
    if (!shot?.src) {
      errors.push(`${label}[${i}].src 为空`);
      return;
    }
    const file = path.join(PUBLIC, shot.src.replace(/^\.\//, ''));
    if (!fs.existsSync(file)) warnings.push(`${label}[${i}] 引用的图片不存在：${shot.src}`);
  });
};

const checkPath = (steps, label) => {
  if (!Array.isArray(steps)) {
    errors.push(`${label} 必须是数组`);
    return;
  }
  steps.forEach((step, i) => {
    needStr(step?.title, `${label}[${i}].title`);
    needStr(step?.detail, `${label}[${i}].detail`);
  });
};

/* profile */
if (!data.profile) errors.push('缺少 profile');
else {
  ['name', 'role', 'email', 'avatar', 'statement', 'intro', 'updated'].forEach((key) =>
    needStr(data.profile[key], `profile.${key}`),
  );
  needArr(data.profile.links, 'profile.links');
  const avatar = path.join(PUBLIC, String(data.profile.avatar ?? '').replace(/^\.\//, ''));
  if (data.profile.avatar && !fs.existsSync(avatar)) warnings.push(`头像文件不存在：${data.profile.avatar}`);
}

/* meta */
if (typeof data.meta?.goldLabelCount !== 'number') errors.push('meta.goldLabelCount 必须是数字');

/* 三组卡片 */
const collections = [
  ['deepCases', ['index', 'title', 'kicker', 'summary']],
  ['briefCases', ['title', 'note', 'tag']],
  ['repos', ['name', 'url', 'desc', 'stack', 'license']],
  ['principles', ['title', 'body']],
];

for (const [key, fields] of collections) {
  const list = data[key];
  if (!Array.isArray(list)) {
    errors.push(`${key} 必须是数组`);
    continue;
  }

  list.forEach((item, i) => {
    if (!item) {
      errors.push(`${key}[${i}] 为空`);
      return;
    }
    if (key !== 'principles') needStr(item.slug, `${key}[${i}].slug`);
    fields.forEach((field) => needStr(item[field], `${key}[${i}].${field}`));
  });

  if (key === 'deepCases' || key === 'briefCases' || key === 'repos') {
    list.forEach((item, i) => {
      if (item.path) checkPath(item.path, `${key}[${i}].path`);
      else errors.push(`${key}[${i}].path 缺失`);
      checkShots(item.shots, `${key}[${i}].shots`);
    });
  }
}

/* slug 唯一 */
const slugs = ['deepCases', 'briefCases', 'repos']
  .flatMap((key) => (Array.isArray(data[key]) ? data[key].map((item) => item?.slug) : []))
  .filter(Boolean);

const duplicates = [...new Set(slugs.filter((slug, i) => slugs.indexOf(slug) !== i))];
if (duplicates.length) errors.push(`slug 重复：${duplicates.join('、')}`);

/* slug 形状：只用小写字母数字与短横线，否则详情页路由匹配不到 */
slugs.forEach((slug) => {
  if (!/^[a-z0-9-]+$/.test(slug)) errors.push(`slug 只能小写字母/数字/短横线：${slug}`);
});

warnings.forEach((w) => console.warn(`! ${w}`));

if (errors.length) {
  console.error('✗ content.json 校验未通过：');
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log(
  `✓ content.json 校验通过：${data.deepCases.length} 深卡 / ${data.briefCases.length} 速卡 / ${data.repos.length} 仓库 / ${data.principles.length} 条做法`,
);
