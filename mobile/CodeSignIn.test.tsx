import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import App from './App';

type User = ReturnType<typeof userEvent.setup>;

/** Servidor simulado: el código correcto siempre es 123456 y solo el 71234567, de Ana, tiene cuenta. */
function fakeServer() {
  const server = { signedIn: false, codesSent: 0 };
  const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body });
  globalThis.fetch = (async (url: string, options?: { body?: string }) => {
    const data = options?.body && JSON.parse(options.body);
    if (url.endsWith('/api/session/code')) {
      server.codesSent++;
      return reply(204);
    }
    if (url.endsWith('/api/session/with-code')) {
      if (data.code !== '123456') return reply(400, { errors: { code: ['El código no es correcto'] } });
      if (data.phone !== '71234567')
        return reply(400, { errors: { phone: ['Este celular todavía no tiene cuenta'] } });
      server.signedIn = true;
      return reply(200, { fullName: 'Ana Flores' });
    }
    if (url.endsWith('/api/session')) return server.signedIn ? reply(200, { fullName: 'Ana Flores' }) : reply(204);
    return reply(200, []);
  }) as unknown as typeof fetch;
  return server;
}

async function askForCode(user: User, phone: string) {
  await user.press(await screen.findByRole('button', { name: 'Entrar' }));
  await user.type(screen.getByLabelText('Celular'), phone);
  await user.press(screen.getByRole('button', { name: 'Entrar con un código' }));
  await user.press(screen.getByRole('button', { name: 'Enviar código' }));
}

test('Al entrar con el código correcto, veo mi nombre', async () => {
  fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await askForCode(user, '71234567');
  await user.type(await screen.findByLabelText('Código'), '123456');
  await user.press(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByText('Hola, Ana Flores')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Código')).toBeNull();
});

test('Con un código incorrecto veo el motivo y puedo pedir otro', async () => {
  const server = fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await askForCode(user, '71234567');
  await user.type(await screen.findByLabelText('Código'), '999999');
  await user.press(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByText('El código no es correcto')).toBeOnTheScreen();
  expect(screen.queryByText('Hola, Ana Flores')).toBeNull();

  await user.press(screen.getByRole('button', { name: 'Enviar otro código' }));

  await waitFor(() => expect(server.codesSent).toBe(2));
  await waitFor(() => expect(screen.queryByText('El código no es correcto')).toBeNull());
  expect(screen.getByLabelText('Código')).toHaveDisplayValue('');
});

test('Si mi celular no tiene cuenta, veo el aviso y puedo ir a "Crear cuenta"', async () => {
  fakeServer();
  const user = userEvent.setup();
  await render(<App />);

  await askForCode(user, '69876543');
  await user.type(await screen.findByLabelText('Código'), '123456');
  await user.press(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByText('Este celular todavía no tiene cuenta')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Crear cuenta' }));

  expect(await screen.findByText('Crea tu cuenta')).toBeOnTheScreen();
  expect(screen.getByLabelText('Carnet')).toBeOnTheScreen();
});
