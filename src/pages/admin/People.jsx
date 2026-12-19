import { useState } from 'react';
import { library, accounts } from '../../api/library';
import { useMocks } from '../../api/client';
import { useResource, useDebounce } from '../../hooks/useResource';
import { useSession } from '../../store/Session';
import { Heading, Resource, Table, Link, LoanTable } from '../../components/UI';
import { Form, Field, Submit, Modal, Confirm } from '../../components/Forms';
function StudentCard({ student, close }) {
  const state = useResource(student.id, () => library.student(student.id));
  return (
    <Modal title={student.name} onClose={close}>
      <Resource state={state}>
        {({ user, loans }) => (
          <>
            <p>
              {user.email} · {user.group}
            </p>
            <h3>Книги на руках</h3>
            <LoanTable student loans={loans.filter((l) => l.status !== 'RETURNED')} />
            <h3>История</h3>
            <LoanTable student loans={loans.filter((l) => l.status === 'RETURNED')} />
          </>
        )}
      </Resource>
    </Modal>
  );
}
export function Students() {
  const state = useResource('students', library.students);
  const [input, setInput] = useState('');
  const query = useDebounce(input.trim().toLowerCase());
  const [dialog, setDialog] = useState(null);
  const { toast } = useSession();
  const close = () => setDialog(null);
  const person = dialog?.person;
  async function save(data) {
    await library.createStudent(data);
    close();
    toast('Студент добавлен');
    setInput('');
    state.refresh();
  }
  const cols = [
    ['Студент', (s) => <strong>{s.name}</strong>],
    ['Email', (s) => s.email],
    ['Группа', (s) => s.group],
    [
      'Статус',
      (s) => (
        <span className={'status ' + (s.blocked ? 'red' : 'green')}>
          <i />
          {s.blocked ? 'Заблокирован' : 'Активен'}
        </span>
      ),
    ],
    [
      'Действия',
      (s) => (
        <div className="actions">
          <button
            className="btn small outline"
            data-action="student-card"
            onClick={() => setDialog({ type: 'profile', person: s })}
          >
            Карточка
          </button>
          <button
            className={'btn small ' + (s.blocked ? 'outline' : 'danger')}
            data-action="block"
            onClick={() => setDialog({ type: 'block', person: s })}
          >
            {s.blocked ? 'Разблокировать' : 'Блокировать'}
          </button>
        </div>
      ),
    ],
  ];
  return (
    <>
      <Heading tag="ПОЛЬЗОВАТЕЛИ" title="Студенты">
        Управление аккаунтами и доступом.
      </Heading>
      <div className="filters">
        <label className="search">
          <span className="search-icon" aria-hidden="true" />
          <input
            aria-label="Поиск студентов"
            id="student-search"
            placeholder="ФИО, email или группа"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <button
          className="btn small primary"
          data-action="add-student"
          onClick={() => setDialog({ type: 'add' })}
        >
          + Добавить студента
        </button>
        {useMocks && (
          <Link to="/admin/recovery" className="btn outline">
            Восстановление доступа
          </Link>
        )}
      </div>
      <section id="student-results" className="panel">
        <Resource state={state}>
          {(users) => (
            <Table
              columns={cols}
              rows={users.filter((s) =>
                [s.name, s.email, s.group].join(' ').toLowerCase().includes(query),
              )}
            />
          )}
        </Resource>
      </section>
      {dialog?.type === 'add' && (
        <Modal title="Новый студент" onClose={close}>
          <Form id="student-form" onSave={save}>
            <Field name="name" label="ФИО" />
            <Field name="email" type="email" label="Email" />
            <Field name="group" label="Группа" />
            <Field
              name="password"
              type="password"
              label="Временный пароль"
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
            />
            <Submit>Создать</Submit>
          </Form>
        </Modal>
      )}
      {dialog?.type === 'profile' && <StudentCard student={person} close={close} />}
      {dialog?.type === 'block' && (
        <Confirm
          title={person.blocked ? 'Разблокировать студента?' : 'Заблокировать студента?'}
          message={person.name}
          action={() => library.setBlocked(person.id, !person.blocked)}
          onClose={close}
          onDone={state.refresh}
        />
      )}
    </>
  );
}
export function RecoveryAdmin() {
  const state = useResource('recovery', accounts.recoveryRequests);
  const [ticket, setTicket] = useState(null);
  const close = () => setTicket(null);
  async function approve({ verified }) {
    const { code } = await accounts.approveRecovery(ticket.id, {
      identityVerified: verified === 'on',
    });
    setTicket({ ...ticket, code });
    state.refresh();
  }
  const columns = [
    ['Студент', (t) => t.name],
    ['Email', (t) => t.email],
    [
      'Статус',
      (t) =>
        t.blocked ? 'Заблокирован' : t.status === 'PENDING' ? 'Ожидает проверки' : 'Код выдан',
    ],
    [
      'Действия',
      (t) =>
        t.blocked ? (
          '—'
        ) : (
          <button
            className="btn small outline"
            data-action={t.status === 'PENDING' ? 'approve-recovery' : 'show-recovery'}
            onClick={() => setTicket(t)}
          >
            {t.status === 'PENDING' ? 'Проверить личность' : 'Показать код'}
          </button>
        ),
    ],
  ];
  return (
    <>
      <Heading tag="БЕЗОПАСНОСТЬ" title="Восстановление доступа">
        Перед выдачей кода проверьте личность студента лично.
      </Heading>
      <section className="panel">
        <Resource state={state}>
          {(items) => <Table rows={items} columns={columns} empty="Нет активных заявок" />}
        </Resource>
      </section>
      {ticket && (
        <Modal title={ticket.code ? 'Одноразовый код' : 'Проверка личности'} onClose={close}>
          {ticket.code ? (
            <>
              <p>
                Передайте код проверенному студенту. Код действует 15 минут и используется один раз.
              </p>
              <code className="reset-code">{ticket.code}</code>
              <p className="muted">Студент вводит код на странице восстановления.</p>
              <button className="btn outline" data-action="close" onClick={close}>
                Закрыть
              </button>
            </>
          ) : (
            <>
              <p>Убедитесь, что заявку подал владелец аккаунта {ticket.email}.</p>
              <Form id="approve-recovery-form" onSave={approve}>
                <label className="verify-check">
                  <input type="checkbox" name="verified" required /> Я проверил личность студента
                </label>
                <Submit>Выдать одноразовый код</Submit>
              </Form>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
