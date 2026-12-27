import { useRef, useState, type FormEvent } from 'react'
import { createAccount, requestCode } from './account'
import Field from './Field'
import { useSubmit } from './useSubmit'

const idCardHint =
  'Solo lo usamos para identificarte si hay un abuso; nadie lo ve en la app. Si borras tu cuenta, lo guardamos 6 meses y después lo eliminamos.'

/** Primero se piden los datos; al enviarse el código aparece el campo para escribirlo. */
export default function SignUp({ onCreated }: { onCreated: () => void }) {
  const form = useRef<HTMLFormElement>(null)
  const [codeSentTo, setCodeSentTo] = useState<string>()
  const { errors, failed, sending, submit: send } = useSubmit()

  const formData = () => Object.fromEntries(new FormData(form.current!)) as Record<string, string>

  function sendCode() {
    const data = formData()
    void send(
      () => requestCode(data),
      () => {
        setCodeSentTo(data.phone)
        const code = form.current?.elements.namedItem('code')
        if (code instanceof HTMLInputElement) code.value = ''
      },
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!codeSentTo) return sendCode()
    const data = formData()
    void send(() => createAccount(data), onCreated)
  }

  return (
    <form ref={form} onSubmit={submit}>
      <Field name="idCard" label="Carnet" hint={idCardHint} errors={errors} />
      <Field name="fullName" label="Nombre completo" input={{ autoComplete: 'name' }} errors={errors} />
      <Field name="phone" label="Celular" input={{ type: 'tel', autoComplete: 'tel-national' }} errors={errors} />
      <Field
        name="password"
        label="Contraseña"
        hint="Mínimo 8 caracteres."
        input={{ type: 'password', autoComplete: 'new-password' }}
        errors={errors}
      />
      <Field name="email" label="Email (opcional)" input={{ type: 'text', inputMode: 'email', autoComplete: 'email' }} errors={errors} />
      {codeSentTo && (
        <>
          <p role="status">Enviamos un código al {codeSentTo}. Vence en 10 minutos.</p>
          <Field name="code" label="Código" input={{ inputMode: 'numeric', autoComplete: 'one-time-code' }} errors={errors} />
        </>
      )}
      {failed && <p role="alert">No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.</p>}
      <div className="actions">
        <button disabled={sending}>{codeSentTo ? 'Crear cuenta' : 'Enviar código'}</button>
        {codeSentTo && (
          <button type="button" className="secondary" disabled={sending} onClick={sendCode}>
            Enviar otro código
          </button>
        )}
      </div>
    </form>
  )
}
