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

- **Identidad:** carnet y celular verificado obligatorios; email opcional. El carnet es un dato sensible: falta decidir quién lo ve y cuánto tiempo se guarda.
- **Ficha y avistamientos separados:** una ficha por perrito, con muchos avistamientos de distintas personas.
- **Privacidad de la ruta:** solo la ve el dueño; los demás ven la zona aproximada.
- **Quién es el dueño:** quien publicó el extravío, o quien reclama con pruebas y es aceptado por el creador de la ficha.
- **Mismas funciones en web y móvil:** cada historia se entrega en ambas.
