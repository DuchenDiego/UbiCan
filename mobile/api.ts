// 10.0.2.2 es la computadora vista desde el emulador de Android.
export const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:5122';

/** Un mensaje por cada campo con problemas. */
export type FieldErrors = Record<string, string[]>;

/** El servidor pide una sesión y no la hay: venció o se cerró. */
export class SessionEnded extends Error {}

/** Envía los datos de un formulario y devuelve los errores por campo, si los hay. Los campos vacíos no se envían. */
export async function post(path: string, data: Record<string, string>): Promise<FieldErrors> {
  const filled = Object.fromEntries(Object.entries(data).filter(([, value]) => value.trim() !== ''));
  const response = await fetch(`${apiUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include', // la sesión viaja en una cookie
    body: JSON.stringify(filled),
  });
  if (response.ok) return {};
  if (response.status === 401) throw new SessionEnded();
  const errors = response.status === 400 && (await response.json()).errors;
  if (!errors) throw new Error(`Error ${response.status} en ${path}`);
  return errors;
}
