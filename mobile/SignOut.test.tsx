import { render, screen, userEvent, within } from '@testing-library/react-native';
import { Alert } from 'react-native';
import App from './App';

const negro = { id: '1', size: 'small', color: 'Negro', zone: 'Equipetrol', city: 'Santa Cruz' };

/** Servidor simulado: Ana ya está conectada. Sin conexión, cerrar la sesión falla. */
function fakeServer({ offline = false } = {}) {
  let signedIn = true;
  const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body });
  globalThis.fetch = (async (url: string, options?: { method?: string }) => {
    if (!url.endsWith('/api/session')) return reply(200, [negro]);
    if (options?.method === 'DELETE') {
      if (offline) throw new TypeError('Network request failed');
      signedIn = false;
    }
    return signedIn ? reply(200, { fullName: 'Ana Flores' }) : reply(204);
  }) as unknown as typeof fetch;
}

/** El botón que la persona toca en el diálogo de Android. */
const answer = (button: string) =>
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
    const chosen = buttons?.find(({ text }) => text === button);
    if (!chosen) throw new Error(`El diálogo no tiene el botón ${button}`);
    chosen.onPress?.();
  });

test('Al confirmar que cierro mi sesión, dejo de ver mi nombre y el formulario, y veo "Entrar" y la lista', async () => {
  fakeServer();
  const dialog = answer('Cerrar sesión');
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole('button', { name: 'Cerrar sesión' }));

  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeOnTheScreen();
  expect(within(screen.getByTestId('dog')).getByText('Negro')).toBeOnTheScreen();
  expect(screen.queryByText('Hola, Ana Flores')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Registrar perrito' })).toBeNull();
  expect(dialog).toHaveBeenCalledWith('¿Cerrar tu sesión?', 'Se perderá lo que no hayas registrado.', expect.anything());
});

test('Al cancelar, sigo conectado y conservo lo que estaba escribiendo', async () => {
  fakeServer();
  answer('Cancelar');
  const user = userEvent.setup();
  await render(<App />);

  await user.type(await screen.findByLabelText('Color'), 'Café');
  await user.press(screen.getByRole('button', { name: 'Cerrar sesión' }));

  expect(screen.getByText('Hola, Ana Flores')).toBeOnTheScreen();
  expect(screen.getByLabelText('Color')).toHaveDisplayValue('Café');
});

test('Sin conexión, veo que no se pudo cerrar la sesión y sigo conectado', async () => {
  fakeServer({ offline: true });
  answer('Cerrar sesión');
  const user = userEvent.setup();
  await render(<App />);

  await user.press(await screen.findByRole('button', { name: 'Cerrar sesión' }));

  expect(
    await screen.findByText('No se pudo cerrar la sesión. Revisa tu conexión e inténtalo de nuevo.'),
  ).toBeOnTheScreen();
  expect(screen.getByText('Hola, Ana Flores')).toBeOnTheScreen();
});
