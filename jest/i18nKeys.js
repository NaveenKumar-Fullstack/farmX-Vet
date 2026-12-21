// Lists every t('…') key used in the source, and the prefixes of computed ones.
const fs = require('fs');
const path = require('path');
const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
module.exports = root => {
  const keys = new Set();
  const prefixes = new Set();
  for (const f of walk(root)) {
    if (f.includes(`i18n${path.sep}strings`)) {
      continue;
    }
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/'([a-z][A-Za-z]*(?:\.[A-Za-z0-9_]+)+)'/g)) {
      keys.add(m[1]);
    }
    for (const m of s.matchAll(/[`]([a-z][A-Za-z]*\.(?:[A-Za-z0-9_]+\.)*[A-Za-z]*)\$\{/g)) {
      prefixes.add(m[1]);
    }
  }
  return {keys: [...keys].sort(), prefixes: [...prefixes].sort()};
};
