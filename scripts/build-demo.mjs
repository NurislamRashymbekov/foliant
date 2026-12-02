import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const result = await build({
  configFile: false,
  define: {
    'import.meta.env.VITE_USE_MOCKS': '"true"',
    'import.meta.env.VITE_OFFLINE': '"true"',
  },
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: 'src/main.js', name: 'Foliant', formats: ['iife'] },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const { output } = Array.isArray(result) ? result[0] : result;
const script = output.find((item) => item.type === 'chunk').code;
const htmlSafeScript = script
  .replace(
    /[\u0000-\u0008\u000b\u000e-\u001f\u007f-\u009f]/g,
    (c) => '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0'),
  )
  .replace(/<\/script/gi, '<\\/script');
const css = await readFile('src/style.css', 'utf8');
const html = (await readFile('index.html', 'utf8'))
  .replace('<html lang="ru">', '<html lang="ru" data-demo="true">')
  .replace(/<link\b[^>]*href="\/src\/style\.css"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module" src="\/src\/main\.js"><\/script>/,
    () => '<script>' + htmlSafeScript + '</script>',
  );
await writeFile('demo.html', html);
