import { esc, safeUrl, date, money } from '../utils/helpers.js';
import { href } from '../routes/router.js';
export const link = (path, label, cls = '') =>
  `<a class="${cls}" href="${href(path)}" data-route="${path}">${label}</a>`;
// Original, locally rendered cover artwork. No external assets needed.
const motifs = [
  '<circle cx="60" cy="55" r="33"/><path d="M15 83Q60 19 105 83M25 92H95"/><path d="M60 7v17m-8-8h16"/>',
  '<circle cx="60" cy="60" r="10"/><circle cx="60" cy="60" r="24"/><circle cx="60" cy="60" r="40"/><path d="M60 5v110M5 60h110"/>',
  '<path d="M42 22L12 60l30 38M78 22l30 38-30 38M70 15L50 105"/>',
  '<path d="M10 78q25-13 50 0t50 0M10 90q25-13 50 0t50 0M30 65h60L60 98zM60 65V18L85 65M60 23L36 65"/>',
  '<ellipse cx="60" cy="60" rx="52" ry="20" transform="rotate(-35 60 60)"/><ellipse cx="60" cy="60" rx="52" ry="20" transform="rotate(35 60 60)"/><circle cx="60" cy="60" r="17"/>',
  '<path d="M60 105C11 70 10 31 35 24Q50 18 60 36Q70 18 85 24C110 31 109 70 60 105zM60 36v69"/>',
  '<path d="M5 100L40 36l20 28 17-43 38 79zM19 100h82M31 52l9 10 8-10M67 45l10 13 10-13"/>',
  '<rect x="18" y="18" width="84" height="84" rx="8"/><path d="M29 40h20M29 60h34M29 80h20M72 40l17 20-17 20"/>',
  '<path d="M60 7L105 60 60 113 15 60zM60 25L89 60 60 95 31 60z"/><circle cx="60" cy="60" r="12"/>',
  '<circle cx="85" cy="28" r="16"/><path d="M5 75q30-45 61-9t49-6M5 91q34-38 62-8t48 0M5 107q30-30 60-8t50 0"/>',
  '<path d="M60 10v100M14 60h92M27 27l66 66M93 27L27 93"/><circle cx="60" cy="60" r="37"/><circle cx="60" cy="60" r="13"/>',
  '<path d="M5 60Q60 4 115 60Q60 116 5 60z"/><circle cx="60" cy="60" r="21"/><circle cx="60" cy="60" r="7"/>',
  '<path d="M12 100L38 47l19 24 20-43 31 72zM45 100V84a15 15 0 0 1 30 0v16"/><circle cx="27" cy="25" r="10"/>',
  '<path d="M60 12a48 48 0 0 0 0 96zM60 12a48 48 0 0 1 0 96zM60 23v74M22 60h76"/>',
  '<circle cx="60" cy="60" r="27"/><ellipse cx="60" cy="60" rx="54" ry="15" transform="rotate(-24 60 60)"/><path d="M20 12v14m-7-7h14M99 85v18m-9-9h18"/>',
  '<path d="M20 100V25h80v75M33 100V38h54v62M46 100V52h28v48M12 100h96"/>',
  '<circle cx="60" cy="18" r="10"/><circle cx="27" cy="60" r="10"/><circle cx="93" cy="60" r="10"/><circle cx="60" cy="103" r="10"/><path d="M53 27L34 52M67 27l19 25M34 69l19 26M86 69L67 95M37 60h46"/>',
  '<path d="M15 34q24-9 45 12 21-21 45-12v55q-24-9-45 12-21-21-45-12zM60 46v55M25 48l22 7M73 55l22-7"/>',
  '<circle cx="60" cy="60" r="43"/><ellipse cx="60" cy="60" rx="20" ry="43"/><path d="M17 60h86M25 39h70M25 81h70M60 3v114"/>',
];
const artwork = import.meta.glob('../assets/b*.webp', { eager: true, import: 'default' });
export function cover(b) {
  const color = esc(b.color || 'forest');
  const uploaded = b.cover && safeUrl(b.cover);
  if (uploaded)
    return `<div class="book-cover ${color}"><img src="${uploaded}" alt="Обложка ${esc(b.title)}"></div>`;
  const photo = artwork['../assets/' + b.id + '.webp'];
  const index = Math.max(0, Number(String(b.id).replace(/^b/, '')) - 1) || 0;
  const illustration = photo
    ? `<img class="cover-photo" alt="" src="${photo}" loading="lazy">`
    : `<svg class="cover-art" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${motifs[index % motifs.length]}</svg>`;
  return `<div class="book-cover ${color} ${photo ? 'illustrated' : ''}" data-cover="${esc(b.id)}">
    <span class="cover-author">${esc(b.author)}</span>
    <span class="cover-title">${esc(b.title)}</span>
    ${illustration}
  </div>`;
}
export const empty = (message = 'По вашему запросу ничего не найдено') =>
  `<div class="empty"><span>◇</span><p>${esc(message)}</p></div>`;
