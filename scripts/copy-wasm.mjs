import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public', 'wasm');

const copies = [
  {
    src: join(root, 'node_modules/canvaskit-wasm/bin/canvaskit.wasm'),
    dest: join(publicDir, 'canvaskit.wasm'),
  },
  {
    src: join(
      root,
      'node_modules/@rollerbird/canvaskit-wasm-pdf/bin/canvaskit-pdf.wasm',
    ),
    dest: join(publicDir, 'canvaskit-pdf.wasm'),
  },
];

mkdirSync(publicDir, { recursive: true });

for (const { src, dest } of copies) {
  if (!existsSync(src)) {
    console.error(`Missing WASM: ${src}\nRun: npm install`);
    process.exit(1);
  }
  copyFileSync(src, dest);
  console.log(`Copied ${dest}`);
}
