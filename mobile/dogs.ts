export const sizes = { small: 'Pequeño', medium: 'Mediano', large: 'Grande' };
export const sexes = { male: 'Macho', female: 'Hembra' };

export type Dog = {
  id: string;
  size: keyof typeof sizes;
  color: string;
  breed?: string | null;
  sex?: keyof typeof sexes | null;
  collar?: string | null;
  description?: string | null;
  zone: string;
  city: string;
};

// 10.0.2.2 es la computadora vista desde el emulador de Android.
const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:5122';

export async function getDogs(): Promise<Dog[]> {
  const response = await fetch(`${apiUrl}/api/dogs`);
  if (!response.ok) throw new Error(`Error ${response.status} al pedir la lista`);
  return response.json();
}

/** Un mensaje por cada campo con problemas. */
export type FieldErrors = Record<string, string[]>;

/** Registra un perrito y devuelve los errores por campo, si los hay. Los campos vacíos no se envían. */
export async function registerDog(data: Record<string, string>): Promise<FieldErrors> {
  const filled = Object.fromEntries(Object.entries(data).filter(([, value]) => value.trim() !== ''));
  const response = await fetch(`${apiUrl}/api/dogs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(filled),
  });
  if (response.ok) return {};
  const errors = response.status === 400 && (await response.json()).errors;
  if (!errors) throw new Error(`Error ${response.status} al registrar`);
  return errors;
}
