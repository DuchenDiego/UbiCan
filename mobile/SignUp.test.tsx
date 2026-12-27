import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import App from './App';

type User = ReturnType<typeof userEvent.setup>;

/** Servidor simulado: el código correcto siempre es 123456. */
function fakeServer({ signedInAs, errors }: { signedInAs?: string; errors?: Record<string, string[]> } = {}) {
  const server = { user: signedInAs, codesSent: 0 };
  const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body });
  globalThis.fetch = (async (url: string, options?: { body?: string }) => {
    const data = options?.body && JSON.parse(options.body);
    if (url.endsWith('/api/session')) return server.user ? reply(200, { fullName: server.user }) : reply(204);
    if (url.endsWith('/api/accounts/code')) {
      if (errors) return reply(400, { errors });
      server.codesSent++;
      return reply(204);
    }
    if (url.endsWith('/api/accounts')) {
      if (data.code !== '123456') return reply(400, { errors: { code: ['El código no es correcto'] } });
      server.user = data.fullName;
      return reply(201, { fullName: data.fullName });
    }
    return reply(200, []);
  }) as unknown as typeof fetch;
  return server;
}

async function fillAndRequestCode(user: User) {
  await user.press(await screen.findByRole('button', { name: 'Crear cuenta' }));
  await user.type(screen.getByLabelText('Carnet'), '1234567-1A');
  await user.type(screen.getByLabelText('Nombre completo'), 'Ana Flores');
  await user.type(screen.getByLabelText('Celular'), '71234567');
  await user.type(screen.getByLabelText('Contraseña'), 'perrito-feliz');
  await user.press(screen.getByRole('button', { name: 'Enviar código' }));
}

test('Al crear mi cuenta con el código correcto, veo mi nombre', async () => {
  fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await fillAndRequestCode(user);
  await user.type(await screen.findByLabelText('Código'), '123456');
  await user.press(screen.getByRole('button', { name: 'Crear cuenta' }));

  expect(await screen.findByText('Hola, Ana Flores')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Carnet')).toBeNull();
});

test('Al volver a abrir la app con sesión, veo mi nombre', async () => {
  fakeServer({ signedInAs: 'Ana Flores' });

  await render(<App />);

  expect(await screen.findByText('Hola, Ana Flores')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Crear cuenta' })).toBeNull();
});

test('Si hay un dato por corregir, lo veo junto al campo', async () => {
  fakeServer({ errors: { phone: ['Escribe los 8 números del celular'] } });
  const user = userEvent.setup();
  await render(<App />);

  await fillAndRequestCode(user);

  expect(await screen.findByText('Escribe los 8 números del celular')).toBeOnTheScreen();
  expect(screen.getByLabelText('Carnet')).toHaveDisplayValue('1234567-1A');
  expect(screen.queryByLabelText('Código')).toBeNull();
});

test('Con un código incorrecto veo el motivo y puedo pedir otro', async () => {
  const server = fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await fillAndRequestCode(user);
  await user.type(await screen.findByLabelText('Código'), '999999');
  await user.press(screen.getByRole('button', { name: 'Crear cuenta' }));

  expect(await screen.findByText('El código no es correcto')).toBeOnTheScreen();
  expect(screen.queryByText('Hola, Ana Flores')).toBeNull();

  await user.press(screen.getByRole('button', { name: 'Enviar otro código' }));

  await waitFor(() => expect(server.codesSent).toBe(2));
  await waitFor(() => expect(screen.queryByText('El código no es correcto')).toBeNull());
  expect(screen.getByLabelText('Código')).toHaveDisplayValue('');
});

test('El formulario explica para qué se usa el carnet y que se conserva 6 meses', async () => {
  fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole('button', { name: 'Crear cuenta' }));

  expect(screen.getByText(/identificarte si hay un abuso/)).toBeOnTheScreen();
  expect(screen.getByText(/Si borras tu cuenta, lo guardamos 6 meses/)).toBeOnTheScreen();
});
