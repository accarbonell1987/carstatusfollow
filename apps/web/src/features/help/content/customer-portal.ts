import { SmartphoneIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/**
 * The customer portal from the shop's side: what customers see and how to give them access.
 * Link and session lengths are the API defaults (PORTAL_LINK_TTL_DAYS, PORTAL_SESSION_TTL_DAYS).
 */
export const customerPortalTopic: HelpTopic = {
  slug: 'customer-portal',
  title: 'Portal del cliente',
  summary: 'Qué ve el cliente desde su celular y cómo darle acceso: WhatsApp, email o QR.',
  icon: SmartphoneIcon,
  sections: [
    {
      id: 'what-customers-see',
      title: 'Qué ve el cliente',
      blocks: [
        {
          kind: 'tip',
          text: 'El portal, la etiqueta QR y los mails de estado vienen con los planes **Taller** y **Pro** de CarStatus. Con el plan Básico no se ofrecen el **Link del portal** ni la **Etiqueta QR**, y no salen mails a los clientes.',
        },
        {
          kind: 'paragraph',
          text: 'El portal es una página para el cliente, pensada para el celular y sin contraseña. Muestra solo sus vehículos en este taller:',
        },
        {
          kind: 'list',
          items: [
            'Sus vehículos con la foto de portada, y cuál está ahora en el taller.',
            'La visita en curso, con su avance: Recibido, En reparación (avisa si está esperando repuestos) y Listo para retirar.',
            'Sus reparaciones por etapas, con el avance, cada etapa y su fecha estimada. Lo gastado y el presupuesto, solo si la reparación tiene marcado **Mostrarle los costos al cliente en el portal**.',
            'El motivo, el diagnóstico, los trabajos y repuestos con sus precios, los impuestos y el total.',
            'Las fotos de cada visita, con el botón **Ver fotos**.',
            'El historial de visitas terminadas. En la página del vehículo, las reparaciones y las órdenes van agrupadas en secciones que se abren y se cierran; la que tiene algo en curso arranca abierta.',
            'Los próximos services, con su estado (Vencido, Se acerca o Al día), y sus turnos.',
            'Los datos del taller: logo, nombre, slogan, dirección, teléfono, email, sitio web y el mapa con el botón **Ir ahora**, que le abre Google Maps con el camino hasta el taller.',
          ],
        },
        {
          kind: 'warning',
          text: 'Nunca ve las **Notas internas** de la orden, ni quién trabajó, ni las órdenes o reparaciones canceladas. Todo lo demás de la orden sí: escribí el diagnóstico pensando que lo va a leer.',
        },
      ],
    },
    {
      id: 'share-by-whatsapp',
      title: 'Darle acceso por WhatsApp',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'steps',
          items: [
            'En **Clientes**, tocá el ícono de la cadena en la fila del cliente, o **Link del portal** en su ficha (en el celular, tocá el cliente para abrirla). También está el botón **Link del portal** en la tarjeta **Cliente** de cada orden.',
            'Se abre una ventana con el link y hasta qué día sirve.',
            'Tocá **Enviar por WhatsApp**: se abre WhatsApp con un mensaje listo y el link. O tocá **Copiar** para pegarlo donde quieras.',
          ],
        },
        {
          kind: 'tip',
          text: 'Mandalo solo al cliente: quien tenga el link puede ver sus vehículos. Cada vez que abrís la ventana se genera un link nuevo; los anteriores siguen sirviendo hasta que vencen.',
        },
      ],
      links: [{ href: routes.customers, label: 'Ir a Clientes' }],
    },
    {
      id: 'qr-and-email',
      title: 'Etiqueta QR y link por email',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Imprimí la etiqueta QR desde **Vehículos** y pegala en el vehículo.',
            'El cliente la escanea con la cámara del celular y ve el vehículo con el nombre del taller.',
            'Escribe su email y toca **Mandame el link**. En unos minutos le llega un mail para entrar (que mire también en spam).',
          ],
        },
        {
          kind: 'list',
          items: [
            'Solo le llega si escribe el mismo email que está en su ficha de cliente.',
            'Si el taller no tiene su email, la página le dice que pida el link por WhatsApp.',
            'Se puede pedir como mucho una vez por minuto.',
            'Los mails de cambio de estado de una orden también traen un link para entrar.',
          ],
        },
      ],
      links: [{ href: routes.vehicles, label: 'Ir a Vehículos' }],
    },
    {
      id: 'how-long',
      title: 'Cuánto dura el acceso',
      blocks: [
        {
          kind: 'list',
          items: [
            'El link sirve 7 días y se puede abrir varias veces en ese tiempo.',
            'Cuando el cliente lo abre, ese celular o compu queda adentro por 90 días.',
            'En otro celular, o pasados los 90 días, tiene que abrir un link vigente o pedir uno nuevo (por el QR o al taller).',
            'Con **Salir** cierra la sesión en ese dispositivo.',
          ],
        },
      ],
    },
    {
      id: 'appointments',
      title: 'Turnos desde el portal',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Desde el portal el cliente pide turno con día y mañana o tarde; el taller lo confirma con la hora exacta en **Turnos**.',
        },
      ],
      links: [
        { href: routes.helpTopic('appointments'), label: 'Ver cómo se responden los turnos' },
      ],
    },
    {
      id: 'customer-help',
      title: 'Ayuda para el cliente',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El portal tiene su propia página de ayuda, en palabras para el cliente. Podés mandarle ese link si tiene dudas.',
        },
      ],
      links: [{ href: routes.portalHelp, label: 'Ver la ayuda del portal' }],
    },
  ],
};
