# Salida a producción

## 1. Antes de publicar (dueño de las cuentas)
- [ ] **GitHub:** pasar el repositorio a privado (Settings → General → Change visibility). Hoy es público.
- [ ] **Vercel:** plan Pro. El plan Hobby no permite uso comercial.
- [ ] **Vercel:** cargar `SUPABASE_SERVICE_ROLE_KEY` (tipo Sensitive) para crear usuarios desde el panel.
- [ ] **Vercel:** eliminar el proyecto duplicado `new-travel-1`.
- [ ] **Supabase:** plan con backups automáticos y sin pausa por inactividad.
- [ ] **Supabase:** Authentication → desactivar *Allow new users to sign up*; activar protección de contraseñas filtradas.
- [ ] Cambiar la contraseña del primer socio si es débil (Mi cuenta).

## 2. Publicación (hecha el 28/12/2026)
Producción: https://new-travel-kappa.vercel.app (web pública) y `/panel` (sistema interno).
La rama `main` es la versión publicada; el trabajo sigue en ramas aparte.
- [ ] Vercel → Settings → Git → Production Branch: confirmar que sea `main`.
- [ ] Probar en una ventana de incógnito que la web abra sin cuenta de Vercel (Settings → Deployment Protection).
- [ ] Definir dominio propio (Vercel → Domains).

## 3. Cómo publicar un cambio
Probarlo en la vista previa de la rama de trabajo y recién entonces llevarlo a `main`.

## 4. Prueba de humo en la nube (con datos inventados)
- [ ] Las tres recepcionistas ya existen: ingresar y cambiar la clave temporal. Falta el segundo socio.
- [ ] Pasajero → reserva de dos → seña → comprobante → anulación por un socio.
- [ ] Habitación, documento (subir y abrir), listado en PDF y Excel, versión definitiva.
- [ ] Publicar un paquete con foto y una salida; verlo en la web desde un celular; probar WhatsApp.

## 5. Arranque
- [ ] Ejecutar `supabase/scripts/limpiar_pruebas.sql` (borra la operación de prueba).
- [ ] Cargar paquetes, salidas y fotos reales.
- [ ] Confirmar los textos de la web (seña, pagos parciales, documentación, cancelación).

## Conocido y pendiente
- No se agregan ni quitan pasajeros de una reserva ya creada.
- No se registran devoluciones.
- La base está en `us-west-2` (Oregón) y el servidor se ubica al lado (`pdx1`). Mudar ambos a São Paulo
  reduciría la latencia desde Argentina; es barato solo antes de cargar datos reales.
