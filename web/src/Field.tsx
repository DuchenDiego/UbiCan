import type { ComponentProps, ReactNode } from 'react'
import type { FieldErrors } from './api'

export type FieldProps = { name: string; errors: FieldErrors; hint?: string }

/** Marca el campo con error y lo enlaza a su ayuda y su mensaje, también para lectores de pantalla. */
export const inputProps = ({ name, errors, hint }: FieldProps) => ({
  id: name,
  name,
  'aria-invalid': name in errors,
  'aria-describedby': [hint && `${name}-hint`, name in errors && `${name}-error`].filter(Boolean).join(' ') || undefined,
})

type Props = FieldProps & { label: string; input?: ComponentProps<'input'>; children?: ReactNode }

export default function Field({ label, input, children, ...field }: Props) {
  return (
    <div className="field">
      <label htmlFor={field.name}>{label}</label>
      {children ?? <input {...input} {...inputProps(field)} />}
      {field.hint && (
        <p id={`${field.name}-hint`} className="hint">
          {field.hint}
        </p>
      )}
      {field.name in field.errors && (
        <p id={`${field.name}-error`} className="error">
          {field.errors[field.name].join(' ')}
        </p>
      )}
    </div>
  )
}
