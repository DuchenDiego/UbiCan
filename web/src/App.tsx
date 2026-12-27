import { useEffect, useState } from 'react'
import { getSession, type User } from './account'
import DogForm from './DogForm'
import DogList from './DogList'
import { getDogs, type Dog } from './dogs'
import SignUp from './SignUp'

export default function App() {
  const [user, setUser] = useState<User | null>()
  const [signingUp, setSigningUp] = useState(false)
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
  }, [signingUp])

  useEffect(() => {
    void loadSession()
    void loadDogs()
  }, [])

  async function finishSignUp() {
    await loadSession()
    setSigningUp(false)
  }

  return (
    <main>
      <header>
        <h1>UbiCan</h1>
        {user && <p>Hola, {user.fullName}</p>}
        {user === null && !signingUp && <button onClick={() => setSigningUp(true)}>Crear cuenta</button>}
        {signingUp && (
          <button className="secondary" onClick={() => setSigningUp(false)}>
            Volver
          </button>
        )}
      </header>
      {signingUp ? (
        <section>
          <h2>Crea tu cuenta</h2>
          <SignUp onCreated={finishSignUp} />
        </section>
      ) : (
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
