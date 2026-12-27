import { render, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'

/** Servidor simulado: el código correcto siempre es 123456. */
function fakeServer({ signedInAs, errors }: { signedInAs?: string; errors?: Record<string, string[]> } = {}) {
  const server = { user: signedInAs, codesSent: 0 }
  const reject = (found: object) => Response.json({ errors: found }, { status: 400 })
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    const data = options?.body && JSON.parse(String(options.body))
    if (url === '/api/session')
      return server.user ? Response.json({ fullName: server.user }) : new Response(null, { status: 204 })
    if (url === '/api/accounts/code') {
      if (errors) return reject(errors)
      server.codesSent++
      return new Response(null, { status: 204 })
    }
    if (url === '/api/accounts') {
      if (data.code !== '123456') return reject({ code: ['El código no es correcto'] })
      server.user = data.fullName
      return Response.json({ fullName: data.fullName }, { status: 201 })
    }
    return Response.json([])
  })
  return server
}

async function fillAndRequestCode(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Crear cuenta' }))
  await user.type(screen.getByLabelText('Carnet'), '1234567-1A')
  await user.type(screen.getByLabelText('Nombre completo'), 'Ana Flores')
  await user.type(screen.getByLabelText('Celular'), '71234567')
  await user.type(screen.getByLabelText('Contraseña'), 'perrito-feliz')
  await user.click(screen.getByRole('button', { name: 'Enviar código' }))
}

test('Al crear mi cuenta con el código correcto, veo mi nombre', async () => {
  fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await fillAndRequestCode(user)
  await user.type(await screen.findByLabelText('Código'), '123456')
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

  expect(await screen.findByText('Hola, Ana Flores')).toBeVisible()
  expect(screen.queryByLabelText('Carnet')).not.toBeInTheDocument()
})

test('Al volver a abrir la página con sesión, veo mi nombre', async () => {
  fakeServer({ signedInAs: 'Ana Flores' })

  render(<App />)

  expect(await screen.findByText('Hola, Ana Flores')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Crear cuenta' })).not.toBeInTheDocument()
})

test('Si hay un dato por corregir, lo veo junto al campo', async () => {
  fakeServer({ errors: { phone: ['Escribe los 8 números del celular'] } })
  const user = userEvent.setup()
  render(<App />)

  await fillAndRequestCode(user)

  expect(await screen.findByText('Escribe los 8 números del celular')).toBeVisible()
  expect(screen.getByLabelText('Celular')).toHaveAccessibleDescription('Escribe los 8 números del celular')
  expect(screen.getByLabelText('Carnet')).toHaveValue('1234567-1A')
  expect(screen.queryByLabelText('Código')).not.toBeInTheDocument()
})

test('Con un código incorrecto veo el motivo y puedo pedir otro', async () => {
  const server = fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await fillAndRequestCode(user)
  await user.type(await screen.findByLabelText('Código'), '999999')
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

  expect(await screen.findByText('El código no es correcto')).toBeVisible()
  expect(screen.queryByText('Hola, Ana Flores')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Enviar otro código' }))

  await vi.waitFor(() => expect(server.codesSent).toBe(2))
  await vi.waitFor(() => expect(screen.queryByText('El código no es correcto')).not.toBeInTheDocument())
  expect(screen.getByLabelText('Código')).toHaveValue('')
})

test('El formulario explica para qué se usa el carnet y que se conserva 6 meses', async () => {
  fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Crear cuenta' }))

  const idCard = screen.getByLabelText('Carnet')
  expect(idCard).toHaveAccessibleDescription(/identificarte si hay un abuso/)
  expect(idCard).toHaveAccessibleDescription(/Si borras tu cuenta, lo guardamos 6 meses/)
})
