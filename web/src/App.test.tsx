import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'

const negro = { id: '1', size: 'small', color: 'Negro', zone: 'Equipetrol', city: 'Santa Cruz' }

/** Servidor simulado: guarda lo que se registra, o lo rechaza si se le indican errores. */
function fakeServer(dogs: object[], errors?: Record<string, string[]>) {
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    if (url === '/api/session') return new Response(null, { status: 204 })
    if (options?.method !== 'POST') return Response.json(dogs)
    if (errors) return Response.json({ errors }, { status: 400 })
    dogs.unshift({ id: String(dogs.length + 1), ...JSON.parse(String(options.body)) })
    return new Response(null, { status: 201 })
  })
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

  await user.selectOptions(screen.getByLabelText('Tamaño'), 'Mediano')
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
  fakeServer([negro], { zone: ['Falta la zona'] })
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByLabelText('Color'), 'Blanco')
  await user.click(screen.getByRole('button', { name: 'Registrar perrito' }))

  expect(await screen.findByText('Falta la zona')).toBeVisible()
  expect(screen.getByLabelText('Zona')).toHaveAccessibleDescription('Falta la zona')
  expect(screen.getByLabelText('Color')).toHaveValue('Blanco')
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
})
