import { post } from './api'

export type User = { fullName: string }

/** Quién está conectado, o null si no hay nadie. */
export async function getSession(): Promise<User | null> {
  const response = await fetch('/api/session')
  if (!response.ok) throw new Error(`Error ${response.status} al pedir la sesión`)
  return response.status === 204 ? null : response.json()
}

export async function signOut() {
  const response = await fetch('/api/session', { method: 'DELETE' })
  if (!response.ok) throw new Error(`Error ${response.status} al cerrar la sesión`)
}

export const requestCode = (data: Record<string, string>) => post('/api/accounts/code', data)

export const signIn = (data: Record<string, string>) => post('/api/session', data)

export const requestSignInCode = (data: Record<string, string>) => post('/api/session/code', data)

export const signInWithCode = (data: Record<string, string>) => post('/api/session/with-code', data)

/** Crea la cuenta y deja la sesión iniciada. */
export const createAccount = (data: Record<string, string>) => post('/api/accounts', data)
