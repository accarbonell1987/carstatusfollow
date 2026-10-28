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
          text: 'El asistente arma las órdenes a partir de lo que el asesor escribe o dicta y las fotos del vehículo, resume el historial de cada vehículo y lo lee en voz alta. Funciona con cuentas del taller, cada una con su clave y su cobro. Viene en todos los planes. **Configuración** → **Asistente** es una sola pantalla: arriba ves si está **Prendido**, después **Qué hace cada tarea**, **Claves del taller**, **Cómo trabaja el taller** y **Uso del asistente**. Cada cosa se cambia en un panel que se abre a la derecha: **Guardar** lo guarda y lo cierra, **Cancelar** lo cierra sin cambiar nada.',
        },
        {
          kind: 'steps',
          items: [
            'Creá una cuenta en console.anthropic.com, cargale saldo y generá una clave en **API Keys**.',
            'Entrá a **Configuración** → **Asistente**.',
            'En **Claves del taller**, en **Claude**, tocá **Agregar**, pegá la clave y tocá **Guardar**. Se guarda cifrada: después solo vas a ver cómo termina.',
            'En **Cómo trabaja el taller**, en **Instrucciones del taller**, tocá **Editar** y contale cómo trabajan, por ejemplo "si piden service, sumá revisión de frenos". En **Palabras del taller** anotá las palabras propias y qué significan, por ejemplo "chapería = carrocería". Los servicios, repuestos y plantillas del taller los conoce solo. Tocá **Guardar**.',
            'En **Probar con un relato** tocá **Probar**, escribí una recepción de ejemplo y tocá **Probar** para ver qué propondría, sin abrir nada.',
          ],
        },
        {
          kind: 'tip',
          text: 'Para apagar Claude, abrí su clave y tocá **Quitar clave**. Para cambiar una clave, pegá la nueva y guardá: dejar el campo vacío mantiene la actual.',
        },
        {
          kind: 'paragraph',
          text: '**Qué hace cada tarea** tiene una fila por tarea, con la IA que la hace, el modelo y si está **Lista**, si le **Falta la clave** o si es **Gratis**. Tocá **Cambiar** para elegir otra. **Recepción y diagnóstico** (Completar con IA en la recepción y en el diagnóstico) y **Resúmenes del historial** (Resumir y Preguntale al historial) pueden ir a **Claude**; a **OpenAI**, más barato, que usa la misma clave que el dictado y la voz; o a **DeepSeek**, que pide su propia clave (la sacás de platform.deepseek.com, en API keys, con saldo cargado). En **Modelo** elegís el modelo; el marcado **recomendado** es el de siempre. **Guardar** no se activa mientras falte la clave de la IA elegida: abajo del modelo dice cuál falta. Las **Instrucciones del taller** y las **Palabras del taller** las usa la IA que elijas.',
        },
        {
          kind: 'warning',
          text: 'DeepSeek procesa en servidores de China todo lo que le llega: lo que se escribe o se dicta, las fotos de la recepción y los datos del vehículo y de su dueño. Si un modelo no lee fotos, el panel lo avisa: en la recepción le llega solo el texto y las fotos quedan en la orden sin que la IA las vea.',
        },
        {
          kind: 'paragraph',
          text: '**Dictado** y **Voz para escuchar resúmenes** se cambian en el mismo panel, **Dictado y voz**. En **Dictado** elegís quién pasa la voz a texto. Con **OpenAI** (recomendado) todos los micrófonos del sistema graban y OpenAI escribe lo dicho mientras hablás, en cualquier navegador (también Brave y Dia) y celular, y entiende mejor las **Palabras del taller** y los nombres del catálogo. Usa el modelo **gpt-4o-mini-transcribe**, el más barato: alrededor de US$ 0,003 por minuto, un centavo de dólar por recepción, que paga el taller en su cuenta de OpenAI. Con **El navegador (gratis)** se dicta con el reconocimiento del navegador, solo en Chrome, Edge y Safari: no anda en Brave ni Dia, en algunas computadoras falla y no se guarda audio.',
        },
        {
          kind: 'steps',
          items: [
            'Creá una cuenta en platform.openai.com, cargale saldo y generá una clave en **API keys**.',
            'En **Claves del taller**, en **OpenAI**, tocá **Agregar** (o **Cambiar** en la fila **Dictado**).',
            'En **Dictado** elegí **OpenAI** y pegá la clave en **Clave de OpenAI**. Es una sola clave para el dictado, la voz y las tareas que hace OpenAI.',
            'Tocá **Guardar**.',
            'Para probar, volvé a abrir el panel: en **Probar el dictado** tocá **Grabar una frase**, decí algo con las palabras del taller, tocá **Detener** y después **Pasar a texto** para ver cómo lo escribe.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'En **Voz para escuchar resúmenes** elegís quién lee el resumen del historial. **La voz del celular (gratis)** usa la voz del teléfono. **OpenAI** usa una voz natural, igual en todos los teléfonos, con la misma **Clave de OpenAI**: elegí la **Voz**, tocá **Guardar** y después, en el mismo panel, **Probar la voz** para escucharla. Un taller que ya dictaba con Deepgram lo sigue viendo en **Dictado** y en **Claves del taller** con su clave; para los demás ya no se ofrece.',
        },
        {
          kind: 'paragraph',
          text: 'El asistente aprende de las recepciones del taller. Cuando se abre una orden desde un borrador, 15 minutos después CarStatus la compara con lo que propuso el asistente: qué se dejó igual y qué se corrigió. Las últimas 5 recepciones confirmadas le sirven de ejemplo en las próximas, así va tomando cómo escribe el taller lo que pide el cliente y qué servicios y repuestos elige para cada trabajo.',
        },
        {
          kind: 'paragraph',
          text: 'Con el asistente prendido aparece **Uso del asistente** (arriba, **Ver uso** lleva ahí). Elegís **7**, **30** o **90 días**. **Por tarea y modelo** muestra cuántas veces se usó la IA en la **Recepción**, el **Diagnóstico**, los **Resúmenes** y las **Preguntas al historial**, con qué IA y modelo, y cuántos tokens gastó cada uno. En **Recepciones** ves cuántas se hicieron con IA, cuántas terminaron en orden, cuántas se abrieron **Sin cambios**, cuánto se tardó **Hasta abrir la orden** y lo que más se corrige. Los tokens los cobra cada IA en la cuenta del taller; el dictado y la voz no cuentan ahí, porque OpenAI los cobra por minuto o por texto.',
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
