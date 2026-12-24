import { StoreIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/** What the owner sets up once: the shop's profile, the team and the price catalog. */
export const shopSetupTopic: HelpTopic = {
  slug: 'shop-setup',
  title: 'Configurar el taller',
  summary:
    'Los datos que ve el cliente, el rol de cada empleado y cargar servicios y repuestos (o el catálogo sugerido).',
  icon: StoreIcon,
  sections: [
    {
      id: 'shop-profile',
      title: 'Datos del taller',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En el menú **Configuración** hay tres entradas para el taller: **Taller** (sus datos), **Avisos** (con los planes Taller y Pro) y **Asistente**. En la computadora quedan también en la columna de la izquierda. Cada tarjeta se pliega tocando su título, y plegada muestra un resumen de lo que tiene. Lo que cargues en **Taller** aparece en el portal de clientes, en los emails que reciben tus clientes y en el historial en PDF de cada vehículo. El resto del equipo lo ve, pero no lo puede cambiar.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Configuración** → **Taller**.',
            'Completá **Slogan** (una frase corta, por ejemplo "Todo en un solo lugar"), **Dirección**, **Teléfono**, **Email de contacto** y **Sitio web**. Los que dejes vacíos no se muestran. El nombre del taller es el de tu organización: lo cambia el administrador en Corehub, en **Organización**, y se actualiza acá la próxima vez que abrís CarStatus.',
            'Para el mapa: abrí Google Maps en la compu, hacé clic derecho sobre el taller y tocá los números que aparecen arriba de todo (por ejemplo -34.6037, -58.3816). Se copian solos.',
            'Pegalos en **Ubicación en el mapa**. Si están bien, abajo aparece el mapa con el punto.',
            'Elegí la **Moneda** en la que cobrás y la **Zona horaria** del taller: la moneda cambia cómo se escriben los montos (no los convierte) y la zona horaria, la hora de los turnos en los emails.',
            'Tocá **Guardar**.',
          ],
        },
        {
          kind: 'tip',
          text: 'Si dejás vacía la ubicación, el portal no muestra el mapa ni el botón **Ir ahora**. El cliente igual ve la dirección y puede tocar el teléfono para llamar.',
        },
      ],
      links: [{ href: routes.shopSettings, label: 'Ir a Taller' }],
    },
    {
      id: 'shop-logo',
      title: 'Logo del taller',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El logo va arriba de cada email que reciben tus clientes (avisos de la orden, de las reparaciones, de los turnos y el link al portal), en el encabezado del portal y en el encabezado del sistema, al lado del nombre.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Configuración** → **Taller**.',
            'En **Logo**, tocá **Subir logo** y elegí la imagen. Se guarda al toque, sin tocar **Guardar**.',
            'Para cambiarlo, tocá **Cambiar logo**. Para sacarlo, **Quitar** y confirmá.',
          ],
        },
        {
          kind: 'tip',
          text: 'Queda mejor un PNG con fondo transparente. Si no hay logo, los emails y los encabezados muestran el nombre del taller.',
        },
      ],
      links: [{ href: routes.shopSettings, label: 'Ir a Taller' }],
    },
    {
      id: 'customer-notices',
      title: 'Avisos al cliente',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Elegí si los clientes reciben un mail cuando su orden cambia de estado. Viene con los planes **Taller** y **Pro**.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Configuración** → **Avisos**.',
            'Con **Avisar automáticamente en órdenes nuevas** prendido, cada orden nueva arranca avisando. Apagado, arrancan sin avisar y se prende orden por orden.',
            'En **Avisar cuando la orden pasa a** marcá los estados que mandan mail: **Recibida**, **En trabajo**, **Esperando repuestos** y **Terminada**.',
            'Tocá **Guardar avisos**.',
          ],
        },
        {
          kind: 'tip',
          text: 'Aunque apagues todo, desde cada orden se puede tocar **Avisar ahora** cuando el cliente lo pide.',
        },
      ],
      links: [{ href: routes.customerNoticeSettings, label: 'Ir a Avisos' }],
    },
    {
      id: 'assistant',
      title: 'Asistente de recepción',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El asistente arma las órdenes a partir de lo que el asesor escribe o dicta y las fotos del vehículo, resume el historial de cada vehículo y lo lee en voz alta. Viene incluido en el plan: no hay claves que cargar ni cuentas que pagar aparte. Cada plan trae créditos de IA por mes (150 en Básico, 400 en Taller, 1.000 en Pro): una recepción gasta 3, un diagnóstico o una respuesta del chat 1, y los resúmenes y las preguntas al historial no gastan. Arriba de la pantalla ves cuántos van este mes; si se acaban, se suma un pack de créditos o se pasa a un plan más grande en Corehub. **Configuración** → **Asistente** es una sola pantalla: arriba ves si está **Prendido**, después **Qué hace cada tarea**, **Cómo trabaja el taller** y **Uso del asistente**.',
        },
        {
          kind: 'paragraph',
          text: '**Qué hace cada tarea** tiene una fila por tarea, con la IA que la hace y si está **Lista**: **Recepción y diagnóstico** (Completar con IA en la recepción y en el diagnóstico), **Resúmenes del historial** (Resumir y Preguntale al historial), **Dictado** (todos los micrófonos) y **Voz para escuchar resúmenes**. Las elige CarStatus; el taller no tiene que elegir nada. Si una tarea dice **No disponible**, es un problema nuestro y ya lo estamos revisando. **En el celular** quiere decir que esa tarea usa el dictado o la voz del teléfono.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Configuración** → **Asistente**.',
            'En **Cómo trabaja el taller**, en **Instrucciones del taller**, tocá **Editar** y contale cómo trabajan, por ejemplo "si piden service, sumá revisión de frenos". En **Palabras del taller** anotá las palabras propias y qué significan, por ejemplo "chapería = carrocería". Los servicios, repuestos y plantillas del taller los conoce solo. Tocá **Guardar**.',
            'En **Probar con un relato** tocá **Probar**, escribí una recepción de ejemplo y tocá **Probar** para ver qué propondría, sin abrir nada.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'El asistente aprende de las recepciones del taller. Cuando se abre una orden desde un borrador, 15 minutos después CarStatus la compara con lo que propuso el asistente: qué se dejó igual y qué se corrigió. Las últimas 5 recepciones confirmadas le sirven de ejemplo en las próximas, así va tomando cómo escribe el taller lo que pide el cliente y qué servicios y repuestos elige para cada trabajo.',
        },
        {
          kind: 'paragraph',
          text: 'Con el asistente prendido aparece **Uso del asistente** (arriba, **Ver uso** lleva ahí). Elegís **7**, **30** o **90 días**. **Por tarea y modelo** muestra cuántas veces se usó la IA en la **Recepción**, el **Diagnóstico**, los **Resúmenes** y las **Preguntas al historial**, con qué IA y modelo, y cuántos tokens gastó cada uno. En **Recepciones** ves cuántas se hicieron con IA, cuántas terminaron en orden, cuántas se abrieron **Sin cambios**, cuánto se tardó **Hasta abrir la orden** y lo que más se corrige.',
        },
      ],
      links: [
        { href: routes.assistantSettings, label: 'Ir a Asistente' },
        { href: routes.helpTopic('service-orders'), label: 'Cómo se usa en la recepción' },
      ],
    },
    {
      id: 'staff',
      title: 'Sumar empleados y cambiar su rol',
      audience: 'El administrador de la organización',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A la gente se la invita en **Corehub**: el administrador la suma desde **Equipo** en la configuración de la organización, le llega un mail y, cuando acepta, ya es parte del taller. El rol de cada uno en CarStatus se elige después desde CarStatus.',
        },
        {
          kind: 'steps',
          items: [
            'Invitá a la persona en Corehub con **Invitar en Corehub** (arriba a la derecha de **Equipo**). Hasta que acepta aparece como **Invitación pendiente**.',
            'En CarStatus entrá a **Equipo** (en **Configuración**).',
            'En **Rol en CarStatus** elegí **Dueño** o **Asesor**. Se guarda al elegir.',
          ],
        },
        {
          kind: 'tip',
          text: 'El administrador de la organización entra siempre como dueño y su rol no se cambia desde acá. Quien queda **Sin rol** entra como **Asesor**. Un cambio de rol vale desde la próxima vez que la persona abre CarStatus.',
        },
        {
          kind: 'tip',
          text: 'Cada plan tiene un tope de personas (3 en Básico, 8 en Taller y 20 en Pro). Cuenta a quienes ya entraron a CarStatus; con el tope lleno, alguien nuevo ve un aviso y no puede entrar. Para liberar un lugar, sacá a la persona de la organización en Corehub y abrí **Equipo** en CarStatus: al abrirlo se libera. El administrador de la organización entra siempre.',
        },
      ],
      links: [{ href: routes.team, label: 'Ir a Equipo' }],
    },
    {
      id: 'catalog',
      title: 'Servicios y repuestos (el catálogo)',
      audience: 'Los precios los carga el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El catálogo es la lista de trabajos y repuestos que el taller usa seguido, con un precio de referencia. No lleva stock.',
        },
        {
          kind: 'steps',
          items: [
            'En **Servicios** tocá **Nuevo servicio**: nombre, precio de **Mano de obra** (los puntos de miles se ponen solos mientras escribís: 15000 queda 15.000) y una descripción si querés. Tocá **Guardar**.',
            'En **Repuestos** tocá **Nuevo repuesto**: **Nombre**, **Código**, **Marca** y **Precio**. Tocá **Guardar**.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Donde el precio está en 0 la lista muestra **Sin precio**: editalo con el lápiz y cargá el tuyo.',
        },
        {
          kind: 'paragraph',
          text: 'El asesor también puede sumar un servicio o un repuesto que falta desde una orden, con el **+** de **Agregar ítem**. Editar y borrar lo que ya está en el catálogo sigue siendo del dueño.',
        },
        {
          kind: 'tip',
          text: 'Cada orden guarda su propio precio: si mañana cambiás el catálogo, las órdenes viejas no cambian. Cargar los services en el catálogo es lo que después permite los recordatorios de mantenimiento.',
        },
      ],
      links: [
        { href: routes.serviceTypes, label: 'Ir a Servicios' },
        { href: routes.parts, label: 'Ir a Repuestos' },
      ],
    },
    {
      id: 'change-part-prices',
      title: 'Subir o bajar los precios de los repuestos',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cuando aumenta un proveedor no hace falta editar los repuestos uno por uno: podés cambiar todos los precios, o solo los de una marca, con un porcentaje.',
        },
        {
          kind: 'steps',
          items: [
            'En **Repuestos** tocá **Cambiar precios**.',
            'Elegí **Subir** o **Bajar** y escribí el porcentaje, por ejemplo 7,5 (con punto, 7.5, es lo mismo).',
            'En **Repuestos** dejá **Todos los repuestos** o elegí una marca.',
            'Tocá **Ver cambios**: dice el porcentaje que se va a usar y cuántos repuestos cambian y muestra algunos con el precio de antes y el de después. Todavía no se guardó nada.',
            'Si está bien, tocá **Aplicar**. Si no, tocá **Cancelar**.',
          ],
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Redondeo',
              description:
                'En guaraníes el precio nuevo va a la centena más cercana: 47.350 más 7 % queda en 50.700. En otras monedas se redondea al centavo, o a la unidad si la moneda no usa centavos. Si el redondeo iría al revés de lo que pediste, ese precio queda como estaba.',
            },
            {
              term: 'Lo que no cambia',
              description:
                'Los repuestos **Sin precio** siguen en 0, y las órdenes ya cargadas guardan el precio que tenían.',
            },
            {
              term: 'Todos o ninguno',
              description:
                'Si alguien cambió un precio después de **Ver cambios**, no se aplica nada y te pide verlos de nuevo. Tocar dos veces **Aplicar** no aumenta dos veces.',
            },
            {
              term: 'Si se corta la conexión al aplicar',
              description:
                'CarStatus no sabe si el cambio se guardó y te pide tocar **Comprobar**, también si cerraste la pantalla. Si ya estaba guardado te lo dice y no lo aplica de nuevo; si no, podés tocar **Aplicar**.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'No hay un botón para deshacer, y bajar el mismo porcentaje no vuelve al precio de antes: 100.000 más 10 % es 110.000, y 110.000 menos 10 % es 99.000. Mirá bien los ejemplos antes de aplicar.',
        },
      ],
      links: [{ href: routes.parts, label: 'Ir a Repuestos' }],
    },
    {
      id: 'starter-catalog',
      title: 'Cargar el catálogo sugerido',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Para no arrancar de cero, podés cargar de una vez unos 30 servicios, 40 repuestos, los planes de mantenimiento más comunes para autos, camionetas, motos y camiones, y plantillas de reparación para los trabajos largos (cigüeñal fundido, junta de tapa, embrague y otros).',
        },
        {
          kind: 'steps',
          items: [
            'En **Servicios**, **Repuestos**, **Planes de mantenimiento** o **Plantillas** (menú **Configuración**) tocá **Cargar catálogo sugerido**.',
            'Leé cuántos servicios, repuestos, planes y plantillas se van a agregar.',
            'Tocá **Cargar**. Si te arrepentiste, tocá **Cancelar** y no se agrega nada.',
          ],
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'No pisa lo tuyo',
              description:
                'Si ya tenés un servicio, repuesto o plantilla con el mismo nombre (aunque esté en mayúsculas), se deja el tuyo. Si ya tenés un plan para ese service y ese tipo de vehículo, también.',
            },
            {
              term: 'Sin precio',
              description:
                'Todo entra con precio 0, que la lista muestra como **Sin precio**. Poné los precios de tu taller.',
            },
            {
              term: 'Planes apagados',
              description:
                'Los planes entran pausados. En **Mantenimiento > Planes** prendé con **Activo** los que quieras usar.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Lo que no uses lo podés borrar o renombrar. Si lo volvés a cargar, solo agrega lo que falte, incluso lo que hayas borrado.',
        },
      ],
      links: [
        { href: routes.serviceTypes, label: 'Ir a Servicios' },
        { href: routes.maintenancePlans, label: 'Ir a Planes' },
      ],
    },
  ],
};
