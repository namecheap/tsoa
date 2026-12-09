// `changeset version` does not know lerna.json. Lerna still reads the version from it,
// so copy the version the three packages now share.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const lernaPath = path.join(root, 'lerna.json');
const lerna = JSON.parse(fs.readFileSync(lernaPath, 'utf8'));
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'packages/tsoa/package.json'), 'utf8'));

if (lerna.version !== version) {
  lerna.version = version;
  fs.writeFileSync(lernaPath, `${JSON.stringify(lerna, null, 2)}\n`);
  console.log(`lerna.json version set to ${version}`);
}
