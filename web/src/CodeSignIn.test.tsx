import { render, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'

/** Servidor simulado: el código correcto siempre es 123456 y solo el 71234567, de Ana, tiene cuenta. */
function fakeServer() {
  const server = { signedIn: false, codesSent: 0 }
  const reject = (errors: object) => Response.json({ errors }, { status: 400 })
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    const data = options?.body && JSON.parse(String(options.body))
    if (url === '/api/session/code') {
      server.codesSent++
      return new Response(null, { status: 204 })
    }
    if (url === '/api/session/with-code') {
      if (data.code !== '123456') return reject({ code: ['El código no es correcto'] })
      if (data.phone !== '71234567') return reject({ phone: ['Este celular todavía no tiene cuenta'] })
      server.signedIn = true
      return Response.json({ fullName: 'Ana Flores' })
    }
    if (url === '/api/session')
      return server.signedIn ? Response.json({ fullName: 'Ana Flores' }) : new Response(null, { status: 204 })
    return Response.json([])
  })
  return server
}

async function askForCode(user: UserEvent, phone: string) {
  await user.click(await screen.findByRole('button', { name: 'Entrar' }))
  await user.type(screen.getByLabelText('Celular'), phone)
  await user.click(screen.getByRole('button', { name: 'Entrar con un código' }))
  await user.click(screen.getByRole('button', { name: 'Enviar código' }))
}

test('Al entrar con el código correcto, veo mi nombre', async () => {
  fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await askForCode(user, '71234567')
  await user.type(await screen.findByLabelText('Código'), '123456')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))

  expect(await screen.findByText('Hola, Ana Flores')).toBeVisible()
  expect(screen.queryByLabelText('Código')).not.toBeInTheDocument()
})

test('Con un código incorrecto veo el motivo y puedo pedir otro', async () => {
  const server = fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await askForCode(user, '71234567')
  await user.type(await screen.findByLabelText('Código'), '999999')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))

  expect(await screen.findByText('El código no es correcto')).toBeVisible()
  expect(screen.queryByText('Hola, Ana Flores')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Enviar otro código' }))

  await vi.waitFor(() => expect(server.codesSent).toBe(2))
  await vi.waitFor(() => expect(screen.queryByText('El código no es correcto')).not.toBeInTheDocument())
  expect(screen.getByLabelText('Código')).toHaveValue('')
})

test('Si mi celular no tiene cuenta, veo el aviso y puedo ir a "Crear cuenta"', async () => {
  fakeServer()
  const user = userEvent.setup()
  render(<App />)

  await askForCode(user, '69876543')
  await user.type(await screen.findByLabelText('Código'), '123456')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByText('Este celular todavía no tiene cuenta')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

  expect(await screen.findByRole('heading', { name: 'Crea tu cuenta' })).toBeVisible()
  expect(screen.getByLabelText('Carnet')).toBeVisible()
})
