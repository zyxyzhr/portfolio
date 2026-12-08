/**
 * 一条命令发布：构建 → 提交 → 推送 → 等 Actions 部署。
 *
 * 用法：npm run publish
 * 只改内容（content.json）也可以直接跑这个，不用自己敲 git。
 */

import { execFileSync, execSync } from 'node:child_process';

const step = (text) => console.log(`\n[发布] ${text}`);
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });
const out = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();

step('构建（会先校验 content.json 与截图文件）');
execSync('npm run build', { stdio: 'inherit' });

step('检查改动');
run('git', ['add', '-A']);

const changed = out('git', ['diff', '--cached', '--name-only']);
if (!changed) {
  console.log('工作区没有改动，不需要发布。');
  process.exit(0);
}
console.log(changed);

const stamp = new Date().toLocaleString('zh-CN', { hour12: false });
run('git', ['commit', '-m', `content: 更新内容 ${stamp}`]);

step('推送到 GitHub');
const branch = out('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
run('git', ['push', 'origin', branch]);

const remote = out('git', ['remote', 'get-url', 'origin']);
const repo = /github\.com[:/](.+?)(?:\.git)?$/.exec(remote)?.[1];

step('已推送，GitHub Actions 正在构建部署（通常 40 秒左右）');
if (repo) {
  console.log(`  进度： https://github.com/${repo}/actions`);
  const [owner, name] = repo.split('/');
  console.log(`  站点： https://${owner}.github.io/${name}/`);
}
console.log('  部署完成后打开站点按 Ctrl+F5 强制刷新，避免看到旧缓存。');
