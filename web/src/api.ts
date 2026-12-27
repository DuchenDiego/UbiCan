/** Un mensaje por cada campo con problemas. */
export type FieldErrors = Record<string, string[]>

/** El servidor pide una sesión y no la hay: venció o se cerró. */
export class SessionEnded extends Error {}

/** Envía los datos de un formulario y devuelve los errores por campo, si los hay. Los campos vacíos no se envían. */
export async function post(path: string, data: Record<string, string>): Promise<FieldErrors> {
  const filled = Object.fromEntries(Object.entries(data).filter(([, value]) => value.trim() !== ''))
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(filled),
  })
  if (response.ok) return {}
  if (response.status === 401) throw new SessionEnded()
  const errors = response.status === 400 && (await response.json()).errors
  if (!errors) throw new Error(`Error ${response.status} en ${path}`)
  return errors
}
