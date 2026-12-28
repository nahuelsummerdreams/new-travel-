# NEW TRAVEL — Sistema de gestión para agencia de viajes

Desarrollado por **Digital Studio**.

## Qué resuelve
Un solo lugar para pasajeros, paquetes, salidas, reservas, pagos, habitaciones, documentación y listados,
más una web pública que muestra lo publicado y deriva consultas a WhatsApp.

## Usuarios
2 socios (acceso total), 3 recepcionistas (operación diaria) y visitantes de la web pública.

## Estado
Fases 1 a 3 construidas y probadas en local; ingreso confirmado en la nube. Ver [ROADMAP.md](ROADMAP.md) y [PRODUCCION.md](PRODUCCION.md).

## Puesta en marcha
```bash
npm install
cp .env.example .env.local   # completar SUPABASE_SERVICE_ROLE_KEY
npm run dev
```

### Primer socio
1. Supabase → Authentication → Sign In / Providers: desactivar **Allow new users to sign up**.
2. Authentication → Users → **Add user** (correo y contraseña, con *Auto Confirm*).
3. En el SQL Editor, reemplazando correo y nombre:
```sql
insert into public.profiles (id, organization_id, full_name, email, role)
select u.id, o.id, 'Nombre Apellido', u.email, 'admin'
from auth.users u, public.organizations o
where u.email = 'socio@ejemplo.com' and o.slug = 'new-travel';
```
Los otros cuatro usuarios se crean desde el panel (Usuarios).

### Vercel
Cargar las tres variables de `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` va solo como variable de servidor.

## Pruebas
- `npm test` — utilidades y navegación.
- `npm run test:db` — permisos y reglas de negocio en un PostgreSQL temporal.
- `npm run typecheck` y `npm run build`.

## Decisiones a confirmar con New Travel
1. Las recepcionistas tampoco pueden cambiar el **DNI** (es la identidad del pasajero).
2. Precio de una reserva = precio de lista × pasajeros; solo un socio acuerda otro.
3. La cuenta corriente es **por reserva**, no por pasajero (una familia paga junta).
4. Una reserva pendiente ya ocupa cupo, sin vencimiento automático.
5. Cada salida tiene una moneda (ARS o USD). No hay conversión ni pago en una moneda distinta.
6. No existen reembolsos todavía: al cancelar, lo cobrado queda registrado pero fuera de los totales.
7. Las recepcionistas no anulan, cancelan ni confirman reservas.
8. Solo los socios cargan documentación y arman habitaciones; recepción consulta.

## Pendiente de recibir
Logo original (PNG transparente o vectorial) y códigos de color, número de WhatsApp, fotos con derechos de uso, correos de los 5 usuarios
y condiciones de contratación.