export function bookCard(b, cats, complete = false) {
  const path = '/books/' + b.id;
  const format = b.reading
    ? [b.reading.label, b.reading.language].filter(Boolean).join(' · ')
    : cats.find((c) => c.id === b.categoryId)?.name;
  return `<article class="book-card">
    ${link(path, `<div class="cover-stage">${cover(b)}</div>`, complete ? 'cover-link shelf-book' : 'cover-link')}
    <div class="book-info">
      ${link(path, esc(b.title), 'book-title')}
      <p>${esc(b.author)}</p>
      <div class="card-bottom">
        <span class="format-tag">${esc(format || 'Книга')}</span>
        <span class="status ${b.available ? 'green' : 'red'}"><i></i>${b.available ? 'В наличии · ' + b.available : 'Нет в наличии'}</span>
      </div>
    </div>
  </article>`;
}
export const options = (items, selected = '', placeholder = 'Все категории') =>
  `<option value="">${esc(placeholder)}</option>` +
  items
    .map(
      (x) =>
        `<option value="${esc(x.id)}" ${String(x.id) === String(selected) ? 'selected' : ''}>${esc(x.name || x.title)}</option>`,
    )
    .join('');
export const status = (l) => {
  const m = {
    ACTIVE: ['green', 'В срок'],
    DUE_SOON: ['amber', 'Скоро возврат'],
    OVERDUE: ['red', 'Просрочено'],
    RETURNED: ['gray', 'Возвращена'],
  };
  const [color, label] = m[l.status] || ['gray', l.status];
  return `<span class="status ${color}"><i></i>${esc(label)}</span>`;
};
export const table = (headers, rows, msg) =>
  rows.length
    ? `<div class="table-scroll"><table><thead><tr>${headers.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : empty(msg);
export const loanTable = (
  loans,
  student = false,
  actions = false,
  emptyMessage = 'Пока нет выдач',
) =>
  table(
    [
      ...(student ? [] : ['Студент']),
      'Книга',
      'Выдана',
      'Возврат',
      'Статус',
      'Штраф',
      ...(actions ? ['Действия'] : []),
    ],
    loans.map((l) => [
      ...(student ? [] : [esc(l.studentName)]),
      `<strong>${esc(l.bookTitle)}</strong>`,
      date(l.issuedAt),
      date(l.returnedAt || l.dueAt),
      status(l),
      l.paid ? 'Оплачен' : money(l.fine),
      ...(actions
        ? [
            `<div class="actions">${l.status !== 'RETURNED' ? `<button class="btn small" data-action="return" data-id="${esc(l.id)}">Принять возврат</button>` : ''}${l.fine && !l.paid ? `<button class="btn outline small" data-action="pay" data-id="${esc(l.id)}">Штраф оплачен</button>` : ''}</div>`,
          ]
        : []),
    ]),
    emptyMessage,
  );
export const field = (label, name, attrs = '', value = '') =>
  `<label class="field">${label}<input name="${name}" ${attrs} value="${esc(value)}"><span class="error" data-error="${name}"></span></label>`;
export const heading = (tag, title, desc = '') =>
  `<div class="page-heading"><span class="eyebrow">${tag}</span><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div>`;
