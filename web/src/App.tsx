import { useEffect, useState } from 'react'
import { getSession, signOut, type User } from './account'
import DogForm from './DogForm'
import DogList from './DogList'
import { getDogs, type Dog } from './dogs'
import SignIn from './SignIn'
import SignUp from './SignUp'

export default function App() {
  const [user, setUser] = useState<User | null>()
  const [page, setPage] = useState<'home' | 'sign-up' | 'sign-in'>('home')
  const [signOutFailed, setSignOutFailed] = useState(false)
  const [sessionEnded, setSessionEnded] = useState(false)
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

  // Cada pantalla empieza desde arriba, igual que el aviso de sesión terminada.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page, sessionEnded])

  useEffect(() => {
    void loadSession()
    void loadDogs()
  }, [])

  async function finishSigningIn() {
    await loadSession()
    setSessionEnded(false)
    setSignOutFailed(false)
    setPage('home')
  }

  async function confirmSignOut() {
    if (!window.confirm('¿Cerrar tu sesión? Se perderá lo que no hayas registrado.')) return
    setSignOutFailed(false)
    try {
      await signOut()
      setUser(null)
    } catch {
      setSignOutFailed(true)
    }
  }

  function endSession() {
    setUser(null)
    setSessionEnded(true)
  }

  return (
    <main>
      <header>
        <h1>UbiCan</h1>
        {user && (
          <div className="actions">
            <p>Hola, {user.fullName}</p>
            <button className="secondary" onClick={confirmSignOut}>
              Cerrar sesión
            </button>
          </div>
        )}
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
      {user && signOutFailed && (
        <p role="alert">No se pudo cerrar la sesión. Revisa tu conexión e inténtalo de nuevo.</p>
      )}
      {page === 'sign-in' && (
        <section>
          <h2>Entra a tu cuenta</h2>
          <SignIn onSignedIn={finishSigningIn} />
          <p className="switch">
            ¿No tienes cuenta?
            <button className="secondary" onClick={() => setPage('sign-up')}>
              Crear cuenta
            </button>
          </p>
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
            {user && <DogForm onRegistered={loadDogs} onSessionEnded={endSession} />}
            {user === null && !sessionEnded && <p>Para registrar un perrito, entra o crea tu cuenta.</p>}
            {user === null && sessionEnded && (
              <p role="alert">Tu sesión terminó. Entra otra vez para registrar.</p>
            )}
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
