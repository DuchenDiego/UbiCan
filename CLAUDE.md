# UbiCan

App móvil y web para que la gente en Bolivia registre perritos vistos en la calle. Los avistamientos sucesivos forman una ruta en el mapa que ayuda al dueño a encontrar a su mascota. Primeros usuarios: un grupo conocido.

## Stack

| Parte | Carpeta | Tecnología | Tests |
|---|---|---|---|
| Servidor | `server/` | .NET 10 (LTS) | xUnit, contra un PostgreSQL real |
| Base de datos | — | PostgreSQL 18 en Docker | — |
| Web | `web/` | React + TypeScript + Vite, sobre Node 24 (LTS) | Vitest |
| Móvil | `mobile/` | React Native + Expo + TypeScript | Jest |

- Un solo repositorio. Cada carpeta se crea en la primera historia que la necesita.
- Móvil: solo Android por el momento.

## Decisiones caras de cambiar

- **Identidad:** carnet y celular verificado obligatorios; email opcional. No se comprueba que el carnet sea auténtico.
- **Carnet:** es un dato sensible, guardado para identificar a alguien si hay un abuso. Nunca se muestra en la app ni lo devuelve el servidor. Si se borra la cuenta, se conserva 6 meses y después se elimina; hay que avisarlo al registrarse.
- **Acceso:** con contraseña (obligatoria, mínimo 8 caracteres) o con un código al celular. El código sirve también para quien olvidó la contraseña. 5 fallos seguidos de contraseña bloquean el celular 15 minutos, tenga cuenta o no.
- **Sesión:** cookie de 30 días, igual en web y móvil, que el código de la página no puede leer.
- **Cuentas existentes:** solo se avisa que un carnet o celular ya tiene cuenta después de un código correcto, para no revelar quién usa UbiCan.
- **Registrar:** exige tener cuenta; ver la lista, no. Cada avistamiento guarda quién lo hizo y nunca se muestra.
- **Ficha y avistamientos separados:** una ficha por perrito, con muchos avistamientos de distintas personas.
- **Privacidad de la ruta:** solo la ve el dueño; los demás ven la zona aproximada.
- **Quién es el dueño:** quien publicó el extravío, o quien reclama con pruebas y es aceptado por el creador de la ficha.
- **Mismas funciones en web y móvil:** cada historia se entrega en ambas.
