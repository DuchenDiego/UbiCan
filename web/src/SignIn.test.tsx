import { render, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'

/** Servidor simulado: solo Ana tiene cuenta, con el celular 71234567 y la contraseña perrito-feliz. */
function fakeServer() {
  let signedIn = false
  const reject = (errors: object) => Response.json({ errors }, { status: 400 })
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    const data = options?.body && JSON.parse(String(options.body))
    if (url === '/api/session' && options?.method === 'POST') {
      if (data.phone !== '71234567' || data.password !== 'perrito-feliz')
        return reject({ password: ['El celular o la contraseña no son correctos'] })
      signedIn = true
    }
    if (url === '/api/session')
      return signedIn ? Response.json({ fullName: 'Ana Flores' }) : new Response(null, { status: 204 })
    if (url === '/api/accounts/code') return new Response(null, { status: 204 })
    if (url === '/api/accounts') return reject({ phone: ['Este celular ya tiene cuenta'] })
    return Response.json([])
  })
}

async function fillAndSignIn(user: UserEvent, password: string) {
  await user.type(screen.getByLabelText('Celular'), '71234567')
  await user.type(screen.getByLabelText('Contraseña'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

test('Al entrar con mis datos correctos, veo mi nombre', async () => {
  fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Entrar' }))
  await fillAndSignIn(user, 'perrito-feliz')

  expect(await screen.findByText('Hola, Ana Flores')).toBeVisible()
  expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
})

test('Si los datos no son correctos, veo el motivo y puedo intentarlo de nuevo', async () => {
  fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Entrar' }))
  await fillAndSignIn(user, 'gatito-feliz')

  expect(await screen.findByText('El celular o la contraseña no son correctos')).toBeVisible()
  expect(screen.queryByText('Hola, Ana Flores')).not.toBeInTheDocument()

  await user.clear(screen.getByLabelText('Contraseña'))
  await user.type(screen.getByLabelText('Contraseña'), 'perrito-feliz')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))

  expect(await screen.findByText('Hola, Ana Flores')).toBeVisible()
})

test('Cuando el registro avisa que mi celular ya tiene cuenta, puedo ir a "Entrar"', async () => {
  fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Crear cuenta' }))
  await user.type(screen.getByLabelText('Celular'), '71234567')
  await user.click(screen.getByRole('button', { name: 'Enviar código' }))
  await user.type(await screen.findByLabelText('Código'), '123456')
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
  expect(await screen.findByText('Este celular ya tiene cuenta')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Entrar' }))

  expect(await screen.findByRole('heading', { name: 'Entra a tu cuenta' })).toBeVisible()
  expect(screen.queryByLabelText('Carnet')).not.toBeInTheDocument()
})
