import { useEffect, useState } from 'react'
import DogForm from './DogForm'
import DogList from './DogList'
import { getDogs, type Dog } from './dogs'

export default function App() {
  const [dogs, setDogs] = useState<Dog[]>()
  const [failed, setFailed] = useState(false)

  async function loadDogs() {
    try {
      setDogs(await getDogs())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => {
    void loadDogs()
  }, [])

  return (
    <main>
      <h1>UbiCan</h1>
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
    </main>
  )
}
