import { useState } from 'react';
import { library } from '../../api/library';
import { availableBooks } from '../../api/client';
import { useSession } from '../../store/Session';
import { useResource } from '../../hooks/useResource';
import { Heading, Resource, Table, Stats, Link, LoanTable, Options } from '../../components/UI';
import { Form, Field, Submit, Modal, Confirm, fieldError } from '../../components/Forms';
import { money } from '../../utils/helpers';
export function Dashboard() {
  const state = useResource('dashboard', () => Promise.all([library.stats(), library.loans()]));
  return (
    <Resource state={state}>
      {([stats, loans]) => (
        <>
          <Heading tag="АДМИНИСТРИРОВАНИЕ" title="Обзор библиотеки">
            Основные показатели и последние выдачи.
          </Heading>
          <Stats
            items={[
              ['Всего книг', stats.books, '▤'],
              ['Выдано сейчас', stats.issued, '↔'],
              ['Должников', stats.debtors, '!'],
              ['Неоплаченные штрафы', money(stats.fines), 'сом'],
            ]}
          />
          <section className="panel">
            <div className="section-head">
              <h2>Активные выдачи</h2>
              <Link to="/admin/loans" className="text-link">
                Все выдачи
              </Link>
            </div>
            <LoanTable loans={loans.filter((l) => l.status !== 'RETURNED').slice(0, 5)} />
          </section>
          <section className="panel">
            <h2>Быстрые действия</h2>
            <div className="actions">
              <Link to="/admin/books" className="btn primary">
                Управлять книгами
              </Link>
              <Link to="/admin/students" className="btn outline">
                Управлять студентами
              </Link>
              <Link to="/admin/loans" className="btn outline">
                Выдать книгу
              </Link>
            </div>
          </section>
        </>
      )}
    </Resource>
  );
}
export function Categories() {
  const state = useResource('categories', library.categories);
  const [modal, setModal] = useState(null);
  const { toast } = useSession();
  const close = () => setModal(null);
  async function save(data) {
    await library.saveCategory(modal.item?.id, data);
    close();
    toast('Категория сохранена');
    state.refresh();
  }
  const columns = [
    ['Название', (c) => c.name],
    [
      'Действия',
      (c) => (
        <div className="actions">
          <button
            className="btn small outline"
            data-action="edit-category"
            onClick={() => setModal({ item: c })}
          >
            Изменить
          </button>
          <button
            className="btn small danger"
            data-action="delete-category"
            onClick={() => setModal({ item: c, remove: true })}
          >
            Удалить
          </button>
        </div>
      ),
    ],
  ];
  return (
    <>
      <Heading tag="КАТАЛОГ" title="Категории">
        Организация книжного фонда.
      </Heading>
      <div className="section-head">
        <h2>Все категории</h2>
        <button
          className="btn small primary"
          data-action="add-category"
          onClick={() => setModal({})}
        >
          + Категория
        </button>
      </div>
      <div className="panel">
        <Resource state={state}>
          {(items) => <Table columns={columns} rows={items} empty="Категорий пока нет" />}
        </Resource>
      </div>
      {modal &&
        (modal.remove ? (
          <Confirm
            title="Удалить категорию?"
            message={'Категория «' + modal.item.name + '» будет удалена, если в ней нет книг.'}
            action={() => library.deleteCategory(modal.item.id)}
            onClose={close}
            onDone={state.refresh}
          />
        ) : (
          <Modal title={modal.item ? 'Редактировать категорию' : 'Новая категория'} onClose={close}>
            <Form id="category-form" onSave={save}>
              <Field name="name" label="Название" defaultValue={modal.item?.name} />
              <Submit>Сохранить</Submit>
            </Form>
          </Modal>
        ))}
    </>
  );
}
function Issue({ students, books, refresh }) {
  const { toast } = useSession();
  const readers = students.filter((s) => !s.blocked);
  const label = (s) => s.name + ' · ' + s.email;
  async function issue(data) {
    const student = readers.find((s) => label(s) === data.studentName);
    if (!student) fieldError('studentName', 'Выберите студента из списка');
    await library.issue({ studentId: student.id, bookId: data.bookId, days: Number(data.days) });
    toast('Книга выдана');
    refresh();
  }
  return (
    <Form className="panel" id="issue-form" onSave={issue}>
      <h2>Выдать книгу</h2>
      <div className="issue-grid">
        <Field
          name="studentName"
          label="Студент"
          list="student-list"
          placeholder="Введите имя"
          autoComplete="off"
        />
        <datalist id="student-list">
          {readers.map((s) => (
            <option key={s.id} value={label(s)} data-id={s.id} />
          ))}
        </datalist>
        <Field name="bookId" as="select" label="Книга">
          <Options items={books} placeholder="Выберите книгу" />
        </Field>
        <Field name="days" label="Срок в днях" type="number" min={1} defaultValue={14} />
        <Submit>Выдать</Submit>
      </div>
    </Form>
  );
}
export function Loans() {
  const state = useResource('loans', () =>
    Promise.all([library.loans(), library.students(), availableBooks()]),
  );
  const [confirm, setConfirm] = useState(null);
  function receive(loan) {
    setConfirm({
      title: 'Принять возврат?',
      message: loan.studentName + ' · ' + loan.bookTitle + '. Штраф рассчитает сервер.',
      action: async () => {
        const returned = await library.returnLoan(loan.id);
        return returned?.fine != null
          ? 'Книга возвращена. Штраф: ' + money(returned.fine)
          : 'Книга возвращена. Сумма штрафа указана в истории возвратов.';
      },
    });
  }
  function pay(loan) {
    setConfirm({
      title: 'Подтвердить оплату?',
      message: loan.studentName + ' · ' + money(loan.fine),
      action: () => library.payFine(loan.id),
    });
  }
  function actions(l) {
    return (
      <div className="actions">
        {l.status !== 'RETURNED' && (
          <button className="btn small" data-action="return" onClick={() => receive(l)}>
            Принять возврат
          </button>
        )}
        {l.fine > 0 && !l.paid && (
          <button className="btn outline small" data-action="pay" onClick={() => pay(l)}>
            Штраф оплачен
          </button>
        )}
      </div>
    );
  }
  return (
    <>
      <Heading tag="ОПЕРАЦИИ" title="Выдачи и возвраты">
        Управляйте выдачами, возвратами и штрафами.
      </Heading>
      <Resource state={state}>
        {([loans, students, books]) => (
          <>
            <Issue students={students} books={books} refresh={state.refresh} />
            <section className="panel">
              <h2>Активные выдачи</h2>
              <LoanTable loans={loans.filter((l) => l.status !== 'RETURNED')} actions={actions} />
            </section>
            <section className="panel">
              <h2>Должники и штрафы</h2>
              <LoanTable
                loans={loans.filter((l) => l.status === 'OVERDUE' || (l.fine > 0 && !l.paid))}
                actions={actions}
                empty="Должников нет"
              />
            </section>
            <section className="panel">
              <h2>История возвратов</h2>
              <LoanTable loans={loans.filter((l) => l.status === 'RETURNED')} actions={actions} />
            </section>
          </>
        )}
      </Resource>
      {confirm && <Confirm {...confirm} onClose={() => setConfirm(null)} onDone={state.refresh} />}
    </>
  );
}
