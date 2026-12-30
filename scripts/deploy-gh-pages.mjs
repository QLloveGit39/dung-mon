/**
 * Đẩy nội dung dist/ lên nhánh gh-pages (dùng cho GitHub Pages).
 * Chạy: npm run deploy  (đã gồm npm run build)
 * Không cần cài thêm gói nào; dùng git và credential đang có trên máy.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('Không tìm thấy dist/index.html. Hãy chạy "npm run build" trước.');
  process.exit(1);
}

const git = (args, cwd) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

const remote = git(['remote', 'get-url', 'origin'], root);
const userName = (() => {
  try {
    return git(['config', 'user.name'], root) || 'dung-mon deploy';
  } catch {
    return 'dung-mon deploy';
  }
})();
const userEmail = (() => {
  try {
    return git(['config', 'user.email'], root) || 'dung-mon@users.noreply.github.com';
  } catch {
    return 'dung-mon@users.noreply.github.com';
  }
})();

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dung-mon-gh-pages-'));
try {
  fs.cpSync(dist, tmp, { recursive: true });
  fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
  const run = (args) => execFileSync('git', args, { cwd: tmp, stdio: 'inherit' });

  run(['init', '-b', 'gh-pages']);
  run(['config', 'user.name', userName]);
  run(['config', 'user.email', userEmail]);
  run(['add', '-A']);
  run(['commit', '-m', `deploy: build ${new Date().toISOString()}`]);
  run(['push', '--force', remote, 'gh-pages']);
  console.log(`\nĐã đẩy bản build lên nhánh gh-pages của ${remote}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
