# Arquitectura

```
Navegador ── Next.js 16 (App Router, Vercel) ── Supabase (Auth · PostgreSQL + RLS · Storage)
```

## Principios
- **La base es la autoridad.** RLS, permisos de columnas y funciones SQL deciden; la interfaz solo refleja.
- Lecturas en Server Components y escrituras en Server Actions, con la sesión del usuario.
- La service role se usa en un único lugar (`src/lib/supabase/admin.ts`) para crear cuentas.
- Reservas y pagos se escriben solo por funciones transaccionales (bloquean cupos y saldo).
- Multiempresa: `organization_id` en cada registro y claves foráneas compuestas, que impiden
  mezclar datos de dos agencias incluso por error.
- La web pública no lee tablas: usa `public_packages` y `public_trips`, que devuelven solo campos comerciales.

## Carpetas
```
src/app/login        ingreso
src/app/panel        sistema interno (una carpeta por módulo)
src/app/(web)        web pública (solo funciones public_*)
src/components       interfaz compartida
src/lib              sesión, roles, formato, clientes Supabase
src/proxy.ts         refresco de sesión y protección de /panel
supabase/migrations  esquema versionado
supabase/tests       pruebas de permisos
```

## Navegación
| Sección | Socios | Recepción | Fase |
|---|:-:|:-:|:-:|
| Inicio | ✓ | ✓ | 1 |
| Usuarios | ✓ | | 1 |
| Pasajeros | ✓ | ✓ (sin cambiar identidad) | 2 |
| Mi cuenta | ✓ | ✓ | 1 |
| Paquetes, Salidas | ✓ | ✓ (consulta) | 2 |
| Reservas | ✓ | ✓ (limitado) | 2 |
| Calendario | ✓ | ✓ (consulta) | 3 |
| Habitaciones, Documentación | ✓ | ✓ (consulta) | 3 |
| Listados (dentro de cada salida) | ✓ | ✓ (sin financiero) | 4 |
| Reportes, Auditoría | ✓ | | 4 |
| Sitio web (configuración) | ✓ | | 5 |

Un módulo aparece en el menú recién cuando funciona.

## Identidad visual
Logo en `public/logo.png` y `src/app/icon.png`; verdes y naranja tomados de él (recorte de un flyer:
reemplazar por el archivo original). Colores y tipografía se cambian en el bloque `@theme` de `src/app/globals.css`.
Componentes propios con Tailwind; shadcn/ui se incorpora en Fase 2 con las tablas y modales.

## Fechas y dinero
Zona `America/Argentina/Buenos_Aires`. Salidas como `date`, momentos como `timestamptz`,
importes como `numeric(14,2)` (nunca punto flotante).

## Riesgos
| Riesgo | Mitigación |
|---|---|
| Plan Hobby de Vercel no admite uso comercial | Pasar a Pro antes de operar |
| Supabase Free pausa proyectos inactivos y no da backups automáticos | Plan Pro antes de cargar datos reales |
| Base en `us-west-2`: más latencia desde Argentina | Recrear en `sa-east-1` mientras está vacía (las migraciones se reaplican) |
| Datos personales y de menores (Ley 25.326) | Bucket privado, acceso por rol, política de retención a definir |
| Doble venta de cupos o doble cobro | Bloqueo de fila en las funciones de reserva y pago |
| `new-travel.vercel.app` puede no estar disponible | Definir dominio propio antes de la Fase 5 |
