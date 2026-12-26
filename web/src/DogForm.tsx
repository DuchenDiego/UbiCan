import { useState, type FormEvent, type ReactNode } from 'react'
import { registerDog, sexes, sizes, type FieldErrors } from './dogs'

export default function DogForm({ onRegistered }: { onRegistered: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failed, setFailed] = useState(false)
  const [sending, setSending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setSending(true)
    setFailed(false)
    try {
      const found = await registerDog(Object.fromEntries(new FormData(form)) as Record<string, string>)
      setErrors(found)
      if (Object.keys(found).length > 0) return
      form.reset()
      onRegistered()
    } catch {
      setFailed(true)
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <Field name="size" label="Tamaño" errors={errors}>
        <Options empty="Elige uno" options={sizes} name="size" errors={errors} />
      </Field>
      <Field name="color" label="Color" errors={errors} />
      <Field name="breed" label="Raza (opcional)" errors={errors} />
      <Field name="sex" label="Sexo (opcional)" errors={errors}>
        <Options empty="No sé" options={sexes} name="sex" errors={errors} />
      </Field>
      <Field name="collar" label="Collar (opcional)" errors={errors} />
      <Field name="description" label="Descripción (opcional)" errors={errors} />
      <Field name="address" label="Dirección (opcional)" errors={errors} />
      <Field name="zone" label="Zona" errors={errors} />
      <Field name="city" label="Ciudad" errors={errors} />
      {failed && <p role="alert">No se pudo registrar. Revisa tu conexión e inténtalo de nuevo.</p>}
      <button disabled={sending}>Registrar perrito</button>
    </form>
  )
}

type FieldProps = { name: string; errors: FieldErrors }

/** Marca el campo con error y lo enlaza a su mensaje, también para lectores de pantalla. */
const inputProps = ({ name, errors }: FieldProps) => ({
  id: name,
  name,
  'aria-invalid': name in errors,
  'aria-describedby': name in errors ? `${name}-error` : undefined,
})

function Field({ label, children, ...field }: FieldProps & { label: string; children?: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={field.name}>{label}</label>
      {children ?? <input {...inputProps(field)} />}
      {field.name in field.errors && (
        <p id={`${field.name}-error`} className="error">
          {field.errors[field.name].join(' ')}
        </p>
      )}
    </div>
  )
}

function Options({ empty, options, ...field }: FieldProps & { empty: string; options: Record<string, string> }) {
  return (
    <select {...inputProps(field)}>
      <option value="">{empty}</option>
      {Object.entries(options).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  )
}
