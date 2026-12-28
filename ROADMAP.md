# Plan por fases

Una fase se cierra cuando sus funciones principales están probadas.

- [ ] **1. Fundamentos** — Next.js, Supabase, identidad, ingreso, usuarios, roles, base con RLS.
      Probado en local; ingreso del primer socio confirmado en la nube. *Falta:* clave de servicio en Vercel,
      resto de los usuarios y publicación en producción.
- [ ] **2. Operaciones** — ~~pasajeros, paquetes, salidas, reservas, pagos y comprobante~~ (listos; fotos en Fase 5).
      *Falta:* agregar o quitar pasajeros de una reserva ya creada y registrar devoluciones.
- [x] **3. Planificación** — calendario (mes, semana, día, año), cronogramas, habitaciones, documentación. Probada en local.
- [x] **4. Reportes** — listados, versión definitiva de salida, Excel, PDF, impresión, gráficos, auditoría. Probada en local.
- [x] **5. Web pública** — inicio, destinos, paquetes, próximas salidas, ofertas, nosotros, contacto, WhatsApp, fotos.
      Probada en local. *Falta:* número, textos y fotos reales.
- [ ] **6. Testing integral** — seguridad, permisos, flujos completos, responsive.

El esquema ya cubre las fases 2 a 5; faltan sus pantallas.

## Agregado después
Caja con anulación, alertas, exportación a CSV, cambio de pasajeros, número de reserva y estados de salida por fecha.
**Falta:** recuperación de contraseña por correo, transportista y contactos por salida, asientos y grupos,
tipos de habitación, tipo de viaje y filtros de mes/año en el calendario.
