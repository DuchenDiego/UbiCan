# UbiCan

Registro de perritos vistos en la calle, para ayudar a sus dueños a encontrarlos.

Requisitos: .NET 10, Node 24 y Docker.

## Arrancar

Cada bloque en su propia terminal, desde la raíz del repositorio.

```bash
docker compose up -d                          # base de datos
dotnet run --project server/UbiCan.Api --launch-profile http  # servidor, en http://localhost:5122
```

```bash
cd web && npm install && npm run dev          # web, en http://localhost:5173
```

```bash
cd mobile && npm install && npm run android   # móvil, en el emulador de Android
```

El servidor crea y actualiza las tablas al arrancar.

Para crear una cuenta en desarrollo, el código no llega al celular: aparece en la terminal del servidor
como `Código para 71234567: 123456`.

### En un teléfono real

El teléfono y la computadora deben estar en la misma red. Arranca el servidor con
`dotnet run --project server/UbiCan.Api --launch-profile http --urls http://0.0.0.0:5122`
y crea `mobile/.env.local` con la IP de tu computadora:

```
EXPO_PUBLIC_API_URL=http://192.168.1.50:5122
```

## Tests

```bash
dotnet test server       # necesita Docker: usa un PostgreSQL real
cd web && npm test
cd mobile && npm test
```
