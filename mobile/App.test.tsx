import { render, screen, userEvent, within } from '@testing-library/react-native';
import App from './App';

type User = ReturnType<typeof userEvent.setup>;

const negro = { id: '1', size: 'small', color: 'Negro', zone: 'Equipetrol', city: 'Santa Cruz' };

type Options = { signedIn?: boolean; errors?: Record<string, string[]> };

/** Servidor simulado: guarda lo que se registra con sesión, o lo rechaza si se le indican errores. */
function fakeServer(dogs: object[], { signedIn = true, errors }: Options = {}) {
  const server = { signedIn };
  const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body });
  globalThis.fetch = (async (url: string, options?: { method?: string; body?: string }) => {
    if (url.endsWith('/api/session') && options?.method === 'POST') server.signedIn = true;
    if (url.endsWith('/api/session')) return server.signedIn ? reply(200, { fullName: 'Ana Flores' }) : reply(204);
    if (options?.method !== 'POST') return reply(200, [...dogs]);
    if (!server.signedIn) return reply(401);
    if (errors) return reply(400, { errors });
    dogs.unshift({ id: String(dogs.length + 1), ...JSON.parse(options.body!) });
    return reply(201);
  }) as unknown as typeof fetch;
  return server;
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

  await user.press(await screen.findByRole('radio', { name: 'Mediano' }));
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
  fakeServer([negro], { errors: { zone: ['Falta la zona'] } });
  const user = userEvent.setup();
  await render(<App />);

  await user.type(await screen.findByLabelText('Color'), 'Blanco');
  await user.press(screen.getByRole('button', { name: 'Registrar perrito' }));

  expect(await screen.findByText('Falta la zona')).toBeOnTheScreen();
  expect(screen.getByLabelText('Color')).toHaveDisplayValue('Blanco');
  expect(screen.getAllByTestId('dog')).toHaveLength(1);
});

test('Sin sesión veo la lista y el aviso para entrar o crear cuenta, en lugar del formulario', async () => {
  fakeServer([negro], { signedIn: false });

  await render(<App />);

  expect(await screen.findByText('Para registrar un perrito, entra o crea tu cuenta.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeOnTheScreen();
  expect(within(await screen.findByTestId('dog')).getByText('Negro')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Registrar perrito' })).toBeNull();
});

async function registerNegro(user: User) {
  await user.press(await screen.findByRole('radio', { name: 'Pequeño' }));
  await user.type(screen.getByLabelText('Color'), 'Negro');
  await user.type(screen.getByLabelText('Zona'), 'Equipetrol');
  await user.type(screen.getByLabelText('Ciudad'), 'Santa Cruz');
  await user.press(screen.getByRole('button', { name: 'Registrar perrito' }));
}

test('Después de entrar, veo el formulario y puedo registrar un perrito', async () => {
  fakeServer([], { signedIn: false });
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole('button', { name: 'Entrar' }));
  await user.type(screen.getByLabelText('Celular'), '71234567');
  await user.type(screen.getByLabelText('Contraseña'), 'perrito-feliz');
  await user.press(screen.getByRole('button', { name: 'Entrar' }));
  await registerNegro(user);

  expect(within(await screen.findByTestId('dog')).getByText('Negro')).toBeOnTheScreen();
  expect(screen.queryByText(/entra o crea tu cuenta/)).toBeNull();
});

test('Si mi sesión terminó al enviar, veo el aviso y el perrito no aparece en la lista', async () => {
  const server = fakeServer([]);
  const user = userEvent.setup();
  await render(<App />);
  await screen.findByRole('radio', { name: 'Pequeño' });

  server.signedIn = false;
  await registerNegro(user);

  expect(await screen.findByText('Tu sesión terminó. Entra otra vez para registrar.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Registrar perrito' })).toBeNull();
  expect(screen.queryByText('Hola, Ana Flores')).toBeNull();
  expect(screen.queryByTestId('dog')).toBeNull();
});
