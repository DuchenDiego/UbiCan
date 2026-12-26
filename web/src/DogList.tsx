import { sexes, sizes, type Dog } from './dogs'

export default function DogList({ dogs }: { dogs: Dog[] }) {
  if (dogs.length === 0) return <p>Todavía no hay perritos registrados.</p>

  return (
    <ul className="dogs">
      {dogs.map((dog) => (
        <li key={dog.id}>
          <h3>{dog.color}</h3>
          <p className="place">
            {dog.zone}, {dog.city}
          </p>
          <p>
            {[sizes[dog.size], dog.breed, dog.sex && sexes[dog.sex], dog.collar && `Collar: ${dog.collar}`]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {dog.description && <p>{dog.description}</p>}
        </li>
      ))}
    </ul>
  )
}
