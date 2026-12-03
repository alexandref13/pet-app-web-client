// Copia as fontes Inter (latin + latin-ext, eixo wght) e a licença do pacote @fontsource-variable/inter
// para src/shared/theme/fonts/ (WEB-018). Os arquivos copiados ficam versionados: o build nunca lê o pacote nem a rede.
// Uso: yarn fonts:copy (depois de atualizar a versão do pacote; commitar o resultado)
// Não faz parte do build.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE_DIR = join(ROOT, 'node_modules', '@fontsource-variable', 'inter');
const OUTPUT_DIR = join(ROOT, 'src', 'shared', 'theme', 'fonts');

const COPIES = [
  ['files/inter-latin-wght-normal.woff2', 'inter-latin-wght-normal.woff2'],
  ['files/inter-latin-ext-wght-normal.woff2', 'inter-latin-ext-wght-normal.woff2'],
  ['LICENSE', 'OFL.txt'],
];

mkdirSync(OUTPUT_DIR, { recursive: true });
for (const [from, to] of COPIES) {
  const source = join(PACKAGE_DIR, from);
  if (!existsSync(source)) {
    console.error(`Arquivo não encontrado: ${source}. Rode yarn install antes.`);
    process.exit(1);
  }
  copyFileSync(source, join(OUTPUT_DIR, to));
  console.log(`copiado: ${to}`);
}
