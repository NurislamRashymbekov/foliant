import { accounts, library } from '../api/library';
import { useSession } from '../store/Session';
import { useResource } from '../hooks/useResource';
import { Heading, LoanTable, Resource, Stats } from '../components/UI';
import { Form, Field, Submit } from '../components/Forms';
import { PasswordFields } from './Auth';
import { money } from '../utils/helpers';
export function Profile() {
  const state = useResource('profile', library.profile);
  const { signOut, toast } = useSession();
  async function save({ currentPassword, newPassword }) {
    await accounts.changePassword({ currentPassword, newPassword });
    signOut('/login');
    toast('Пароль изменён. Войдите заново.');
  }
  return (
    <Resource state={state}>
      {({ user, loans, fines }) => {
        const active = loans.filter((l) => l.status !== 'RETURNED');
        const history = loans.filter((l) => l.status === 'RETURNED');
        return (
          <>
            <Heading tag="ЛИЧНЫЙ КАБИНЕТ" title="Мои книги">
              Здравствуйте, {user.name}!
            </Heading>
            <Stats
              items={[
                ['Книги на руках', active.length, '▤'],
                ['Текущие штрафы', money(fines), '◈'],
                ['Прочитано / возвращено', history.length, '✓'],
              ]}
            />
            <section className="panel">
              <h2>Активные выдачи</h2>
              <LoanTable student loans={active} empty="У вас пока нет книг" />
            </section>
            <section className="panel">
              <h2>История выдач</h2>
              <LoanTable student loans={history} />
            </section>
            <section className="profile-grid">
              <div className="panel">
                <h2>Мой профиль</h2>
                <p>
                  <strong>{user.name}</strong>
                </p>
                <p>{user.email}</p>
                <p>Группа: {user.group}</p>
              </div>
              <Form id="password-form" className="panel" onSave={save}>
                <h2>Смена пароля</h2>
                <Field
                  label="Текущий пароль"
                  name="currentPassword"
                  type="password"
                  minLength={8}
                  autoComplete="current-password"
                />
                <PasswordFields />
                <Submit>Сохранить пароль</Submit>
              </Form>
            </section>
          </>
        );
      }}
    </Resource>
  );
}
