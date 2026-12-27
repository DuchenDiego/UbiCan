import { type FormEvent } from 'react'
import { registerDog, sexes, sizes } from './dogs'
import Field, { inputProps, type FieldProps } from './Field'
import { useSubmit } from './useSubmit'

type Props = { onRegistered: () => void; onSessionEnded: () => void }

export default function DogForm({ onRegistered, onSessionEnded }: Props) {
  const { errors, failed, sending, submit: send } = useSubmit()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    void send(
      () => registerDog(data),
      () => {
        form.reset()
        onRegistered()
      },
      onSessionEnded,
    )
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
