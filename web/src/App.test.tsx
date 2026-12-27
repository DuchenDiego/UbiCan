import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'

const negro = { id: '1', size: 'small', color: 'Negro', zone: 'Equipetrol', city: 'Santa Cruz' }

type Options = { signedIn?: boolean; errors?: Record<string, string[]> }

/** Servidor simulado: guarda lo que se registra con sesión, o lo rechaza si se le indican errores. */
function fakeServer(dogs: object[], { signedIn = true, errors }: Options = {}) {
  const server = { signedIn }
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    if (url === '/api/session' && options?.method === 'POST') server.signedIn = true
    if (url === '/api/session')
      return server.signedIn ? Response.json({ fullName: 'Ana Flores' }) : new Response(null, { status: 204 })
    if (options?.method !== 'POST') return Response.json(dogs)
    if (!server.signedIn) return new Response(null, { status: 401 })
    if (errors) return Response.json({ errors }, { status: 400 })
    dogs.unshift({ id: String(dogs.length + 1), ...JSON.parse(String(options.body)) })
    return new Response(null, { status: 201 })
  })
  return server
}

test('Al abrir la página se ven los perritos registrados', async () => {
  fakeServer([negro])

  render(<App />)

  const dog = await screen.findByRole('listitem')
  expect(dog).toHaveTextContent('Negro')
  expect(dog).toHaveTextContent('Pequeño')
  expect(dog).toHaveTextContent('Equipetrol, Santa Cruz')
})

test('Al registrar un perrito desde el formulario, aparece en la lista', async () => {
  fakeServer([])
  const user = userEvent.setup()
  render(<App />)

  await user.selectOptions(await screen.findByLabelText('Tamaño'), 'Mediano')
  await user.type(screen.getByLabelText('Color'), 'Café con blanco')
  await user.selectOptions(screen.getByLabelText('Sexo (opcional)'), 'Hembra')
  await user.type(screen.getByLabelText('Dirección (opcional)'), 'Av. Arce 2345')
  await user.type(screen.getByLabelText('Zona'), 'Sopocachi')
  await user.type(screen.getByLabelText('Ciudad'), 'La Paz')
  await user.click(screen.getByRole('button', { name: 'Registrar perrito' }))

  const dog = await screen.findByRole('listitem')
  expect(within(dog).getByRole('heading')).toHaveTextContent('Café con blanco')
  expect(dog).toHaveTextContent('Mediano')
  expect(dog).toHaveTextContent('Hembra')
  expect(dog).toHaveTextContent('Sopocachi, La Paz')
})

test('Si falta un dato obligatorio, se ve cuál falta y no se agrega a la lista', async () => {
  fakeServer([negro], { errors: { zone: ['Falta la zona'] } })
  const user = userEvent.setup()
  render(<App />)

  await user.type(await screen.findByLabelText('Color'), 'Blanco')
  await user.click(screen.getByRole('button', { name: 'Registrar perrito' }))

  expect(await screen.findByText('Falta la zona')).toBeVisible()
  expect(screen.getByLabelText('Zona')).toHaveAccessibleDescription('Falta la zona')
  expect(screen.getByLabelText('Color')).toHaveValue('Blanco')
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
})

test('Sin sesión veo la lista y el aviso para entrar o crear cuenta, en lugar del formulario', async () => {
  fakeServer([negro], { signedIn: false })

  render(<App />)

  expect(await screen.findByText('Para registrar un perrito, entra o crea tu cuenta.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeVisible()
  expect(await screen.findByRole('listitem')).toHaveTextContent('Negro')
  expect(screen.queryByRole('button', { name: 'Registrar perrito' })).not.toBeInTheDocument()
})

async function registerNegro(user: UserEvent) {
  await user.selectOptions(await screen.findByLabelText('Tamaño'), 'Pequeño')
  await user.type(screen.getByLabelText('Color'), 'Negro')
  await user.type(screen.getByLabelText('Zona'), 'Equipetrol')
  await user.type(screen.getByLabelText('Ciudad'), 'Santa Cruz')
  await user.click(screen.getByRole('button', { name: 'Registrar perrito' }))
}

test('Después de entrar, veo el formulario y puedo registrar un perrito', async () => {
  fakeServer([], { signedIn: false })
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Entrar' }))
  await user.type(screen.getByLabelText('Celular'), '71234567')
  await user.type(screen.getByLabelText('Contraseña'), 'perrito-feliz')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  await registerNegro(user)

  expect(await screen.findByRole('listitem')).toHaveTextContent('Negro')
  expect(screen.queryByText(/entra o crea tu cuenta/)).not.toBeInTheDocument()
})

test('Si mi sesión terminó al enviar, veo el aviso y el perrito no aparece en la lista', async () => {
  const server = fakeServer([])
  const user = userEvent.setup()
  render(<App />)
  await screen.findByLabelText('Tamaño')

  server.signedIn = false
  await registerNegro(user)

  expect(await screen.findByText('Tu sesión terminó. Entra otra vez para registrar.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Registrar perrito' })).not.toBeInTheDocument()
  expect(screen.queryByText('Hola, Ana Flores')).not.toBeInTheDocument()
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
})
