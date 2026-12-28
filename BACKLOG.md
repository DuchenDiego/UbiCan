# Backlog del MVP

El contexto, el stack y las decisiones caras están en `CLAUDE.md`.

1. ✅ Definición del stack: .NET, PostgreSQL, React y React Native.
2. Registrar un perrito y verlo en la lista, dividida en:
   - ✅ **2a.** Como persona que ve un perrito en la calle, quiero registrarlo desde la web y verlo en la lista de extravíos, para que otros sepan que fue visto.
   - ✅ **2b.** Como persona que ve un perrito en la calle, quiero hacer lo mismo desde el móvil, para registrarlo ahí donde lo encuentro. Requires: #2a
3. Cuentas de usuario, dividida en:
   - ✅ **3a.** Como persona nueva, quiero crear mi cuenta con carnet, nombre completo, contraseña, celular verificado con un código y email opcional, para poder participar con una identidad confiable. Requires: #2
   - ✅ **3b.** Como persona con cuenta, quiero volver a entrar con mi celular y contraseña, para usar UbiCan sin registrarme otra vez. Requires: #3a
   - ✅ **3c.** Como dueño, quiero que solo personas con cuenta puedan registrar perritos, para confiar en los avistamientos. Requires: #3b
   - **3d.** Como persona nueva, quiero recibir el código en mi celular real, para poder registrarme desde cualquier lugar. Requires: #3a
   - ✅ **3e.** Como persona con cuenta, quiero entrar con un código enviado a mi celular, para poder usar UbiCan aunque haya olvidado mi contraseña. Requires: #3b
   - ✅ **3f.** Como persona con cuenta, quiero cerrar mi sesión, para que nadie más use mi cuenta en ese dispositivo. Requires: #3b
   - **3g.** Como persona con cuenta, quiero cerrar mi sesión en todos mis dispositivos, para proteger mi cuenta si pierdo el celular. Requires: #3f
   - **3h.** Como persona con cuenta, quiero que se limite cuántos códigos se pueden pedir para mi celular, para que nadie adivine uno ni me llene de mensajes. Va antes de la 3d. Requires: #3e
   - **3i.** Como persona con cuenta, quiero cambiar mi contraseña, para volver a usarla si la olvidé. Requires: #3e
4. Como persona que ve un perrito, quiero agregar una foto al registro, para que sea más fácil reconocerlo. Requires: #2
5. Como persona que ve un perrito, quiero que el registro guarde mi ubicación actual, para indicar el punto exacto donde lo vi. Requires: #2
6. Como dueño, quiero publicar que mi mascota se perdió, para que otros sumen avistamientos. Requires: #3
7. Como persona que ve un perrito ya registrado, quiero elegirlo de los extravíos existentes y agregar solo la nueva ubicación, para aportar sin repetir todos los datos. Requires: #5
8. Como dueño, quiero ver en un mapa la ruta formada por los avistamientos de mi mascota, para saber dónde buscarla. Requires: #6, #7
9. Como dueño, quiero reclamar una ficha creada por otra persona enviando fotos o señas particulares, para demostrar que es mi mascota. Requires: #3
10. Como creador de una ficha, quiero aceptar o rechazar un reclamo, para que solo el verdadero dueño vea la ruta. Requires: #9
11. Como dueño, quiero intercambiar mensajes con quienes vieron a mi mascota, para coordinar sin mostrar nuestros números. Requires: #7
12. Como dueño, quiero marcar a mi mascota como encontrada y elegir los registros que me ayudaron, para cerrar la búsqueda y reconocer a quienes colaboraron. Requires: #8
13. Como colaborador, quiero ganar puntos por cada registro, y más cuando el dueño elige el mío, para sentirme motivado a ayudar. Requires: #12
14. Como dueño, quiero que cada persona tenga un límite diario de registros, para poder confiar en los avistamientos. Requires: #3
15. Como persona con cuenta, quiero reportar un registro falso o abusivo, para que se pueda actuar contra quien lo hizo. Requires: #3

## Preguntas abiertas

- ¿Qué pasa si el creador de la ficha no responde a un reclamo? (#10)
- ¿Qué se hace con dos fichas del mismo perrito? (#6, #7)
- ¿Cuántos registros por día se permiten? (#14)
- ¿Los puntos sirven para algo o solo se muestran? (#13)
- ¿Quién revisa los reportes y qué puede hacer: ocultar el registro, bloquear la cuenta? (#15)
- ¿Qué proveedor envía los códigos? (#3d)
