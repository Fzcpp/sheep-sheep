import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 只把浏览器需要的文件放进 site/，并用内容哈希做缓存失效。 */
const root = process.cwd();
const site = join(root, 'site');
const dist = join(root, 'dist');
const hash = (buffer) => createHash('sha256').update(buffer).digest('hex').slice(0, 10);

rmSync(site, { recursive: true, force: true });
mkdirSync(site, { recursive: true });

const styles = readFileSync(join(root, 'styles.css'));
const bundle = join(dist, 'game.js');
if (!existsSync(bundle)) throw new Error('dist/game.js missing; run npm run build first');
const gameJs = readFileSync(bundle);
copyFileSync(join(root, 'styles.css'), join(site, 'styles.css'));
copyFileSync(bundle, join(site, 'game.js'));

const models = join(root, 'assets', 'models', 'generated');
if (!existsSync(models)) throw new Error('assets/models/generated missing; run npm run models first');
const glbs = readdirSync(models).filter((file) => file.endsWith('.glb'));
if (!glbs.includes('sheep.glb')) throw new Error('sheep.glb missing');
const modelOut = join(site, 'assets', 'models', 'generated');
mkdirSync(modelOut, { recursive: true });
const manifest = {};
for (const file of glbs) {
  copyFileSync(join(models, file), join(modelOut, file));
  manifest[file] = hash(readFileSync(join(models, file)));
}
writeFileSync(join(modelOut, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

let html = readFileSync(join(root, 'game.html'), 'utf8');
html = html
  .replace(/styles\.css\?v=[^"']+/g, `styles.css?v=${hash(styles)}`)
  .replace(/game\.js\?v=[^"']+/g, `game.js?v=${hash(gameJs)}`);
writeFileSync(join(site, 'game.html'), html);
writeFileSync(join(site, '.nojekyll'), '');

const bytes = ['game.html', 'styles.css', 'game.js']
  .map((file) => statSync(join(site, file)).size)
  .reduce((sum, size) => sum + size, 0)
  + glbs.reduce((sum, file) => sum + statSync(join(modelOut, file)).size, 0);
console.log(`site staged: ${(bytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`cache keys: game.js=${hash(gameJs)} styles.css=${hash(styles)} models=${glbs.length}`);
