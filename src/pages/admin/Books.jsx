import { useState, useMemo, useRef } from 'react';
import { library } from '../../api/library';
import { useMocks } from '../../api/client';
import { useSession } from '../../store/Session';
import { Catalog } from '../Catalog';
import { Modal, Confirm, Form, Field, Submit, fieldError } from '../../components/Forms';
import { Link, Table, Cover, Options } from '../../components/UI';
import { readFile } from '../../utils/helpers';
import { href } from '../../routes/router';
import { QRCode } from '../../vendor/qr';
function BookForm({ book = {}, categories, close, done }) {
  const edit = Boolean(book.id);
  async function save(data) {
    data.copies = Number(data.copies);
    if (data.cover.size && !/^image\/(png|jpeg|webp|gif)$/.test(data.cover.type))
      fieldError('cover', 'Выберите изображение PNG, JPEG, WebP или GIF');
    if (data.pdf.size && data.pdf.type !== 'application/pdf')
      fieldError('pdf', 'Выберите PDF-файл');
    for (const name of ['cover', 'pdf']) {
      if (!data[name].size) delete data[name];
      else if (useMocks) data[name] = await readFile(data[name]);
    }
    if (useMocks) await library.saveBook(book.id, data);
    else {
      const body = new FormData();
      Object.entries(data).forEach(([k, v]) => body.append(k, v));
      await library.saveBook(book.id, body);
    }
    done(edit ? 'Книга обновлена' : 'Книга успешно добавлена');
  }
  return (
    <Modal title={edit ? 'Редактировать книгу' : 'Новая книга'} onClose={close}>
      <Form id="book-form" onSave={save}>
        <Field name="title" label="Название" defaultValue={book.title} />
        <Field name="author" label="Автор" defaultValue={book.author} />
        <Field name="categoryId" label="Категория" as="select" defaultValue={book.categoryId}>
          <Options items={categories} placeholder="Выберите категорию" />
        </Field>
        <Field
          name="description"
          label="Описание"
          as="textarea"
          rows={3}
          defaultValue={book.description}
        />
        <Field
          name="copies"
          label="Количество копий"
          type="number"
          min={1}
          defaultValue={book.copies || 1}
        />
        <Field
          name="cover"
          label={'Обложка' + (edit ? ' (необязательно)' : '')}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          required={!edit}
        />
        <Field
          name="pdf"
          label={'PDF' + (edit ? ' (необязательно)' : '')}
          type="file"
          accept="application/pdf,.pdf"
          required={!edit}
        />
        <Submit>Сохранить книгу</Submit>
      </Form>
    </Modal>
  );
}
function codeImage(value) {
  const qr = new QRCode(-1, 1);
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  let path = '';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (qr.isDark(y, x)) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
  return { size: n + 8, path };
}
function BookCode({ book, close }) {
  const to = '/books/qr/' + encodeURIComponent(book.code);
  const url = new URL(href(to), location.href).href;
  const { size, path } = useMemo(() => codeImage(url), [url]);
  const image = useRef(null);
  function download() {
    const svg = new XMLSerializer().serializeToString(image.current);
    const blob = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = blob;
    link.download = book.code + '.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(blob), 1000);
  }
  return (
    <Modal title="QR-код книги" onClose={close}>
      <div className="qr-wrap">
        <svg
          ref={image}
          xmlns="http://www.w3.org/2000/svg"
          viewBox={'0 0 ' + size + ' ' + size}
          width="240"
          height="240"
          role="img"
          aria-label="QR-код книги"
          shapeRendering="crispEdges"
        >
          <rect width="100%" height="100%" fill="white" />
          <path d={path} fill="black" />
        </svg>
        <strong>{book.title}</strong>
        <small>{book.code}</small>
        <p className="muted">
          {location.protocol === 'file:'
            ? 'Локальный адрес. Для QR с телефона нужен опубликованный сайт.'
            : 'QR ведёт на публичную страницу книги.'}
        </p>
      </div>
      <div className="actions">
        <button className="btn primary" id="download-qr" onClick={download}>
          Скачать SVG
        </button>
        <button className="btn outline" id="print-qr" onClick={() => window.print()}>
          Печать
        </button>
        <Link className="btn outline" to={to}>
          Открыть страницу
        </Link>
      </div>
    </Modal>
  );
}
export function Books() {
  const [dialog, setDialog] = useState(null);
  const [version, update] = useState(0);
  const { toast } = useSession();
  const close = () => setDialog(null);
  const refresh = () => update((v) => v + 1);
  function done(message) {
    toast(message);
    close();
    refresh();
  }
  function rows(books, cats) {
    const columns = [
      [
        'Книга',
        (b) => (
          <div className="table-book">
            <div className="mini-cover">
              <Cover book={b} />
            </div>
            <div>
              <strong>{b.title}</strong>
              <small className="cell-sub">{b.author}</small>
            </div>
          </div>
        ),
      ],
      ['Категория', (b) => cats.find((c) => c.id === b.categoryId)?.name],
      ['Копии', (b) => b.available + ' / ' + b.copies],
      [
        'QR',
        (b) => (
          <button
            className="btn small outline"
            data-action="qr"
            onClick={() => setDialog({ type: 'qr', book: b })}
          >
            QR-код
          </button>
        ),
      ],
      [
        'Действия',
        (b) => (
          <div className="actions">
            <button
              className="btn small outline"
              data-action="edit-book"
              onClick={() => setDialog({ type: 'form', book: b, cats })}
            >
              Изменить
            </button>
            <button
              className="btn small danger"
              data-action="delete-book"
              onClick={() => setDialog({ type: 'delete', book: b })}
            >
              Удалить
            </button>
          </div>
        ),
      ],
    ];
    return <Table rows={books} columns={columns} />;
  }
  return (
    <>
      <Catalog
        admin
        version={version}
        renderRows={rows}
        add={(cats) => setDialog({ type: 'form', cats })}
      />
      {dialog?.type === 'form' && (
        <BookForm book={dialog.book} categories={dialog.cats} close={close} done={done} />
      )}
      {dialog?.type === 'qr' && <BookCode book={dialog.book} close={close} />}
      {dialog?.type === 'delete' && (
        <Confirm
          title="Удалить книгу?"
          message={'«' + dialog.book.title + '». Это действие нельзя отменить.'}
          action={() => library.deleteBook(dialog.book.id)}
          onClose={close}
          onDone={refresh}
        />
      )}
    </>
  );
}
