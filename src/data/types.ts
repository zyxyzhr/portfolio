/**
 * 站点内容的数据形状。
 *
 * 内容本身住在 public/content.json（运行时读取、可由本地编辑器写回），
 * 这里只留类型：编译期能挡住字段拼错，改 JSON 时不至于静默渲染成空白。
 */

export type Metric = { value: string; label: string };
export type StackItem = { name: string; role: string };
export type Step = { title: string; detail: string };
export type Evidence = { metric: string; method: string };
export type Shot = { src: string; alt: string; caption: string };

export type Profile = {
  name: string;
  role: string;
  email: string;
  avatar: string;
  statement: string;
  intro: string;
  links: Array<{ label: string; url: string }>;
  updated: string;
};

export type DeepCase = {
  slug: string;
  index: string;
  title: string;
  kicker: string;
  summary: string;
  overview: string[];
  metrics: Metric[];
  stack: StackItem[];
  path: Step[];
  evidence?: Evidence[];
  notes: Array<[string, string]>;
  tags: string[];
  shots: Shot[];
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
  shots: Shot[];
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

export type SiteContent = {
  version: number;
  updatedAt: string;
  profile: Profile;
  deepCases: DeepCase[];
  briefCases: BriefCase[];
  repos: Repo[];
  principles: Principle[];
  meta: { goldLabelCount: number };
};

export type DetailRoute =
  | { kind: 'deep'; item: DeepCase }
  | { kind: 'brief'; item: BriefCase }
  | { kind: 'repo'; item: Repo };
