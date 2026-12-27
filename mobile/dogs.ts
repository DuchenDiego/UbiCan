import { apiUrl, post } from './api';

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

export async function getDogs(): Promise<Dog[]> {
  const response = await fetch(`${apiUrl}/api/dogs`);
  if (!response.ok) throw new Error(`Error ${response.status} al pedir la lista`);
  return response.json();
}

export const registerDog = (data: Record<string, string>) => post('/api/dogs', data);
