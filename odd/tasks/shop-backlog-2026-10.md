# shop-backlog-2026-10

Five independent shop requests from the user (2026-10-28). One branch and one PR per item, from `develop`.
Order agreed with the user: T1 → T2 → T3 → T4 → T5.

## Specs

- S1 (chatbot): "Agente que se le puedan hacer preguntas, tipo chatbot"
- S2 (new vehicle from Clientes): "Desde la vista de "Clientes" agregar opcion para crear un nuevo vehiculo asignado a ese cliente. Para no tener que ir al modulo de "Vehiculos" y crear un vehiculo nuevo y asignar el cliente desde ahi. Asi automatizamos la opcion de asignar cliente a un vehiculo. Y directamente crear un vehiculo para un cliente existente"
- S3 (answer the AI's questions): "Al dictar lo que pasa con el vehiculo y completar con IA. Cuando la IA sugiere preguntas cosas, estaria bueno desde ahi responder estas preguntas que la IA consulto. Para que lo adjunte a la informacion que tiene, y asi completar automaticamente sin dudas"
- S4 (form validation): "Agregar validaciones al submitear algun formulario. - Especificar campos obligatorios con un "(*)" - Mostar borde rojo en campos que faltan completar al submitear. - Especificar limites en campos (e.g. Maximo 10 imagenes)"
- S5 (photo tags): "Al agregar imagenes, ver si hay forma de poner tags de forma rapida para asi poder categorizar las imagenes al momento de subida. Ejemplo: Se sube 6 imagenes donde 3 son de puerta delantera derecha, 3 son de puerta delantera izquierda y 1 es del capot"

## Tasks

| ID  | Specs | Route                                                                                               | Status      | Commit |
| --- | ----- | --------------------------------------------------------------------------------------------------- | ----------- | ------ |
| T1  | S2    | inline (web only: customers page reuses VehicleFormDialog with the owner fixed)                     | in progress |        |
| T2  | S4    | tbd                                                                                                 | pending     |        |
| T3  | S3    | tbd                                                                                                 | pending     |        |
| T4  | S5    | tbd (changes the stored photo slot format: high risk item 1)                                        | pending     |        |
| T5  | S1    | tbd (needs a scope decision first: one vehicle or the whole shop, kept or not, read-only or acting) | pending     |        |

## Log

- L1 (2026-10-28, user, verbatim): "bien tenemos lo siguientes pendientes - Agente que se le puedan hacer preguntas, tipo chatbot - Desde la vista de "Clientes" agregar opcion para crear un nuevo vehiculo asignado a ese cliente. Para no tener que ir al modulo de "Vehiculos" y crear un vehiculo nuevo y asignar el cliente desde ahi. Asi automatizamos la opcion de asignar cliente a un vehiculo. Y directamente crear un vehiculo para un cliente existente - Al dictar lo que pasa con el vehiculo y completar con IA. Cuando la IA sugiere preguntas cosas, estaria bueno desde ahi responder estas preguntas que la IA consulto. Para que lo adjunte a la informacion que tiene, y asi completar automaticamente sin dudas - Agregar validaciones al submitear algun formulario. - Especificar campos obligatorios con un "(*)" - Mostar borde rojo en campos que faltan completar al submitear. - Especificar limites en campos (e.g. Maximo 10 imagenes) - Al agregar imagenes, ver si hay forma de poner tags de forma rapida para asi poder categorizar las imagenes al momento de subida. Ejemplo: Se sube 6 imagenes donde 3 son de puerta delantera derecha, 3 son de puerta delantera izquierda y 1 es del capot"
- L2 (2026-10-28, user): picked the recommended order (S2 → S4 → S3 → S5 → S1).
- L3 (2026-10-28, exploration): S1 builds on "Preguntale al historial" (`apps/api/src/domain/vehicle-question.ts`, one question, nothing kept). S3: the intake draft already returns `questions: string[]`. S4: limits exist only in code (12 photos per vehicle, 30 per order). S5: order photos already have one `slot` each out of `front, rear, left, right, dashboard`.
- L4 (2026-10-28, T1): "Nuevo vehículo" in the customer's record (Vehículos section) and in the row menu `…`; the vehicle form opens with Dueño fixed to that customer (read-only), saves through the same single request as Vehículos, then reloads the record and the list (vehicle count). Pure helper `newVehicleFormFor` covered by tests; help `customers-and-vehicles` updated. Visual check in the hub: the dialog opens with the owner locked. Not exercised: an actual save (it would create a vehicle with a photo; left to the user).
- L5 (2026-10-28, user): "mis validaciones visuales no son necesarias ya q lo puedes hacer tu mediante ego-browser anotalo". From now on the agent runs the visual checks end to end in ego-browser on local test data.
- L6 (2026-10-28, T1 visual check in the hub, local test data): from the row menu `…` of "PRUEBA-MVK7PVCA Flota de prueba S.A." → **Nuevo vehículo** opened the form with Dueño locked to that customer; saved Toyota Hilux, plate PRUEBA01, 1.000 km, one photo → toast "Vehículo creado con sus fotos.", the row count went 2 → 3, and the customer's record lists the Hilux. The sheet button path shares the same callback (seen opening the form earlier). Commit 27307ce.
