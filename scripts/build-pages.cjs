const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const files = [
  'LICENSE',
  'index.html',
  'src/app.js',
  'src/reader-ui.js',
  'src/game-files.js',
  'src/import-campaigns.js',
  'src/mission-stages.js',
  'src/reading.js',
  'src/styles.css',
  'src/radar.svg',
  'src/theme.js',
];
const directories = new Set(['', 'src']);
const allowed = new Set([...files, '.nojekyll']);

function checkOutput(directory = '') {
  for (const item of fs.readdirSync(path.join(output, directory), { withFileTypes: true })) {
    const relative = directory ? directory + '/' + item.name : item.name;
    if (item.isDirectory() && directories.has(relative)) checkOutput(relative);
    else if (!item.isFile() || !allowed.has(relative)) {
      throw new Error('dist 中有不属于公开构建的文件或目录：' + relative);
    }
  }
}

fs.mkdirSync(output, { recursive: true });
if (!fs.lstatSync(output).isDirectory()) throw new Error('dist 必须是普通目录。');
checkOutput();
for (const file of files) {
  const target = path.join(output, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(root, file), target);
}
fs.writeFileSync(path.join(output, '.nojekyll'), '');
console.log('已构建 dist，可在本地预览。');
