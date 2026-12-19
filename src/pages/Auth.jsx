import { useState } from 'react';
import { accounts } from '../api/library';
import { useMocks } from '../api/client';
import { useSession } from '../store/Session';
import { Link } from '../components/UI';
import { Form, Field, Submit, DemoButton, Confirm } from '../components/Forms';
import demo from '../mocks/accounts.json';
import photo from '../assets/library.webp';
function Intro({ recovery = false }) {
  return (
    <div className="login-intro">
      <span className="eyebrow">
        {recovery ? 'БЕЗОПАСНОСТЬ АККАУНТА' : 'ВАШЕ ПРОСТРАНСТВО ЗНАНИЙ'}
      </span>
      <h1>
        {recovery ? 'Верните' : 'С возвращением'}
        <br />
        <em>{recovery ? 'доступ.' : 'в Фолиант.'}</em>
      </h1>
      <p>
        {recovery
          ? 'Для восстановления доступа потребуется подтвердить личность.'
          : 'Войдите, чтобы читать онлайн и управлять своими книгами.'}
      </p>
      <img className="library-photo" src={photo} alt="" />
    </div>
  );
}
export function Login({ params }) {
  const { signIn } = useSession();
  const [visible, setVisible] = useState(false);
  const [reset, setReset] = useState(false);
  async function login(data) {
    const result = await accounts.login(data);
    const adminPath = useMocks && params.get('next') === 'recovery' ? '/admin/recovery' : '/admin';
    signIn(result, result.user.role === 'ADMIN' ? adminPath : '/profile');
  }
  async function resetDemo() {
    const mod = await import('../mocks/db.js');
    mod.resetDemo();
    return 'Демоданные восстановлены';
  }
  return (
    <section className="login-layout">
      <Intro />
      <Form id="login-form" className="panel form-panel" onSave={login}>
        <span className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span>
        <h2>Вход в систему</h2>
        <p className="muted">Введите данные, выданные библиотекой.</p>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="name@example.com"
          defaultValue={params.get('email') || ''}
        />
        <Field
          label="Пароль"
          name="password"
          type={visible ? 'text' : 'password'}
          maxLength={128}
          autoComplete="current-password"
          placeholder="Ваш пароль"
        />
        <div className="auth-options">
          <button
            className="text-link"
            type="button"
            data-action="toggle-password"
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? 'Скрыть пароль' : 'Показать пароль'}
          </button>
          <Link to="/forgot-password" className="text-link">
            Забыли пароль?
          </Link>
        </div>
        <Submit>Войти</Submit>
        <p className="muted auth-note">Нет аккаунта? Обратитесь к администратору библиотеки.</p>
        {useMocks && (
          <div className="demo-box">
            <strong>Демонстрационные аккаунты</strong>
            <p>Если пароль изменён, введите новый вручную или сбросьте демоданные.</p>
            <div className="actions">
              <DemoButton account={demo.student} action="demo-student">
                Войти как студент
              </DemoButton>
              <DemoButton account={demo.admin} action="demo-admin">
                Войти как администратор
              </DemoButton>
            </div>
            <button
              className="text-link"
              type="button"
              data-action="reset-demo"
              onClick={() => setReset(true)}
            >
              Сбросить демоданные
            </button>
          </div>
        )}
      </Form>
      {reset && (
        <Confirm
          title="Сбросить демоданные?"
          message="Изменения книг, студентов, выдач и паролей в этом браузере будут удалены. Исходные тестовые аккаунты будут восстановлены."
          action={resetDemo}
          onClose={() => setReset(false)}
        />
      )}
    </section>
  );
}
export function PasswordFields() {
  return (
    <>
      <Field
        label="Новый пароль"
        name="newPassword"
        type="password"
        minLength={8}
        maxLength={128}
        autoComplete="new-password"
      />
      <Field
        label="Повторите пароль"
        name="confirmPassword"
        type="password"
        minLength={8}
        maxLength={128}
        autoComplete="new-password"
      />
    </>
  );
}
export function Recovery({ reset = false, params }) {
  const { signOut, toast } = useSession();
  const [email, setEmail] = useState(params.get('email') || '');
  const [message, setMessage] = useState('');
  async function save(data) {
    setMessage('');
    if (reset) {
      await accounts.resetPassword({
        email: data.email,
        code: data.code,
        newPassword: data.newPassword,
      });
      signOut('/login?email=' + encodeURIComponent(data.email));
      toast('Пароль обновлён. Войдите с новым паролем.');
      return;
    }
    const result = await accounts.forgotPassword({ email: data.email });
    setMessage(
      !useMocks
        ? 'Если аккаунт существует, инструкции будут отправлены на email.'
        : result.status === 'CREATED'
          ? 'Заявка создана.'
          : result.status === 'APPROVED'
            ? 'Код уже выдан администратором.'
            : 'Заявка уже ожидает проверки.',
    );
  }
  function change(value) {
    setEmail(value);
    setMessage('');
  }
  return (
    <section className="login-layout">
      <Intro recovery />
      <Form id={reset ? 'reset-form' : 'forgot-form'} className="panel form-panel" onSave={save}>
        <span className="eyebrow">ВОССТАНОВЛЕНИЕ ДОСТУПА</span>
        <h2>{reset ? 'Новый пароль' : 'Забыли пароль?'}</h2>
        <p className="muted">
          {reset
            ? 'Введите полученный одноразовый код и придумайте новый пароль.'
            : useMocks
              ? 'Укажите email студента. В демоверсии код выдаёт администратор.'
              : 'Введите email, привязанный к аккаунту.'}
        </p>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          value={email}
          onChange={(e) => change(e.target.value)}
        />
        {useMocks && !reset && (
          <div className="demo-box recovery-help">
            <strong>Проверить на тестовом аккаунте</strong>
            <p>{demo.student.email}</p>
            <button
              type="button"
              className="btn outline small"
              data-action="demo-recovery"
              onClick={() => change(demo.student.email)}
            >
              Использовать тестовый email
            </button>
          </div>
        )}
        {reset && (
          <>
            <Field
              label="Одноразовый код"
              name="code"
              maxLength={256}
              autoComplete="one-time-code"
              defaultValue={params.get('token') || ''}
            />
            <PasswordFields />
          </>
        )}
        <Submit>{reset ? 'Сохранить новый пароль' : 'Запросить восстановление'}</Submit>
        {message && (
          <p role="status" className="success-message">
            {message}
          </p>
        )}
        {message && useMocks && (
          <div className="recovery-next">
            <strong>Что дальше?</strong>
            <p>Войдите как администратор в этой вкладке и получите код после проверки личности.</p>
            <Link
              to={'/login?email=' + encodeURIComponent(demo.admin.email) + '&next=recovery'}
              className="btn outline small"
            >
              Перейти к администратору
            </Link>
            <p>Выйдите из аккаунта администратора и вернитесь сюда с кодом.</p>
            <Link
              to={'/reset-password?email=' + encodeURIComponent(email)}
              className="btn outline small"
            >
              Ввести полученный код
            </Link>
          </div>
        )}
        {!reset && (
          <Link to="/reset-password" className="text-link">
            У меня уже есть код
          </Link>
        )}
        <Link to="/login" className="text-link">
          Вернуться ко входу
        </Link>
      </Form>
    </section>
  );
}
