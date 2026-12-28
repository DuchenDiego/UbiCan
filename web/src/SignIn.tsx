import { useRef, useState, type FormEvent } from 'react'
import { requestSignInCode, signIn, signInWithCode } from './account'
import Field from './Field'
import { useSubmit } from './useSubmit'

/** Se entra con contraseña o con un código, sin volver a escribir el celular. */
export default function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const form = useRef<HTMLFormElement>(null)
  const [withCode, setWithCode] = useState(false)
  const [codeSentTo, setCodeSentTo] = useState<string>()
  const { errors, failed, sending, submit: send } = useSubmit()

  const formData = () => Object.fromEntries(new FormData(form.current!)) as Record<string, string>

  function sendCode() {
    const data = formData()
    void send(
      () => requestSignInCode(data),
      () => {
        setCodeSentTo(data.phone)
        const code = form.current?.elements.namedItem('code')
        if (code instanceof HTMLInputElement) code.value = ''
      },
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (withCode && !codeSentTo) return sendCode()
    const data = formData()
    void send(() => (withCode ? signInWithCode(data) : signIn(data)), onSignedIn)
  }

  return (
    <form ref={form} onSubmit={submit}>
      <Field name="phone" label="Celular" input={{ type: 'tel', autoComplete: 'username' }} errors={errors} />
      {!withCode && (
        <Field
          name="password"
          label="Contraseña"
          input={{ type: 'password', autoComplete: 'current-password' }}
          errors={errors}
        />
      )}
      {withCode && codeSentTo && (
        <>
          <p role="status">Enviamos un código al {codeSentTo}. Vence en 10 minutos.</p>
          <Field name="code" label="Código" input={{ inputMode: 'numeric', autoComplete: 'one-time-code' }} errors={errors} />
        </>
      )}
      {failed && <p role="alert">No se pudo entrar. Revisa tu conexión e inténtalo de nuevo.</p>}
      <div className="actions">
        <button disabled={sending}>{withCode && !codeSentTo ? 'Enviar código' : 'Entrar'}</button>
        {withCode && codeSentTo && (
          <button type="button" className="secondary" disabled={sending} onClick={sendCode}>
            Enviar otro código
          </button>
        )}
        <button type="button" className="secondary" disabled={sending} onClick={() => setWithCode(!withCode)}>
          {withCode ? 'Entrar con contraseña' : 'Entrar con un código'}
        </button>
      </div>
    </form>
  )
}
