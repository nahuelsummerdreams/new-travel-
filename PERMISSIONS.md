# Roles y permisos

Sin perfil activo no se ve ni se modifica nada. Nadie puede cambiar su propio rol.

| Acción | Socio | Recepción | Público |
|---|:-:|:-:|:-:|
| Ver pasajeros, salidas, reservas, cronogramas, documentos | ✓ | ✓ | |
| Registrar pasajeros y editar datos de contacto | ✓ | ✓ | |
| Modificar nombre, apellido o DNI; archivar pasajeros | ✓ | | |
| Crear reservas a precio de lista, registrar pagos | ✓ | ✓ | |
| Cambiar precio acordado o estado de reserva | ✓ | | |
| Anular pagos | ✓ | | |
| Eliminar pagos | nadie | nadie | |
| Paquetes, salidas, cronogramas, publicación | ✓ | | |
| Cargar documentos | ✓ | ✓ | |
| Inscribir un pasajero con su habitación; armar plan de cuotas | ✓ | ✓ | |
| Crear, editar o reorganizar habitaciones; eliminar documentos | ✓ | | |
| Caja: ver y registrar movimientos | ✓ | | |
| Consulta rápida; anotar y seguir interesados; ver sus propios cobros del día | ✓ | ✓ | |
| Totales financieros del panel | ✓ | | |
| Usuarios, configuración, auditoría | ✓ | | |
| Ver paquetes y salidas publicados | ✓ | ✓ | ✓ |

**Límite a saber:** recepción ve precios y saldos de cada reserva (los necesita para cobrar). No recibe totales
en el panel, pero con acceso técnico podría sumar esas filas. Si debe evitarse, hay que restringir la consulta
a una reserva por vez mediante funciones.

Aplicación: RLS y permisos en PostgreSQL → verificación en el servidor → menú de la interfaz.
