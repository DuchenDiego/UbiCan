import { useState } from 'react';
import { SessionEnded, type FieldErrors } from './api';

/** El envío de un formulario: evita enviarlo dos veces y guarda los errores por campo o el fallo de conexión. */
export function useSubmit() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(action: () => Promise<FieldErrors>, onDone: () => void, onSessionEnded?: () => void) {
    setSending(true);
    setFailed(false);
    try {
      const found = await action();
      setErrors(found);
      if (Object.keys(found).length === 0) onDone();
    } catch (error) {
      if (error instanceof SessionEnded && onSessionEnded) onSessionEnded();
      else setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return { errors, failed, sending, submit };
}
