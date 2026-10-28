import { CalendarClockIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/**
 * Plans, due dates and the call list. Mirrors the API: reminders are scheduled when an order
 * is finished, only for catalog services that have an active plan, or by hand from the plan
 * of one vehicle.
 */
export const maintenanceTopic: HelpTopic = {
  slug: 'maintenance',
  title: 'Mantenimiento',
  summary: 'Planes de service, cuándo vence cada uno y a quién llamar hoy.',
  icon: CalendarClockIcon,
  sections: [
    {
      id: 'how-it-works',
      title: 'Cómo funciona',
      blocks: [
        {
          kind: 'tip',
          text: 'El mantenimiento y los recordatorios vienen con los planes **Taller** y **Pro** de CarStatus. Con el plan Básico, la sección no aparece en el menú.',
        },
        {
          kind: 'steps',
          items: [
            'El dueño arma un **plan** por service: por ejemplo "Cambio de aceite, cada 10.000 km o cada 6 meses".',
            'En una orden se carga ese service como mano de obra, elegido **Del catálogo**.',
            'Al tocar **Marcar terminada**, el sistema agenda el próximo: el kilometraje de la orden más los km del plan, y la fecha de hoy más los meses del plan. Vence lo que llegue primero.',
            'Cuando se acerca, el vehículo aparece en **Mantenimiento**, en **Llamar hoy**.',
          ],
        },
        {
          kind: 'warning',
          text: 'Si el trabajo se escribió a mano y no se eligió del catálogo, o el service no tiene plan, no se agenda nada. Los planes nuevos valen para las órdenes que se terminen de ahí en adelante; para agendar un vehículo sin esperar una orden, cargá **la última vez** en su plan (abajo, en **El plan de un vehículo**).',
        },
        {
          kind: 'paragraph',
          text: 'El kilometraje del vehículo se actualiza solo con el **Kilometraje al ingresar** de cada orden. Si está mal, corregilo editando el vehículo.',
        },
      ],
    },
    {
      id: 'plans',
      title: 'Armar los planes',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Entrá a **Mantenimiento** y pasá a **Planes**.',
            'Tocá **Nuevo plan**.',
            'En **Service** elegí uno del catálogo. Si no está, cargalo antes en **Servicios**.',
            'En **Para** dejá **Todos los vehículos** o elegí un tipo (por ejemplo Moto). Un plan para un tipo le gana al plan general.',
            'Completá **Cada (km)**, **Cada (meses)** o los dos. Dejá **Activo** prendido y tocá **Guardar**.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'En la lista de planes podés pausar uno con el interruptor de **Activo**, editarlo o borrarlo. Un plan pausado no agenda nada nuevo.',
        },
        {
          kind: 'tip',
          text: 'Con **Cargar catálogo sugerido** se suman de una vez los planes más comunes para autos, camionetas, motos y camiones. Entran pausados: prendé con **Activo** los que vayas a usar, porque un plan activo agenda recordatorios para todos los vehículos de ese tipo.',
        },
      ],
      links: [{ href: routes.maintenancePlans, label: 'Ir a Planes' }],
    },
    {
      id: 'vehicle-plan',
      title: 'El plan de un vehículo',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En la ficha de cada vehículo, la tarjeta **Plan de mantenimiento** muestra los services que sigue, de dónde sale cada uno (**Plan del taller** o **Solo este vehículo**) y cuándo le toca. En **Vehículos**, el panel del vehículo elegido muestra los más urgentes y **Ver plan** lleva a la ficha.',
        },
        {
          kind: 'steps',
          items: [
            'Tocá **Agregar service**, elegí uno del catálogo y completá **Cada (km)**, **Cada (meses)** o los dos.',
            'En **Última vez que se hizo** elegí **La sé** y cargá la fecha y el kilometraje, o **No sé**.',
            'Tocá **Guardar**: se agenda el próximo desde esa última vez.',
          ],
        },
        {
          kind: 'list',
          items: [
            '**No sé**: queda **Por vencer** desde hoy y aparece en **Llamar hoy**, para que le preguntes al cliente cuándo lo hizo.',
            'Un service que dice **Sin datos** sigue un plan del taller pero todavía no se hizo en el taller: tocá **Cargar la última vez**.',
            'Con el botón **…** de la fila: **Cambiar intervalo** (vale solo para este vehículo; si ponés los del plan del taller, vuelve a seguir al del taller), **Cargar la última vez** o **Quitar de este vehículo**.',
            '**Quitar de este vehículo** pide confirmación, borra el recordatorio y no lo vuelve a agendar aunque el taller tenga un plan para ese service. Abajo de la tarjeta, **Volver a agregar** lo devuelve.',
          ],
        },
        {
          kind: 'tip',
          text: 'Cambiar un plan del taller no recalcula los recordatorios que ya están agendados: el nuevo intervalo vale desde la próxima orden terminada o la próxima vez que cargues la última vez.',
        },
      ],
      links: [{ href: routes.vehicles, label: 'Ir a Vehículos' }],
    },
    {
      id: 'when-to-call',
      title: 'Cuándo avisar y qué significa cada estado',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En **Planes**, la tarjeta **Cuándo avisar** dice con cuánta anticipación un service pasa a "Llamar hoy": **Km antes** y **Días antes**. Solo el dueño la cambia.',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Vencido', description: 'Ya pasó el kilometraje o la fecha.' },
            {
              term: 'Por vencer',
              description: 'Falta menos que lo configurado en Cuándo avisar.',
            },
            { term: 'Al día', description: 'Todavía falta. Está en la pestaña Próximos.' },
          ],
        },
      ],
    },
    {
      id: 'call-list',
      title: 'La lista de llamados',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El sistema no le manda mails de mantenimiento al cliente: el aviso lo da el taller. En **Mantenimiento** hay tres pestañas: **Llamar hoy**, **Próximos** y **Pospuestos**.',
        },
        {
          kind: 'steps',
          items: [
            'Abrí **Llamar hoy**: arriba están los más urgentes.',
            'Tocá **WhatsApp** en la fila para escribirle con el mensaje armado. Si dice **Sin teléfono**, buscá otro contacto; si dice **No quiere recibir avisos**, no lo molestes.',
            'Con el botón **…** de la fila podés **Posponer** (Una semana, Dos semanas, Un mes o **Elegir fecha…**), **Ver historial del vehículo** o **Descartar**.',
          ],
        },
        {
          kind: 'list',
          items: [
            'Pospuesto: desaparece de Llamar hoy hasta esa fecha. En **Pospuestos**, **Volver a la lista** lo trae antes.',
            'Descartar: sirve si el vehículo ya no viene al taller. Pide confirmación y no se puede deshacer.',
            'Cuando el vehículo vuelve y se termina una orden con ese service, el recordatorio se renueva solo.',
          ],
        },
        {
          kind: 'tip',
          text: 'El cliente también ve sus próximos services en el portal y puede pedir turno desde ahí.',
        },
      ],
      links: [{ href: routes.maintenance, label: 'Ir a Mantenimiento' }],
    },
  ],
};
