import { samplePdf } from '../mocks/sample.js';
import { samplePages } from '../mocks/sample-pages.js';
import { loadPdfDocument } from '../vendor/pdf-engine.js';
import { storage } from '../utils/helpers.js';
import { auth } from '../store/auth.js';

export function mountReader(root) {
  if (!root) return () => {};
  const url = root.dataset.pdf,
    guide = root.dataset.guide ? JSON.parse(root.dataset.guide) : null,
    demo = url === samplePdf;
  const paper = root.querySelector('.reader-paper'),
    viewport = root.querySelector('.reader-viewport'),
    status = root.querySelector('.reader-status');
  const count = root.querySelector('.reader-count'),
    input = root.querySelector('.reader-page-input'),
    zoomLabel = root.querySelector('.reader-zoom');
  const prev = root.querySelector('[data-reader="prev"]'),
    next = root.querySelector('[data-reader="next"]'),
    minus = root.querySelector('[data-reader="out"]'),
    plus = root.querySelector('[data-reader="in"]'),
    fit = root.querySelector('[data-reader="fit"]');
  const key = 'foliant-reading:' + auth.user?.id + ':' + root.dataset.book;
  let pdf = null,
    total = 0,
    page = 1,
    zoom = 100,
    disposed = false,
    revision = 0,
    task = null;
  const alive = () => !disposed && root.isConnected;
  function controls() {
    input.value = page;
    input.max = total || 1;
    input.disabled = !total;
    count.textContent = total ? `из ${total}` : '—';
    zoomLabel.textContent = zoom + '%';
    prev.disabled = !total || page <= 1;
    next.disabled = !total || page >= total;
    minus.disabled = !total || zoom <= 50;
    plus.disabled = !total || zoom >= 200;
    fit.disabled = !total;
  }
  function resize() {
    paper.style.width =
      Math.round((Math.min(760, Math.max(220, viewport.clientWidth - 32)) * zoom) / 100) + 'px';
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(viewport);
  resize();
  controls();
  async function draw() {
    if (!alive() || !total) return;
    const token = ++revision;
    task?.cancel();
    task = null;
    controls();
    resize();
    status.textContent = '';
    storage.setItem(key, String(page));
    if (guide) {
      const [heading, ...paragraphs] = guide.pages[page - 1];
      const article = document.createElement('article');
      article.className = 'reader-text';
      article.style.setProperty('--reading-zoom', String(zoom / 100));
      const meta = document.createElement('div');
      meta.className = 'reader-kicker';
      meta.textContent = guide.label + ' · ' + page + ' / ' + total;
      const title = document.createElement('h2');
      title.textContent = heading;
      article.append(meta, title);
      for (const text of paragraphs) {
        const p = document.createElement('p');
        p.textContent = text;
        article.append(p);
      }
      const foot = document.createElement('footer');
      foot.textContent = root.dataset.title + ' · Фолиант';
      article.append(foot);
      paper.replaceChildren(article);
      return;
    }
    if (demo) {
      const img = document.createElement('img');
      img.src = samplePages[page - 1];
      img.alt = `Образец PDF — страница ${page} из ${total}`;
      img.className = 'reader-image';
      paper.replaceChildren(img);
      return;
    }
    status.textContent = 'Загрузка страницы…';
    try {
      const p = await pdf.getPage(page);
      if (!alive() || token !== revision) return;
      const base = p.getViewport({ scale: 1 });
      const v = p.getViewport({
        scale: Math.max(
          1,
          Math.min(
            3,
            (parseFloat(paper.style.width) / base.width) * (window.devicePixelRatio || 1),
          ),
        ),
      });
      const c = document.createElement('canvas');
      c.width = Math.ceil(v.width);
      c.height = Math.ceil(v.height);
      c.className = 'reader-image';
      c.setAttribute('aria-label', `Страница ${page} из ${total}`);
      task = p.render({ canvasContext: c.getContext('2d'), viewport: v });
      await task.promise;
      if (!alive() || token !== revision) return;
      paper.replaceChildren(c);
      status.textContent = '';
    } catch {
      if (alive() && token === revision) {
        status.textContent =
          'Не удалось отобразить страницу. Попробуйте другую страницу или откройте PDF отдельно.';
      }
    }
  }
  function go(n) {
    if (!total) return;
    page = Math.max(1, Math.min(total, Math.round(Number(n) || 1)));
    viewport.scrollTop = 0;
    void draw();
  }
  function scale(n) {
    if (!total) return;
    zoom = Math.max(50, Math.min(200, n));
    controls();
    resize();
    if (!demo) void draw();
  }
  root.addEventListener('click', (e) => {
    switch (e.target.closest('[data-reader]')?.dataset.reader) {
      case 'prev':
        go(page - 1);
        break;
      case 'next':
        go(page + 1);
        break;
      case 'out':
        scale(zoom - 25);
        break;
      case 'in':
        scale(zoom + 25);
        break;
      case 'fit':
        scale(100);
        break;
    }
  });
  input.addEventListener('change', () => go(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      go(input.value);
    }
  });
  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      go(page + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  async function start() {
    try {
      if (guide) total = guide.pages.length;
      else if (demo) total = samplePages.length;
      else {
        pdf = await loadPdfDocument(url);
        if (!alive()) {
          void pdf.destroy();
          return;
        }
        total = pdf.numPages;
      }
      if (!alive()) return;
      page = Math.max(1, Math.min(total, Number(storage.getItem(key)) || 1));
      await draw();
    } catch {
      if (!alive()) return;
      status.textContent = 'Не удалось загрузить PDF. Проверьте файл или скачайте его.';
      paper.replaceChildren();
      controls();
    }
  }
  void start();
  return () => {
    disposed = true;
    revision++;
    observer?.disconnect();
    task?.cancel();
    if (pdf) void pdf.destroy();
  };
}
