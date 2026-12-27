import { render, screen, userEvent, within } from '@testing-library/react-native';
import App from './App';

const negro = { id: '1', size: 'small', color: 'Negro', zone: 'Equipetrol', city: 'Santa Cruz' };

/** Servidor simulado: guarda lo que se registra, o lo rechaza si se le indican errores. */
function fakeServer(dogs: object[], errors?: Record<string, string[]>) {
  const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body });
  globalThis.fetch = (async (url: string, options?: { method?: string; body?: string }) => {
    if (url.endsWith('/api/session')) return reply(204);
    if (options?.method !== 'POST') return reply(200, [...dogs]);
    if (errors) return reply(400, { errors });
    dogs.unshift({ id: String(dogs.length + 1), ...JSON.parse(options.body!) });
    return reply(201);
  }) as unknown as typeof fetch;
}

test('Al abrir la app se ven los perritos registrados', async () => {
  fakeServer([negro]);

  await render(<App />);

  const dog = within(await screen.findByTestId('dog'));
  expect(dog.getByText('Negro')).toBeOnTheScreen();
  expect(dog.getByText(/Pequeño/)).toBeOnTheScreen();
  expect(dog.getByText('Equipetrol, Santa Cruz')).toBeOnTheScreen();
});

test('Al registrar un perrito desde el formulario, aparece en la lista', async () => {
  fakeServer([]);
  const user = userEvent.setup();
  await render(<App />);

  await user.press(screen.getByRole('radio', { name: 'Mediano' }));
  await user.type(screen.getByLabelText('Color'), 'Café con blanco');
  await user.press(screen.getByRole('radio', { name: 'Hembra' }));
  await user.type(screen.getByLabelText('Dirección (opcional)'), 'Av. Arce 2345');
  await user.type(screen.getByLabelText('Zona'), 'Sopocachi');
  await user.type(screen.getByLabelText('Ciudad'), 'La Paz');
  await user.press(screen.getByRole('button', { name: 'Registrar perrito' }));

  const dog = within(await screen.findByTestId('dog'));
  expect(dog.getByText('Café con blanco')).toBeOnTheScreen();
  expect(dog.getByText('Mediano · Hembra')).toBeOnTheScreen();
  expect(dog.getByText('Sopocachi, La Paz')).toBeOnTheScreen();
});

test('Si falta un dato obligatorio, se ve cuál falta y no se agrega a la lista', async () => {
  fakeServer([negro], { zone: ['Falta la zona'] });
  const user = userEvent.setup();
  await render(<App />);

  await user.type(screen.getByLabelText('Color'), 'Blanco');
  await user.press(screen.getByRole('button', { name: 'Registrar perrito' }));

  expect(await screen.findByText('Falta la zona')).toBeOnTheScreen();
  expect(screen.getByLabelText('Color')).toHaveDisplayValue('Blanco');
  expect(screen.getAllByTestId('dog')).toHaveLength(1);
});
