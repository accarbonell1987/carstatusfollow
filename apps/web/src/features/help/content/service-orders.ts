import { ClipboardListIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/**
 * A visit from start to finish. The statuses and buttons mirror statusActions in the
 * service-orders feature; the emails mirror the API's CustomerNotificationService.
 */
export const serviceOrdersTopic: HelpTopic = {
  slug: 'service-orders',
  title: 'Órdenes de servicio',
  summary:
    'Abrir una orden, la recepción con IA, los estados, trabajos y precios, fotos, el diagnóstico con IA, terminar y avisar al cliente.',
  icon: ClipboardListIcon,
  sections: [
    {
      id: 'open',
      title: 'Nueva recepción: abrir una orden o una reparación',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cada vez que un vehículo entra al taller se hace una recepción. Tocá **Nueva recepción**, arriba a la derecha en la barra de CarStatus: está en todas las pantallas. En el medio están las cajas de lo que se revisa en el mostrador; a la derecha, el vehículo, el cliente, el resumen y lo que se va a abrir. En el celular el vehículo y el cliente van primero y la vista previa al final.',
        },
        {
          kind: 'paragraph',
          text: '¿Un trabajo rápido, sin revisar nada en el mostrador? En **Órdenes**, **Nueva orden** la abre directo: elegís el vehículo (se completa su último kilometraje), anotás o dictás qué pide el cliente y tocás **Abrir orden**. La recepción se puede completar después en la orden.',
        },
        {
          kind: 'steps',
          items: [
            'En **Vehículo** buscalo por patente, marca o dueño y elegilo. Aparecen su foto, la patente y el kilometraje, y abajo el cliente con sus iniciales, su teléfono y **WhatsApp**. Si no está cargado, cargalo primero en **Vehículos**. Desde las órdenes de un vehículo, **Recibir este vehículo** abre la recepción con él ya elegido.',
            'En **Contá qué pasa con el vehículo** escribí o dictá todo de una vez: lo que pide el cliente, el kilometraje, el combustible, las luces prendidas, los golpes y lo que deja. Con **Adjuntar fotos** sumá el tablero, la patente y los golpes.',
            'Tocá **Completar con IA**: el asistente llena las cajas de abajo y propone trabajos y repuestos del catálogo. También lee lo que ya cargaste en las cajas (pedido, kilometraje, combustible, testigos, daños, lo que deja) y lo mantiene, salvo que lo dictado lo corrija. Revisá el cuadro **Lo llenó la IA**: qué sacó de las fotos o del historial y qué conviene preguntar. Si propone preguntas, respondelas ahí mismo (escribiendo o con el micrófono) y tocá **Completar con las respuestas**: la IA suma lo que contestaste y llena solo las cajas que siguen vacías; lo que ya tenías cargado y los trabajos que destildaste se mantienen. Sin el asistente, completá las cajas a mano.',
            'Corregí las cajas: **Qué pide el cliente** y **Kilometraje** (abajo dice el último registrado), **Combustible**, **Testigos encendidos**, **Daños que ya tenía**, **Fotos de cómo entra**, **Lo que deja el cliente** y **Observaciones**.',
            'A la derecha, el **Resumen de la recepción** muestra qué falta. En **Vista previa** destildá los trabajos y repuestos que no van: los precios salen del catálogo y lo que no está aparece como **Nuevo, sin precio** (entra en 0).',
            'Elegí **Orden** o **Reparación**. La IA sugiere una reparación por etapas cuando encuentra una plantilla que encaja; vos confirmás con un toque y el botón cambia a **Generar orden** o **Generar reparación**.',
            'Dejá prendido **Avisar al cliente por mail cuando cambie de estado** si el cliente tiene mail y acepta avisos (arranca como lo eligió el dueño en **Configuración → Avisos**).',
            'Tocá **Generar orden** o **Generar reparación**. La orden se abre con su número, sus ítems y sus fotos. Si elegiste reparación, se abre la reparación con las etapas de la plantilla (o una primera etapa de **Diagnóstico**) y esta orden queda en la primera etapa.',
          ],
        },
        {
          kind: 'tip',
          text: 'Para dictar, tocá el micrófono de la esquina del cuadro: lo que decís se va escribiendo mientras hablás y al tocarlo de nuevo queda el texto final, que después corregís si hace falta. Si el dueño eligió OpenAI para el dictado en **Configuración → Asistente**, anda en cualquier navegador; si no, usa el dictado del navegador (Chrome, Edge y Safari).',
        },
        {
          kind: 'paragraph',
          text: 'Para que la IA llene las cajas, el dueño tiene que cargar la clave de la IA elegida (Claude, OpenAI o DeepSeek) en **Taller** → **Asistente de recepción**. Sin clave, la caja de arriba lo explica y el resto se completa a mano. El asistente nunca inventa precios ni vehículos.',
        },
      ],
      links: [
        { href: routes.newReception, label: 'Ir a Nueva recepción' },
        { href: routes.helpTopic('shop-setup'), label: 'Cómo prender el asistente' },
      ],
    },
    {
      id: 'intake',
      title: 'Recepción: cómo llegó el vehículo',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La tarjeta **Recepción** de la orden guarda lo que se cargó en **Nueva recepción** y se puede seguir completando. Sirve ante cualquier reclamo ("el raspón ya estaba") y queda en el historial del vehículo.',
        },
        {
          kind: 'list',
          items: [
            '**Combustible**: un reloj con aguja. Elegí debajo el nivel que marca el tablero, de **Reserva** a **Lleno**, y la aguja se mueve.',
            '**Testigos encendidos**: tocá cada luz que está prendida (Motor, Aceite, Batería, Frenos, ABS, Airbag, Temperatura, Presión de cubiertas), dibujadas como en el tablero. La prendida se pinta de rojo si el vehículo no debería andar así (aceite, batería, frenos, airbag, temperatura) o de ámbar si hay que revisarlo.',
            '**Daños que ya tenía**: el vehículo visto desde arriba, con la silueta de su tipo: auto (también **Otro**), utilitario, camión (también colectivo y maquinaria, con cabina y caja) o moto (ruedas, manubrio, tanque, asiento, laterales y escape). Mientras no elegís el vehículo se ve un auto. Tocá la parte donde hay un golpe, raspón o rotura: queda marcada con un número, y abajo escribís o dictás con el micrófono qué se ve (hasta 200 letras). Tocá de nuevo la marca para sacarla. Conviene sacarle una foto también. En las órdenes viejas, el texto de antes aparece como **Notas anteriores**.',
            '**Lo que deja el cliente**: objetos que quedan adentro del vehículo.',
            '**Otras observaciones**: cualquier otra cosa que quieras dejar anotada.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No hay botón de guardar: la recepción se guarda sola cuando dejás de tocar o escribir, y arriba a la derecha dice **Guardando…** o **Guardado** (si falla, **Reintentar**). Abajo del título queda quién la cargó y cuándo. Todos los campos son opcionales y se pueden corregir cuando quieras. Si la recepción ya se cargó, la tarjeta **Recepción** se muestra al lado de **Fotos** como un resumen para leer (combustible, testigos, daños y lo que dejó); tocá **Editar** para cambiarla y **Listo** para volver al resumen.',
        },
      ],
    },
    {
      id: 'statuses',
      title: 'Los estados y qué significa cada uno',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Arriba de la orden se ve en qué paso está: **Recibida**, **En trabajo**, **Esperando repuestos**, **Lista para entregar** y **Entregada**, cada uno con el día y la hora en que llegó. Un paso que la orden no necesitó (por ejemplo, nunca esperó repuestos) aparece con línea punteada y **No hizo falta**. Una orden cancelada muestra el aviso de cancelada en lugar de los pasos. Al lado están los botones para pasarla al estado siguiente; solo aparecen los pasos posibles desde el estado actual. En el celular los pasos se resumen en una barra y los botones quedan abajo, junto al total, con **Más acciones** (…) para el resto.',
        },
        {
          kind: 'tip',
          text: 'Cada estado tiene su tono suave, igual en las listas, el tablero y el portal del cliente: **Recibida** neutro, **En trabajo** con el color del sistema, **Esperando repuestos** en ámbar, **Terminada** en verde, **Entregada** en gris y **Cancelada** en rojo.',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Recibida',
              description:
                'El vehículo entró y todavía no se empezó. Botones: **Empezar trabajo**, **Esperando repuestos** o **Cancelar orden**.',
            },
            {
              term: 'En trabajo',
              description:
                'Se está trabajando. Botones: **Marcar terminada**, **Esperando repuestos** o **Cancelar orden**.',
            },
            {
              term: 'Esperando repuestos',
              description:
                'Frenada hasta que llegue algo. Botones: **Retomar trabajo** o **Cancelar orden**.',
            },
            {
              term: 'Terminada',
              description:
                'Lista para retirar. Los trabajos, repuestos e impuestos quedan bloqueados. Botones: **Entregar al cliente** o **Reabrir** (vuelve a En trabajo si faltó algo).',
            },
            {
              term: 'Entregada',
              description: 'El cliente se la llevó. Es el final: no se puede cambiar más.',
            },
            {
              term: 'Cancelada',
              description:
                'No se hizo el trabajo. También es final, y el cliente no la ve en el portal.',
            },
          ],
        },
        {
          kind: 'warning',
          text: '**Cancelar orden** y **Entregar al cliente** no piden confirmación y no se pueden deshacer. Tocalos solo cuando estés seguro.',
        },
        {
          kind: 'paragraph',
          text: 'En el portal el cliente ve los mismos pasos con otras palabras: Recibido, En reparación, Esperando repuestos, Listo para retirar y Entregado.',
        },
      ],
    },
    {
      id: 'board',
      title: 'Lista y tablero',
      blocks: [
        {
          kind: 'list',
          items: [
            'En **Órdenes**, la **Lista** muestra todas. Podés buscar por número, patente, vehículo o cliente, y filtrar por estado.',
            'El **Tablero** muestra el trabajo que está en el taller, en columnas: Recibida, En trabajo, Esperando repuestos y Terminada. Cada tarjeta dice hace cuántos días entró.',
            'En el tablero, el menú de cada tarjeta cambia el estado sin abrir la orden. Las entregadas y canceladas quedan solo en la lista.',
          ],
        },
      ],
      links: [{ href: routes.serviceOrderBoard, label: 'Ir al Tablero' }],
    },
    {
      id: 'items',
      title: 'Trabajos, repuestos y precios',
      blocks: [
        {
          kind: 'steps',
          items: [
            'En la orden, en **Trabajos y repuestos**, tocá **Agregar ítem**.',
            'Elegí **Mano de obra** o **Repuesto**.',
            'En **Del catálogo** buscá el servicio o el repuesto: completa solo la descripción y el precio. Si no está, tocá el **+** al lado del buscador (o **Crear** cuando la búsqueda no encuentra nada): cargás el nombre y el precio, queda en el catálogo y se elige solo. También podés escribirlo a mano sin guardarlo en el catálogo.',
            'Revisá **Descripción**, **Cantidad** (acepta decimales, por ejemplo 1,5) y **Precio unitario**, y tocá **Guardar**.',
            'Si hay impuestos, escribí el monto en **Impuestos** y tocá **Aplicar**. El **Total** es el subtotal más los impuestos.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'El lápiz de cada ítem lo edita y el tacho lo quita (sin preguntar). El precio que quede en la orden es el que vale, aunque después cambie el catálogo.',
        },
        {
          kind: 'tip',
          text: 'Para que el sistema recuerde el próximo service, la mano de obra tiene que elegirse **Del catálogo**. Un trabajo escrito a mano no genera recordatorios.',
        },
        {
          kind: 'warning',
          text: 'Con la orden **Terminada** no se pueden tocar ítems ni impuestos. Si hay que corregir algo, tocá **Reabrir** y después volvé a **Marcar terminada**.',
        },
      ],
    },
    {
      id: 'photos',
      title: 'Fotos',
      blocks: [
        {
          kind: 'steps',
          items: [
            'En la orden, en **Fotos**, hay cinco tomas guiadas: **Frente**, **Trasera**, **Lateral izq.**, **Lateral der.** y **Tablero**. Tocá la que falta (el recuadro con línea punteada) y sacá o elegí la foto: queda guardada en esa toma. Arriba dice cuántas llevás (por ejemplo **2 de 5 tomas**).',
            'Para subir varias de una vez, o fotos que no son de ninguna toma, tocá **Subir varias**; esas aparecen abajo, en **Otras fotos**. En el celular te deja sacar con la cámara o elegir de la galería.',
            'Antes de subir se abre **Etiquetar fotos**: tocá las que van juntas (por ejemplo las tres de la puerta delantera derecha), elegí la zona (**Puerta delantera derecha**, **Capot**, etc., según el tipo de vehículo) y a todas les queda esa etiqueta; repetí con las demás. **Sin zona** la quita. Si no hace falta, tocá **Subir** directo.',
            'Esperá a que desaparezca el "Subiendo…". El sistema las achica solo, no hace falta mandarlas livianas.',
            'Tocá una foto para verla grande.',
          ],
        },
        {
          kind: 'list',
          items: [
            'Sacale fotos al vehículo cuando entra: sirven ante cualquier reclamo.',
            'La zona se ve debajo de cada foto, en la **Bitácora** (**Foto agregada: Puerta delantera derecha**) y en el portal del cliente. En la recepción pasa igual al sumar **Fotos de cómo entra**: se abre el mismo cuadro y tocás **Agregar**.',
            'Cada orden admite hasta 30 fotos. Si sacás otra foto de una toma que ya tiene, se ve la más nueva y la anterior pasa a **Otras fotos**.',
            'Para borrar una, abrila y tocá **Borrar foto** (lo pueden hacer el dueño y el asesor).',
          ],
        },
        {
          kind: 'warning',
          text: 'El cliente ve las fotos de sus órdenes en el portal. No subas nada que no le mostrarías.',
        },
      ],
    },
    {
      id: 'details',
      title: 'Notas: diagnóstico y notas internas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En la tarjeta **Notas** de la orden está **Kilometraje al ingresar** y, en pestañas, **Qué pide el cliente**, **Diagnóstico** y **Notas internas**. Se pueden cambiar en cualquier estado y no hay botón de guardar: se guardan solas cuando dejás de escribir, o al salir del campo o cambiar de pestaña. Arriba a la derecha de la tarjeta dice **Guardando…** o **Guardado**; si falla, aparece **Reintentar**. Quien no puede editar las órdenes solo las lee.',
        },
        {
          kind: 'warning',
          text: 'El cliente ve en el portal **Qué pide el cliente** (como "Motivo") y el **Diagnóstico**. Las **Notas internas** no las ve nunca: usalas para lo que es solo del taller.',
        },
      ],
    },
    {
      id: 'diagnosis-assistant',
      title: 'Completar el diagnóstico con IA',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En la pestaña **Diagnóstico** de la tarjeta **Notas** contale al asistente lo que encontraste y él lo ordena: propone un diagnóstico prolijo, los hallazgos con su urgencia y trabajos o repuestos del catálogo. Para armarlo mira también lo que la orden ya dice (kilometraje, testigos, qué pidió el cliente, los ítems cargados) y el historial del vehículo. El botón aparece cuando el dueño cargó la clave de Claude del taller y podés editar la orden.',
        },
        {
          kind: 'steps',
          items: [
            'En **Diagnóstico**, escribí o dictá con el micrófono lo que encontraste, con tus palabras: "pastillas al ras, tiene juego la rótula".',
            'Tocá **Completar con IA**. Lo que escribiste se guarda como cualquier nota y el botón dice **Pensando…** unos segundos. Queda apagado si la caja está vacía o pasa de 4000 letras.',
            'Se abre **Diagnóstico sugerido**. Cambiá el **Diagnóstico propuesto** como quieras; si la orden ya tenía uno, arriba lo ves en **Lo que dice ahora**.',
            'Los **Hallazgos** traen su urgencia: **Urgente**, **Pronto** o **Vigilar**. Con **Agregar hallazgos al diagnóstico** tildado, se suman al final del texto como una lista; destildalo si no los querés ahí.',
            'En **Ítems sugeridos** destildá los que no van. Los precios salen del catálogo, la IA no los inventa. Con la orden terminada, entregada o cancelada esta lista no aparece, porque ya no se tocan los ítems.',
            'Tocá **Aplicar** para guardar el texto y sumar a la orden los ítems tildados, o **Cancelar** para dejar todo como estaba.',
          ],
        },
        {
          kind: 'warning',
          text: 'La IA propone y vos confirmás: hasta que tocás **Aplicar** no cambia nada de la orden. Revisá el texto y los ítems antes. Si falla, probá de nuevo o completá el diagnóstico a mano.',
        },
      ],
    },
    {
      id: 'finish',
      title: 'Terminar y entregar',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Revisá que estén todos los trabajos y repuestos con su precio, y los impuestos.',
            'Tocá **Marcar terminada**. Si la orden avisa al cliente y el cliente tiene email y acepta avisos, le llega un mail de que está listo, con el total.',
            'En ese momento el sistema agenda los próximos services según los planes de mantenimiento.',
            'Cuando el cliente lo retira, tocá **Entregar al cliente**.',
          ],
        },
      ],
      links: [{ href: routes.helpTopic('maintenance'), label: 'Cómo se calculan los services' }],
    },
    {
      id: 'notify',
      title: 'Avisos al cliente',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El sistema le manda un email al cliente, solo, cuando la orden cambia de estado. De entrada avisa al pasar a **En trabajo**, **Esperando repuestos** o **Terminada**; el dueño puede sumar **Recibida** o sacar cualquiera en **Taller**, en **Avisos al cliente**. El mail trae un link al portal para ver el detalle.',
        },
        {
          kind: 'list',
          items: [
            'Cada orden tiene el interruptor **Avisos al cliente**, arriba a la derecha de la tarjeta **Bitácora**. Arranca prendido o apagado según **Avisar automáticamente en órdenes nuevas** de Taller, y lo podés cambiar mientras la orden está abierta. Si no se puede cambiar, debajo dice por qué: **Falta su mail**, **La orden ya está terminada** o **Sin permiso**.',
            'Si el cliente pide que le avises, tocá **Avisar ahora**: le manda el mail del estado actual aunque los avisos automáticos estén apagados. Sirve hasta que la orden se entrega o se cancela.',
            'Siempre hace falta que el cliente tenga **Email** y tenga prendido **Acepta avisos de servicio** en su ficha.',
            'La tarjeta **Bitácora** lista, de lo más nuevo a lo más viejo, los cambios de estado (con quién los hizo), las fotos, los avisos que salieron (a qué email, cuándo y si fue automático o quién lo mandó), la última vez que se cargó la recepción y las notas del equipo.',
            'Para dejar una nota, escribila o tocá el micrófono para dictarla al pie de la **Bitácora** y tocá **Agregar nota**. Queda firmada con tu nombre y la hora.',
            'Una nota la edita o la borra (menú **⋯**) solo quien la escribió o el dueño; si se cambió, dice **editado** con la fecha. Los eventos del sistema no se tocan.',
            'Cuando la orden se entrega o se cancela la bitácora queda cerrada: se puede leer, pero no se agregan ni se cambian notas.',
            'Al entregar o cancelar una orden no se manda mail.',
            'Si el mail no sale, el cambio de estado se guarda igual.',
            'Cada vez que la orden vuelve a En trabajo (**Retomar trabajo** o **Reabrir**) se manda otro mail.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Además, en la tarjeta **Cliente** (a la derecha de la orden, y debajo del trabajo en el celular) están **WhatsApp**, que abre WhatsApp con un mensaje según el estado (lo podés cambiar antes de mandarlo), y **Link del portal**, para mandarle el acceso. Si el cliente no tiene teléfono ni mail, la tarjeta avisa que no se le puede avisar que el auto está listo.',
        },
      ],
    },
  ],
};
