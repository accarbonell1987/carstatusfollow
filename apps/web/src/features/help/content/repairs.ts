import { HammerIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/**
 * Long repairs split into stages. The states mirror stageStateOf and repairStatusOf in the
 * API; the buttons mirror the repair-jobs feature.
 */
export const repairsTopic: HelpTopic = {
  slug: 'repairs',
  title: 'Reparaciones por etapas',
  summary:
    'Trabajos largos divididos en etapas, cada una con su orden, y cómo los sigue el cliente.',
  icon: HammerIcon,
  sections: [
    {
      id: 'what',
      title: 'Qué es una reparación',
      blocks: [
        {
          kind: 'tip',
          text: 'Las reparaciones por etapas vienen con el plan **Pro** de CarStatus. Con otro plan, la sección no aparece en el menú.',
        },
        {
          kind: 'paragraph',
          text: 'Algunos trabajos llevan semanas y varios pasos: un motor con el cigüeñal fundido se desarma, se manda a rectificar, se arma y se prueba. Una **reparación** junta esos pasos como **etapas**, y cada etapa tiene su propia **orden** con sus trabajos y repuestos.',
        },
        {
          kind: 'paragraph',
          text: 'El avance, el estado de cada etapa y lo gastado salen solos de las órdenes: no hay que actualizarlos a mano. Cuando una orden pasa a **En trabajo**, su etapa queda **En curso**; cuando se termina, la etapa queda **Hecha**.',
        },
      ],
    },
    {
      id: 'open',
      title: 'Abrir una reparación',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Entrá a **Reparaciones** y tocá **Nueva reparación**. También podés hacerlo desde la pantalla del vehículo, con **Nueva reparación** en la tarjeta **Reparaciones**: el vehículo ya viene elegido.',
            'Si ya tenés una plantilla para este trabajo, elegila en **Empezar desde una plantilla**: completa qué se repara, la explicación y las etapas. Después podés cambiar lo que haga falta.',
            'Elegí el **Vehículo** y escribí **Qué se repara** (por ejemplo "Motor: cigüeñal fundido").',
            'En **Explicación para el cliente** contá el trabajo con palabras simples: es lo que ve en el portal.',
            'Cargá las **Etapas** en orden, con un monto estimado si ya lo tenés. Vienen tres de ejemplo que podés cambiar o quitar.',
            'Dejá marcado **Mostrarle los costos al cliente en el portal** si querés que vea lo estimado y lo gastado. Se puede cambiar después.',
            'Tocá **Abrir reparación**.',
          ],
        },
      ],
      links: [{ href: routes.repairJobs, label: 'Ir a Reparaciones' }],
    },
    {
      id: 'templates',
      title: 'Plantillas de etapas',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Una **plantilla** guarda las etapas de un trabajo que hacés seguido, con sus montos estimados, notas para el cliente y cuáles se hacen afuera del taller. Al abrir una reparación la elegís y arranca con esas etapas. Las fechas y las órdenes no van en la plantilla: son de cada reparación.',
        },
        {
          kind: 'steps',
          items: [
            'Desde una reparación ya cargada, tocá **Guardar como plantilla** en la tarjeta **Plantilla** de la derecha (o en el menú **⋯**). Ponele un nombre y tocá **Guardar plantilla**. Las etapas salteadas quedan afuera.',
            'O entrá a **Plantillas** (menú **Configuración**) y tocá **Nueva plantilla** para armarla desde cero.',
            'El dueño también puede tocar **Cargar catálogo sugerido** en **Plantillas** para sumar las de los trabajos más comunes, sin montos para que pongas los tuyos.',
            'En **Plantillas** podés editar o borrar cada una con los botones de su tarjeta.',
          ],
        },
        {
          kind: 'tip',
          text: 'Cambiar o borrar una plantilla no toca las reparaciones que ya abriste con ella: las etapas se copian al abrirla.',
        },
      ],
      links: [{ href: routes.repairTemplates, label: 'Ir a Plantillas' }],
    },
    {
      id: 'stages',
      title: 'Las etapas y sus órdenes',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Las etapas se ven en una línea de arriba hacia abajo, como en el panel de la lista: cada una con su estado, su fecha y su monto (el de su orden, o el estimado con "~"). Cuando arranca una etapa, tocá **Abrir orden de la etapa** debajo de ella, o el botón **Abrir orden de …** arriba a la derecha, que abre la de la etapa en la que está la reparación. Para usar una orden abierta antes, por ejemplo la del diagnóstico, tocá **Vincular una**. Solo se pueden usar órdenes del mismo vehículo, y cada orden va en una sola etapa. En una etapa con orden, tocá **Orden #…** para ir a ella.',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Pendiente', description: 'Todavía no tiene orden, o su orden está Recibida.' },
            { term: 'En curso', description: 'Su orden está En trabajo.' },
            { term: 'Esperando repuestos', description: 'Su orden está esperando repuestos.' },
            { term: 'Hecha', description: 'Su orden está Terminada o Entregada.' },
            {
              term: 'Salteada',
              description:
                'No se va a hacer, o su orden se canceló. No cuenta para el avance ni para lo estimado.',
            },
          ],
        },
        {
          kind: 'paragraph',
          text: 'El menú **⋯** de cada etapa tiene **Editar etapa** (título, nota para el cliente, monto y fecha estimados, y si se hace afuera del taller), **Subir** y **Bajar**, **Saltear etapa** y **Borrar etapa**. Saltear y borrar solo aparecen mientras la etapa no tiene orden.',
        },
        {
          kind: 'tip',
          text: 'Marcá **Se hace afuera del taller** en las etapas que van a la tornería o la rectificadora: el cliente lo ve y entiende por qué el auto no avanza en el taller.',
        },
        {
          kind: 'warning',
          text: '**Desvincular orden** lo puede hacer solo el dueño. La orden no se borra: queda suelta y la etapa vuelve a Pendiente.',
        },
      ],
    },
    {
      id: 'status',
      title: 'Pausar, terminar y cancelar',
      blocks: [
        {
          kind: 'terms',
          items: [
            {
              term: 'En curso',
              description: 'Hay etapas por hacer. Es el estado normal.',
            },
            {
              term: 'Pausada',
              description:
                'Con **Pausar** escribís el motivo (por ejemplo "esperando que el cliente apruebe el presupuesto"). Se ve arriba de la reparación. **Reanudar** la vuelve a En curso.',
            },
            {
              term: 'Terminada',
              description: 'Todas las etapas quedaron Hechas o Salteadas. Pasa sola.',
            },
            {
              term: 'Cancelada',
              description:
                'Con **Cancelar reparación**, debajo de los botones de arriba. Mientras está cancelada no se puede cambiar; **Reabrir**, en el menú **⋯**, la vuelve atrás.',
            },
          ],
        },
        {
          kind: 'warning',
          text: '**Borrar reparación** lo puede hacer solo el dueño, y solo si ninguna etapa tiene orden. Si ya hubo órdenes, cancelala.',
        },
      ],
    },
    {
      id: 'follow',
      title: 'Seguirla desde otras pantallas',
      blocks: [
        {
          kind: 'list',
          items: [
            'La lista de **Reparaciones** muestra primero las que están en el taller, con las pausadas y las atrasadas adelante. Una etapa está **atrasada** cuando pasó su fecha estimada y no está hecha. Arriba elegís el estado (**En el taller**, **En curso**, **Pausadas**, **Terminadas**, **Canceladas** o **Todas**) y podés quedarte solo con las **Atrasadas** o las que están **Afuera del taller**.',
            'Tocá una reparación de la lista para ver a la derecha sus etapas, lo gastado y los botones **WhatsApp** y **Abrir** (en el celular se abre a pantalla completa).',
            'La pantalla de una orden que es parte de una reparación dice arriba en qué etapa está, con un link a la reparación.',
            'En el **Tablero**, esas órdenes llevan una etiqueta con el número de reparación y la etapa.',
            'La pantalla del vehículo muestra sus últimas reparaciones.',
            'Con **Link del portal** o el botón de WhatsApp le mandás al cliente el estado de la reparación.',
          ],
        },
      ],
    },
    {
      id: 'customer',
      title: 'Lo que ve el cliente',
      blocks: [
        {
          kind: 'list',
          items: [
            'En el portal, la página de su vehículo muestra la reparación arriba de todo: el avance, cada etapa con su estado y fecha estimada, la **Explicación para el cliente**, la **Nota para el cliente** de cada etapa y las que se hacen afuera del taller.',
            'Ve lo gastado por etapa y el presupuesto solo si la reparación tiene marcado **Mostrarle los costos al cliente en el portal**. Lo cambiás con **Editar datos**, en el menú **⋯** de arriba.',
            'Si la pausás, ve el motivo. Las reparaciones canceladas no le aparecen.',
            'Cuando la orden de una etapa pasa a **En trabajo**, **Esperando repuestos** o **Terminada**, le llega un mail que dice en qué etapa va, en lugar del mail de la orden. Con la última etapa le avisa que el vehículo está listo. Igual que con las órdenes, solo si tiene email y acepta avisos.',
          ],
        },
      ],
    },
  ],
};
