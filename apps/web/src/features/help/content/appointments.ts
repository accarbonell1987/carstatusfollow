import { CalendarCheckIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/** Requests from the portal and the shop's answer. Limits mirror the API's appointment rules. */
export const appointmentsTopic: HelpTopic = {
  slug: 'appointments',
  title: 'Turnos',
  summary:
    'Cómo pide turno el cliente y cómo el taller lo confirma, le cambia la hora o lo rechaza.',
  icon: CalendarCheckIcon,
  sections: [
    {
      id: 'customer-request',
      title: 'Cómo pide turno el cliente',
      blocks: [
        {
          kind: 'tip',
          text: 'Los turnos vienen con el portal del cliente, en los planes **Taller** y **Pro** de CarStatus. Con el plan Básico, la sección no aparece en el menú.',
        },
        {
          kind: 'paragraph',
          text: 'El cliente pide turno desde el portal, entrando a su vehículo: con el botón **Pedir turno** o desde un service de **Próximos services**.',
        },
        {
          kind: 'list',
          items: [
            'Elige un día, desde mañana hasta dentro de 2 meses, y si prefiere **a la mañana** o **a la tarde**. La hora exacta la pone el taller.',
            'Cuenta qué necesita.',
            'Puede tener hasta 3 turnos pedidos o confirmados a la vez.',
            'Puede cancelar sus turnos desde el portal mientras no hayan pasado.',
          ],
        },
      ],
    },
    {
      id: 'pending',
      title: 'Ver los pedidos',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En el menú, al lado de **Turnos**, aparece un número con los pedidos que esperan respuesta. Adentro hay tres pestañas:',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Por responder', description: 'Pedidos nuevos que nadie contestó todavía.' },
            { term: 'Confirmados', description: 'Turnos con fecha y hora, de hoy en adelante.' },
            { term: 'Anteriores', description: 'Los que ya pasaron, rechazados o cancelados.' },
          ],
        },
        {
          kind: 'paragraph',
          text: 'Para encontrar el turno de una persona, escribí en el buscador parte de su nombre, su teléfono o la patente. No hace falta poner las tildes, y el teléfono vale con +595, con 0 o sin ninguno. Busca en la pestaña elegida; si no aparece, probá en las otras o tocá **Limpiar búsqueda**.',
        },
      ],
      links: [{ href: routes.appointments, label: 'Ir a Turnos' }],
    },
    {
      id: 'confirm',
      title: 'Confirmar un turno',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'steps',
          items: [
            'En **Por responder**, tocá **Confirmar** en el pedido.',
            'Revisá el **Día** y poné la **Hora** (arranca en 09:00 si pidió mañana y en 14:00 si pidió tarde).',
            'Si querés, escribí un **Mensaje para el cliente**, por ejemplo "traé la cédula verde".',
            'Tocá **Confirmar**.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si el cliente tiene email, le llega un mail con el día y la hora (aunque no acepte avisos de servicio: el turno lo pidió él). Si no tiene, la fila dice **Sin email: avisale vos**; usá el botón **WhatsApp** del turno confirmado.',
        },
        {
          kind: 'tip',
          text: 'La hora se carga con el reloj de la compu o el celular que estás usando. Fijate que esté en la hora del taller.',
        },
      ],
    },
    {
      id: 'change',
      title: 'Cambiar la hora',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'steps',
          items: [
            'En **Confirmados**, tocá **Cambiar hora** en el turno.',
            'Elegí el nuevo día y hora y tocá **Guardar hora**. Si tiene email, al cliente le llega la nueva hora.',
          ],
        },
        {
          kind: 'tip',
          text: 'Si el cliente ya guardó el turno en su calendario desde el portal, esa copia no cambia sola: tiene que tocar **Agregar al calendario** otra vez.',
        },
      ],
    },
    {
      id: 'decline',
      title: 'Rechazar un pedido o cancelar un turno',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Tocá **Rechazar** en un pedido, o **Cancelar** en un turno confirmado.',
            'Escribí un **Motivo para el cliente** si querés, por ejemplo "esa semana no tenemos lugar, ¿te sirve la siguiente?".',
            'Tocá **Rechazar** o **Cancelar turno**.',
          ],
        },
        {
          kind: 'warning',
          text: 'Un turno rechazado o cancelado queda cerrado y no se puede volver a confirmar. El cliente lo ve como "No disponible", recibe un mail si tiene email y puede pedir otro desde el portal.',
        },
      ],
    },
  ],
};
