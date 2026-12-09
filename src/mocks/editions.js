const wiki = 'https://ru.wikisource.org/wiki/';
const titles = {
  b8: { language: 'Русский', label: 'Практикум', load: () => import('./editions/javascript.js') },
  b9: {
    language: 'English',
    label: 'Полный текст',
    url: 'https://standardebooks.org/ebooks/jane-austen/pride-and-prejudice',
    source: 'Standard Ebooks',
    load: () => import('./editions/austen.json', { with: { type: 'json' } }),
  },
  b19: {
    language: 'Русский · 1873',
    label: 'Полный текст',
    source: 'Викитека · перевод 1873 года',
    url: wiki + 'Вокруг_света_в_восемьдесят_дней_(Жюль_Верн;_1873)/ДО',
    load: () => import('./editions/verne.json', { with: { type: 'json' } }),
  },
  b20: {
    language: 'Русский',
    label: 'Полный текст',
    source: 'Викитека · текст Пушкина',
    url: wiki + 'Пиковая_дама_(Пушкин)',
    load: () => import('./editions/pushkin.json', { with: { type: 'json' } }),
  },
};
export function editionInfo(id) {
  const edition = titles[id];
  if (edition) return { format: 'full', label: edition.label, language: edition.language };
  return null;
}
export async function fullEdition(id) {
  const edition = titles[id];
  const module = await edition.load();
  const { pages, chapters } = module.default || module;
  return {
    kind: 'edition',
    ...editionInfo(id),
    pages,
    chapters: chapters || pages.map(([title], index) => ({ title, page: index + 1 })),
    sources: edition.url ? [{ label: edition.source, url: edition.url }] : [],
  };
}
