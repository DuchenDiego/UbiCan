import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// jsdom no sabe desplazar la página. Los navegadores actuales devuelven una promesa.
window.scrollTo = () => Promise.resolve()
