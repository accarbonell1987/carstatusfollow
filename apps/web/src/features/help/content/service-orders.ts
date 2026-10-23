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
    'Abrir una orden, la recepción con IA, los estados, trabajos y precios, fotos, terminar y avisar al cliente.',
  icon: ClipboardListIcon,
  sections: [
    {
      id: 'open',
      title: 'Abrir una orden',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cada vez que un vehículo entra al taller se abre una orden. Si el vehículo todavía no está cargado, cargalo primero en **Vehículos**.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Órdenes** y tocá **Nueva orden**.',
            'En **Vehículo** buscalo por patente, marca o dueño y elegilo. El cliente de la orden es el dueño actual del vehículo.',
            'Anotá el **Kilometraje al ingresar**: con ese dato se calculan los próximos services.',
            'En **Qué pide el cliente** escribí el motivo con sus palabras (por ejemplo "ruido al frenar").',
            'Si querés, abrí **Recepción (opcional)** y anotá cómo llegó el vehículo (ver abajo). También se puede completar después, en la orden.',
            'Tocá **Abrir orden**. Se abre la pantalla de la orden, con su número.',
          ],
        },
      ],
      links: [{ href: routes.serviceOrders, label: 'Ir a Órdenes' }],
    },
    {
      id: 'assistant',
      title: 'Recepción con IA: el asistente arma la orden',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En vez de llenar la orden a mano, contale al asistente qué trae el vehículo y sacale fotos. Arma la orden con el vehículo, el kilometraje, el pedido del cliente, la recepción y los trabajos y repuestos del catálogo. Nada se guarda hasta que vos la abrís.',
        },
        {
          kind: 'steps',
          items: [
            'Tocá **Nueva recepción**, arriba a la derecha en cualquier pantalla, o entrá a **Órdenes** y tocá **Recepción con IA**.',
            'Contá lo que pide el cliente y lo que ves: patente, marca, golpes, lo que deja adentro. Si el taller tiene notas de voz, tocá **Grabar nota de voz** (hasta 3 minutos), después **Detener**, y escuchala antes de mandar; si querés, sumá algo en **Algo más por escrito**. Si no, escribilo en **Qué trae el vehículo** o tocá **Dictar** y hablá: lo va escribiendo solo y sigue escuchando en las pausas hasta que tocás **Dejar de dictar**.',
            'Con **Agregar fotos** sumá hasta 10: el tablero (kilometraje, combustible y testigos), la patente y los golpes.',
            'Tocá **Armar la orden**. En unos segundos se abre **Nueva orden** ya llena.',
            'Revisá lo que dice el cuadro **Lo armó el asistente**: qué sacó de las fotos o del historial y qué conviene preguntar. Corregí lo que haga falta.',
            'En **Trabajos y repuestos a sumar** destildá lo que no va. Los precios salen del catálogo; lo que el catálogo no tiene aparece como **Nuevo, sin precio** y entra en 0 para que le pongas precio en la orden.',
            'Tocá **Abrir orden**. Los trabajos, los repuestos y las fotos se suman solos, y la recepción queda marcada como **Dictada** con lo que dijiste y escribiste. La nota de voz se puede volver a escuchar desde la tarjeta **Recepción** de la orden durante 90 días.',
          ],
        },
        {
          kind: 'tip',
          text: 'Si el vehículo no está cargado, el asistente avisa la patente y el modelo que leyó: cargalo en **Vehículos** y después elegilo en la orden. El asistente nunca inventa precios ni vehículos.',
        },
        {
          kind: 'paragraph',
          text: 'Para usarlo, el dueño tiene que cargar la clave de Claude del taller en **Taller** → **Asistente de recepción**. Sin clave, el botón explica cómo prenderlo. **Dictar** anda en Chrome, Edge y Safari; en otros navegadores usá el micrófono del teclado.',
        },
      ],
      links: [{ href: routes.helpTopic('shop-setup'), label: 'Cómo prender el asistente' }],
    },
    {
      id: 'intake',
      title: 'Recepción: cómo llegó el vehículo',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La tarjeta **Recepción** de la orden guarda lo que se revisa al recibir el vehículo. Sirve ante cualquier reclamo ("el raspón ya estaba") y queda en el historial del vehículo.',
        },
        {
          kind: 'list',
          items: [
            '**Combustible**: un reloj con aguja. Elegí debajo el nivel que marca el tablero, de **Reserva** a **Lleno**, y la aguja se mueve.',
            '**Testigos encendidos**: tocá cada luz que está prendida (Motor, Aceite, Batería, Frenos, ABS, Airbag, Temperatura, Presión de cubiertas); la que está prendida se resalta.',
            '**Daños que ya tenía**: un auto visto desde arriba. Tocá la parte donde hay un golpe, raspón o rotura (paragolpes, capot, puertas, techo…): queda marcada con un número, y abajo escribís qué se ve (hasta 200 letras). Tocá de nuevo la marca para sacarla. Conviene sacarle una foto también. En las órdenes viejas, el texto de antes aparece como **Notas anteriores**.',
            '**Lo que deja el cliente**: objetos que quedan adentro del vehículo.',
            '**Otras observaciones**: cualquier otra cosa que quieras dejar anotada.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No hay botón de guardar: la recepción se guarda sola cuando dejás de tocar o escribir, y arriba a la derecha dice **Guardando…** o **Guardado** (si falla, **Reintentar**). Abajo del título queda quién la cargó y cuándo. Todos los campos son opcionales y se pueden corregir cuando quieras. Cuando la orden ya pasó de **Recibida**, la tarjeta se muestra como un resumen para leer; tocá **Editar recepción** para cambiarla. A la derecha de la orden, el cuadro **Recepción** resume combustible, testigos y daños, y **Ver / editar** te lleva a la tarjeta.',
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
            'Esperá a que desaparezca el "Subiendo…". El sistema las achica solo, no hace falta mandarlas livianas.',
            'Tocá una foto para verla grande.',
          ],
        },
        {
          kind: 'list',
          items: [
            'Sacale fotos al vehículo cuando entra: sirven ante cualquier reclamo.',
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
            'Cada orden tiene **Avisar al cliente en esta orden**, arriba a la derecha de la tarjeta **Actividad**. Arranca prendido o apagado según **Avisar automáticamente en órdenes nuevas** de Taller, y lo podés cambiar mientras la orden está abierta. Si no se puede cambiar, debajo dice por qué: **Falta su mail**, **La orden ya está terminada** o **Sin permiso**.',
            'Si el cliente pide que le avises, tocá **Enviar aviso ahora**: le manda el mail del estado actual aunque los avisos automáticos estén apagados. Sirve hasta que la orden se entrega o se cancela.',
            'Siempre hace falta que el cliente tenga **Email** y tenga prendido **Acepta avisos de servicio** en su ficha.',
            'La tarjeta **Actividad** lista, de lo más nuevo a lo más viejo, los cambios de estado (con quién los hizo), las fotos, los avisos que salieron (a qué email, cuándo y si fue automático o quién lo mandó) y la última vez que se cargó la recepción.',
            'Al entregar o cancelar una orden no se manda mail.',
            'Si el mail no sale, el cambio de estado se guarda igual.',
            'Cada vez que la orden vuelve a En trabajo (**Retomar trabajo** o **Reabrir**) se manda otro mail.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Además, en la tarjeta **Cliente** (a la derecha de la orden, y debajo del trabajo en el celular) están **Avisar por WhatsApp**, que abre WhatsApp con un mensaje según el estado (lo podés cambiar antes de mandarlo), y **Link del portal**, para mandarle el acceso. Si el cliente no tiene teléfono ni mail, la tarjeta avisa que no se le puede avisar que el auto está listo.',
        },
      ],
    },
  ],
};
