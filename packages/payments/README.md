# @core/payments

Módulo genérico de cobros: máquina de estados, idempotencia y un puerto con adaptadores.

**No conoce el pedido, ni el carrito, ni el producto, ni el cliente.** Su unidad de trabajo es
el **intento de cobro**: una intención de mover una cantidad de dinero, identificada hacia
afuera por una **referencia opaca** que el módulo nunca interpreta.

Esa es la regla que decide si el módulo es portable. Si `packages/payments` importara una
entidad de `apps/`, dejaría de ser reutilizable en el acto — hay una prueba que lo verifica
mecánicamente, incluido el vocabulario de dominio ajeno en identificadores.

```
apps/api  ──llama──▶  @core/payments  ──llama──▶  adaptador ──▶ proveedor
   │                        │
   └─ conoce el pedido      └─ conoce montos, estados y referencias opacas
```

---

## Uso

```ts
import {
  createInMemoryPaymentRepository,
  createNoopAnalytics,
  createPaymentService,
  createSimulatedProvider,
} from '@core/payments';

const service = createPaymentService({
  repository: createInMemoryPaymentRepository(),
  provider: createSimulatedProvider({ signingSecret: process.env.PAYMENTS_SIGNING_SECRET }),
  analytics: createNoopAnalytics(),
});

const { intent, redirectUrl } = await service.createIntent({
  externalReference: 'ORDER-0001',   // opaco: lo que tu aplicación reconcilie
  amount: 150_000n,                  // entero, en la mínima unidad
  currency: 'PYG',
  idempotencyKey: 'order-0001-attempt-1',
});
```

Para producción, `createPrismaPaymentRepository(prisma)` en lugar del repositorio en memoria.

---

## Los estados

```
                  ┌──────────▶ approved ──────▶ refunded
                  │                │
created ──▶ pending ──────────────┼──▶ partially_refunded
                  │                │
                  ├──────────▶ rejected
                  └──────────▶ expired
```

`approved`, `rejected` y `expired` son terminales respecto del cobro; solo `approved` avanza a
reembolso. **Toda transición inválida lanza**, salvo el caso de reentrega idempotente.

La máquina vive en el módulo, no en el adaptador. Un adaptador **reporta hechos**; el módulo
decide si la transición es válida. Es lo que evita que cada proveedor nuevo reinvente las
reglas y una de esas versiones las reinvente mal.

---

## Dinero

**Los montos son `bigint`, enteros, en la mínima unidad de la moneda.**

Un `number` de JavaScript es un float64 aunque tenga valor entero, así que solo con `bigint` la
regla "ninguna operación con dinero usa coma flotante" es verificable en vez de aspiracional.

**La cantidad de decimales es dato por moneda, nunca constante.** El guaraní no tiene
decimales: su unidad mínima es 1, no 0,01. Un módulo escrito para un mercado de dos decimales
multiplica por 100 en todos lados y produce montos cien veces mayores en Paraguay.
`decimalsFor` **lanza** ante una moneda no declarada en vez de asumir dos.

El formateo para mostrar no es responsabilidad de este módulo.

---

## Idempotencia

Los callbacks se reintentan, llegan duplicados y llegan desordenados.

- **Crear un intento requiere `idempotencyKey`.** Repetirla devuelve el intento existente **sin
  llamar al proveedor**.
- **Procesar un callback es idempotente.** El mismo evento dos veces produce el mismo
  resultado; la segunda se registra como reentrega.
- **Las transiciones fuera de orden se registran y se descartan.** Un `pending` que llega
  después de un `approved` no hace retroceder el estado terminal.
- **La unicidad la garantiza la base de datos**, con índice único — no una comprobación previa
  en código. Dos callbacks concurrentes pasan cualquier comprobación previa; solo el índice los
  separa.

---

## Confirmación: qué se considera verdad

**El retorno del navegador no prueba nada.** Es falsificable escribiendo la URL a mano.

| Fuente | Confianza | Uso |
| :--- | :--- | :--- |
| Callback servidor a servidor, con firma verificada | Alta | Es lo que cambia el estado |
| Consulta directa al proveedor | Alta | Confirma el callback y resuelve los casos donde nunca llegó |
| Retorno del navegador | **Ninguna** | Solo decide qué pantalla mostrar |

Todo adaptador verifica la firma con **comparación de tiempo constante**, rechaza eventos fuera
de una ventana temporal, valida la forma de la carga con Zod **después** de la firma, y guarda
la carga cruda antes de actuar sobre ella.

**Un callback cuyo monto no coincide con el del intento no aprueba.** La firma prueba el
origen; solo el monto prueba el importe.

---

## Adaptadores

| Adaptador | Qué es |
| :--- | :--- |
| `simulated` | Para desarrollar y probar. Cubre los seis escenarios: aprobado, rechazado, timeout, callback duplicado, callback fuera de orden y firma inválida, seleccionados por montos reservados |
| `manual` | Transferencia, QR o efectivo. El cobro queda `pending` y un operador lo aprueba, quedando registrado con autor |

`manual` **no implementa** `refund`, y el puerto lo marca opcional precisamente para que un
adaptador pueda declinar honestamente en vez de fingir.

Agregar un proveedor es escribir un adaptador. Si hay que tocar el núcleo, el puerto quedó
demasiado atado al primer proveedor.

---

## Persistencia

Esquema propio y cliente generado propio, con **su propia variable de conexión**
(`PAYMENTS_DATABASE_URL`): un esquema por servicio significa contexto acotado, no una porción
de una base compartida. **Sin claves foráneas hacia el esquema de la aplicación.**

```bash
cp .env.example .env
pnpm --filter=@core/payments db:migrate
```

La tabla de eventos es **append-only**: nunca se actualiza ni se borra una fila. No es
auditoría decorativa — es lo que permite reconstruir qué pasó cuando un cobro queda en un
estado raro.

---

## Lo que este módulo NO hace

Capturas parciales o diferidas · pagos divididos · suscripciones · tokenización de medios de
pago · múltiples proveedores en paralelo con enrutamiento · conversión de moneda · antifraude ·
**interfaz de usuario**.

El módulo devuelve datos; la aplicación decide cómo se ven.

Y **nunca ve, procesa ni almacena datos de tarjeta**. El comprador los ingresa en el sitio del
proveedor. No es una preferencia: manipularlos mete al proyecto dentro del alcance de
cumplimiento PCI DSS, y la regla es evitar ese alcance por diseño, no gestionarlo.
