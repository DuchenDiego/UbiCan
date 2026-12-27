import { useState, type FormEvent } from 'react'
import { signIn } from './account'
import type { FieldErrors } from './api'
import Field from './Field'

export default function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failed, setFailed] = useState(false)
  const [sending, setSending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    setSending(true)
    setFailed(false)
    try {
      const found = await signIn(data)
      setErrors(found)
      if (Object.keys(found).length === 0) onSignedIn()
    } catch {
      setFailed(true)
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <Field name="phone" label="Celular" input={{ type: 'tel', autoComplete: 'username' }} errors={errors} />
      <Field
        name="password"
        label="Contraseña"
        input={{ type: 'password', autoComplete: 'current-password' }}
        errors={errors}
      />
      {failed && <p role="alert">No se pudo entrar. Revisa tu conexión e inténtalo de nuevo.</p>}
      <button disabled={sending}>Entrar</button>
    </form>
  )
}
