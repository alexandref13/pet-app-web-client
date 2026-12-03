// Trava pós-build: dist/ é público, então não pode ter source map nem referência a um.
// Roda no fim de `yarn build`; com SENTRY_AUTH_TOKEN os mapas já foram enviados e apagados pelo plugin.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const SOURCE_MAP_COMMENT = 'sourceMappingURL=';

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

if (!existsSync(DIST)) {
  console.error(`assert-no-source-maps: pasta ${DIST}/ não encontrada (rode o build antes).`);
  process.exit(1);
}

const offenders = listFiles(DIST).filter(
  (file) =>
    file.endsWith('.map') ||
    (/\.(js|css)$/.test(file) && readFileSync(file, 'utf8').includes(SOURCE_MAP_COMMENT)),
);

if (offenders.length > 0) {
  console.error('assert-no-source-maps: source maps públicos em dist/:');
  offenders.forEach((file) => console.error(`  - ${file}`));
  process.exit(1);
}
console.log('assert-no-source-maps: ok (sem source maps em dist/).');
