import { useEffect, useState } from 'react'
import { getSession, type User } from './account'
import DogForm from './DogForm'
import DogList from './DogList'
import { getDogs, type Dog } from './dogs'
import SignIn from './SignIn'
import SignUp from './SignUp'

export default function App() {
  const [user, setUser] = useState<User | null>()
  const [page, setPage] = useState<'home' | 'sign-up' | 'sign-in'>('home')
  const [dogs, setDogs] = useState<Dog[]>()
  const [failed, setFailed] = useState(false)

  async function loadSession() {
    try {
      setUser(await getSession())
    } catch {
      setUser(null)
    }
  }

  async function loadDogs() {
    try {
      setDogs(await getDogs())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  // Cada pantalla empieza desde arriba.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  useEffect(() => {
    void loadSession()
    void loadDogs()
  }, [])

  async function finishSigningIn() {
    await loadSession()
    setPage('home')
  }

  return (
    <main>
      <header>
        <h1>UbiCan</h1>
        {user && <p>Hola, {user.fullName}</p>}
        {user === null && page === 'home' && (
          <div className="actions">
            <button onClick={() => setPage('sign-in')}>Entrar</button>
            <button className="secondary" onClick={() => setPage('sign-up')}>
              Crear cuenta
            </button>
          </div>
        )}
        {page !== 'home' && (
          <button className="secondary" onClick={() => setPage('home')}>
            Volver
          </button>
        )}
      </header>
      {page === 'sign-in' && (
        <section>
          <h2>Entra a tu cuenta</h2>
          <SignIn onSignedIn={finishSigningIn} />
        </section>
      )}
      {page === 'sign-up' && (
        <section>
          <h2>Crea tu cuenta</h2>
          <SignUp onCreated={finishSigningIn} />
          <p className="switch">
            ¿Ya tienes cuenta?
            <button className="secondary" onClick={() => setPage('sign-in')}>
              Entrar
            </button>
          </p>
        </section>
      )}
      {page === 'home' && (
        <>
          <section>
            <h2>¿Viste un perrito en la calle?</h2>
            <DogForm onRegistered={loadDogs} />
          </section>
          <section>
            <h2>Extravíos</h2>
            {failed && <p role="alert">No se pudo cargar la lista. Revisa tu conexión y vuelve a abrir la página.</p>}
            {!dogs && !failed && <p>Cargando…</p>}
            {dogs && <DogList dogs={dogs} />}
          </section>
        </>
      )}
    </main>
  )
}
