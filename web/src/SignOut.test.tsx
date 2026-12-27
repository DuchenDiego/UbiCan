import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'

const negro = { id: '1', size: 'small', color: 'Negro', zone: 'Equipetrol', city: 'Santa Cruz' }

/** Servidor simulado: Ana ya está conectada. Sin conexión, cerrar la sesión falla. */
function fakeServer({ offline = false } = {}) {
  let signedIn = true
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    if (url !== '/api/session') return Response.json([negro])
    if (options?.method === 'DELETE') {
      if (offline) throw new TypeError('Failed to fetch')
      signedIn = false
    }
    return signedIn ? Response.json({ fullName: 'Ana Flores' }) : new Response(null, { status: 204 })
  })
}

/** Lo que la persona responde al diálogo del navegador. */
const answer = (accept: boolean) => vi.spyOn(window, 'confirm').mockReturnValue(accept)

test('Al confirmar que cierro mi sesión, dejo de ver mi nombre y el formulario, y veo "Entrar" y la lista', async () => {
  fakeServer()
  const dialog = answer(true)
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))

  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeVisible()
  expect(screen.getByRole('listitem')).toHaveTextContent('Negro')
  expect(screen.queryByText('Hola, Ana Flores')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Registrar perrito' })).not.toBeInTheDocument()
  expect(dialog).toHaveBeenCalledWith('¿Cerrar tu sesión? Se perderá lo que no hayas registrado.')
})

test('Al cancelar, sigo conectado y conservo lo que estaba escribiendo', async () => {
  fakeServer()
  answer(false)
  const user = userEvent.setup()
  render(<App />)

  await user.type(await screen.findByLabelText('Color'), 'Café')
  await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

  expect(screen.getByText('Hola, Ana Flores')).toBeVisible()
  expect(screen.getByLabelText('Color')).toHaveValue('Café')
})

test('Sin conexión, veo que no se pudo cerrar la sesión y sigo conectado', async () => {
  fakeServer({ offline: true })
  answer(true)
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))

  expect(
    await screen.findByText('No se pudo cerrar la sesión. Revisa tu conexión e inténtalo de nuevo.'),
  ).toBeVisible()
  expect(screen.getByText('Hola, Ana Flores')).toBeVisible()
})
