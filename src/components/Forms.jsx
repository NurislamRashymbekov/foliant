import { createContext, useContext, useEffect, useRef, useState, useId } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from '../store/Session';
const FormContext = createContext(null);
export function fieldError(name, message) {
  throw Object.assign(new Error(message), { field: name });
}
export function Form({ id, className, onSave, children }) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const { toast } = useSession();
  async function submit(form, preset) {
    if (lock.current) return;
    setErrors({});
    setMessage('');
    if (!preset && !form.reportValidity()) return;
    lock.current = true;
    setBusy(true);
    try {
      const data = preset || Object.fromEntries(new FormData(form));
      if (!preset)
        for (const [name, value] of Object.entries(data)) {
          const el = form.elements.namedItem(name);
          if (typeof value === 'string' && el?.type !== 'password') {
            data[name] = value.trim();
            if (el?.required && !data[name]) fieldError(name, 'Заполните поле');
          }
          if (el?.type === 'number' && (!Number.isSafeInteger(Number(value)) || Number(value) < 1))
            fieldError(name, 'Введите положительное целое число');
        }
      if (data.confirmPassword !== undefined && data.newPassword !== data.confirmPassword)
        fieldError('confirmPassword', 'Пароли не совпадают');
      await onSave(data, form);
    } catch (error) {
      if (error.field) {
        setErrors({ [error.field]: error.message });
        form.elements.namedItem(error.field)?.focus();
      } else setMessage(error.message);
      if (error.status !== 401 || id === 'login-form') toast(error.message, true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <FormContext.Provider value={{ errors, busy, submit }}>
      <form
        id={id}
        className={className}
        onInvalid={(e) => {
          const { name, validationMessage } = e.target;
          setErrors((old) => ({ ...old, [name]: validationMessage }));
        }}
        onInput={(e) => {
          const name = e.target.name;
          setErrors((old) => ({ ...old, [name]: '' }));
          setMessage('');
        }}
        onSubmit={(e) => {
          e.preventDefault();
          submit(e.currentTarget);
        }}
      >
        {children}
        <div className="form-message" role="alert">
          {message}
        </div>
      </form>
    </FormContext.Provider>
  );
}
export function Submit({ children, ...props }) {
  const { busy, submit } = useContext(FormContext);
  return (
    <button
      {...props}
      type="submit"
      className="btn primary"
      disabled={busy}
      onClick={(e) => {
        e.preventDefault();
        submit(e.currentTarget.form);
      }}
    >
      {busy ? 'Подождите…' : children}
    </button>
  );
}
export function DemoButton({ account, action, children }) {
  const { busy, submit } = useContext(FormContext);
  return (
    <button
      type="button"
      className="btn outline small"
      data-action={action}
      disabled={busy}
      onClick={(e) => submit(e.currentTarget.form, account)}
    >
      {children}
    </button>
  );
}
export function Field({ name, label, as: Tag = 'input', children, required = true, ...props }) {
  const { errors } = useContext(FormContext);
  const uid = useId();
  return (
    <label className="field">
      {label}
      <Tag
        name={name}
        required={required}
        aria-describedby={uid}
        aria-invalid={Boolean(errors[name])}
        {...props}
      >
        {children}
      </Tag>
      <span className="error" data-error={name} id={uid}>
        {errors[name]}
      </span>
    </label>
  );
}
export function Modal({ title, onClose, children, busy = false }) {
  const ref = useRef();
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      id="modal"
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="modal-head">
        <h2 id={titleId}>{title}</h2>
        <button
          className="icon-button"
          type="button"
          data-action="close"
          aria-label="Закрыть"
          disabled={busy}
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>,
    document.body,
  );
}
export function Confirm({ title, message, action, onClose, onDone }) {
  const { toast } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await action();
      toast(typeof result === 'string' ? result : 'Изменения сохранены');
      onClose();
      onDone?.();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <p>{message}</p>
      <div className="actions">
        <button className="btn outline" disabled={busy} onClick={onClose}>
          Отмена
        </button>
        <button className="btn primary" id="confirm-action" disabled={busy} onClick={confirm}>
          Подтвердить
        </button>
      </div>
      <div className="form-message" role="alert">
        {error}
      </div>
    </Modal>
  );
}
