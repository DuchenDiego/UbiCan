import { render, screen, userEvent } from '@testing-library/react-native';
import App from './App';

type User = ReturnType<typeof userEvent.setup>;

/** Servidor simulado: solo Ana tiene cuenta, con el celular 71234567 y la contraseña perrito-feliz. */
function fakeServer() {
  let signedIn = false;
  const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body });
  globalThis.fetch = (async (url: string, options?: { method?: string; body?: string }) => {
    const data = options?.body && JSON.parse(options.body);
    if (url.endsWith('/api/session') && options?.method === 'POST') {
      if (data.phone !== '71234567' || data.password !== 'perrito-feliz')
        return reply(400, { errors: { password: ['El celular o la contraseña no son correctos'] } });
      signedIn = true;
    }
    if (url.endsWith('/api/session')) return signedIn ? reply(200, { fullName: 'Ana Flores' }) : reply(204);
    if (url.endsWith('/api/accounts/code')) return reply(204);
    if (url.endsWith('/api/accounts')) return reply(400, { errors: { phone: ['Este celular ya tiene cuenta'] } });
    return reply(200, []);
  }) as unknown as typeof fetch;
}

async function fillAndSignIn(user: User, password: string) {
  await user.type(screen.getByLabelText('Celular'), '71234567');
  await user.type(screen.getByLabelText('Contraseña'), password);
  await user.press(screen.getByRole('button', { name: 'Entrar' }));
}

test('Al entrar con mis datos correctos, veo mi nombre', async () => {
  fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole('button', { name: 'Entrar' }));
  await fillAndSignIn(user, 'perrito-feliz');

  expect(await screen.findByText('Hola, Ana Flores')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Contraseña')).toBeNull();
});

test('Si los datos no son correctos, veo el motivo y puedo intentarlo de nuevo', async () => {
  fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole('button', { name: 'Entrar' }));
  await fillAndSignIn(user, 'gatito-feliz');

  expect(await screen.findByText('El celular o la contraseña no son correctos')).toBeOnTheScreen();
  expect(screen.queryByText('Hola, Ana Flores')).toBeNull();

  await user.clear(screen.getByLabelText('Contraseña'));
  await user.type(screen.getByLabelText('Contraseña'), 'perrito-feliz');
  await user.press(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByText('Hola, Ana Flores')).toBeOnTheScreen();
});

test('Cuando el registro avisa que mi celular ya tiene cuenta, puedo ir a "Entrar"', async () => {
  fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole('button', { name: 'Crear cuenta' }));
  await user.type(screen.getByLabelText('Celular'), '71234567');
  await user.press(screen.getByRole('button', { name: 'Enviar código' }));
  await user.type(await screen.findByLabelText('Código'), '123456');
  await user.press(screen.getByRole('button', { name: 'Crear cuenta' }));
  expect(await screen.findByText('Este celular ya tiene cuenta')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByText('Entra a tu cuenta')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Carnet')).toBeNull();
});
