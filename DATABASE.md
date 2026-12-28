# Base de datos

PostgreSQL 17 en Supabase. UUID como identificadores. Migraciones en `supabase/migrations`.
No se edita producción a mano: cada cambio es una migración nueva.

```
organizations ─┬─ profiles (auth.users)
               ├─ destinations ─ packages ─ trips ─┬─ trip_itinerary
               │                                   ├─ rooms ─ room_assignments
               │                                   ├─ passenger_list_versions
               │                                   └─ reservations ─┬─ reservation_passengers ─ passengers ─ passenger_documents
               │                                                    └─ payments
               ├─ website_content
               └─ users_activity (auditoría)
```

| Regla | Dónde se cumple |
|---|---|
| DNI único por agencia, normalizado | restricción + trigger |
| Titular entre los pasajeros, sin repetidos en la salida, sin sobreventa | `create_reservation` |
| Pago positivo, no supera el saldo, comprobante correlativo | `register_payment` |
| Pago inmutable; se anula con motivo | `void_payment` + `guard_payment` |
| Saldo = total − pagos no anulados | vista `reservation_balances` |
| Cupos ocupados y disponibles | vista `trip_occupancy` |
| Habitación sin exceder capacidad | `check_room`, `check_room_capacity` |
| Auditoría con valor anterior y nuevo | trigger `private.audit` |

"Completo" no es un estado de la salida: se calcula cuando no quedan cupos, para no confundirlo con "Confirmado".

Documentos: bucket privado `passenger-documents`, ruta `{organization_id}/{passenger_id}/archivo`,
10 MB, JPG/PNG/WebP/PDF. Se entregan con URL firmada de corta duración.
