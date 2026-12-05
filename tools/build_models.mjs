import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

/** 从 forma 源文件重建已提交的 GLB；CI 只需 GLB，不依赖全局 forma。 */
const root = process.cwd();
const src = join(root, 'assets', 'models', 'src');
const out = join(root, 'assets', 'models', 'generated');
const forma = process.platform === 'win32' ? 'forma.cmd' : 'forma';
const models = [['sheep.forma', 'sheep.glb']];

mkdirSync(out, { recursive: true });
for (const [source, output] of models) {
  const file = join(src, source);
  if (!existsSync(file)) throw new Error(`missing forma source: ${source}`);
  console.log(`\n> ${source} -> ${output}`);
  const result = spawnSync(forma, ['eval', '--scene', '--strict', '--out', join(out, output), file], {
    stdio: 'inherit', cwd: root, shell: process.platform === 'win32',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`forma failed for ${source} (exit ${result.status})`);
}
console.log('\nmodel GLBs rebuilt');
