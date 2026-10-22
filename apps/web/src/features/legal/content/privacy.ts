import { LEGAL_CONTACT_EMAIL, LEGAL_UPDATED_ON } from '../legal.constants';
import type { LegalDocument } from '../legal.types';

import { routes } from '@/shared';

/**
 * Privacy policy draft. Describes what the system really stores and who sees it; keep it in
 * step with the schema, the mail messages and the storage keys when they change. Lengths are
 * the API defaults (PORTAL_LINK_TTL_DAYS, PORTAL_SESSION_TTL_DAYS, REFRESH_TOKEN_TTL_DAYS).
 */
export const privacyDocument: LegalDocument = {
  href: routes.legalPrivacy,
  title: 'Política de privacidad',
  summary:
    'Qué datos guarda CarStatus, para qué, quién los ve y cómo pedir que los corrijan o borren.',
  updatedOn: LEGAL_UPDATED_ON,
  isDraft: true,
  sections: [
    {
      id: 'roles',
      title: 'Quién es quién',
      blocks: [
        {
          kind: 'paragraph',
          text: 'CarStatus es un sistema que usan los talleres de vehículos para llevar sus clientes, vehículos, órdenes de servicio, fotos, recordatorios de mantenimiento y turnos, con un portal donde cada cliente sigue lo suyo.',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'El taller es el responsable de tus datos',
              description:
                'Decide qué datos carga, para qué los usa y a quién se los muestra. Si sos cliente de un taller, tu relación es con ese taller.',
            },
            {
              term: 'CarStatus es el encargado del tratamiento',
              description:
                'Guarda y procesa los datos por cuenta del taller, solo para prestarle el servicio. No los usa para nada propio, no los vende y no los cruza con los de otros talleres.',
            },
          ],
        },
      ],
    },
    {
      id: 'data',
      title: 'Qué datos se guardan',
      blocks: [
        {
          kind: 'terms',
          items: [
            {
              term: 'De los clientes',
              description:
                'Nombre, documento, email, teléfono, dirección, notas del taller y si acepta recibir avisos.',
            },
            {
              term: 'De los vehículos',
              description:
                'Patente, marca, modelo, año, color, número de chasis (VIN), kilometraje o uso, notas y fotos.',
            },
            {
              term: 'Del trabajo del taller',
              description:
                'Órdenes de servicio con su diagnóstico, trabajos, repuestos, precios y fotos; el historial de cada vehículo, los próximos mantenimientos y los turnos pedidos.',
            },
            {
              term: 'Del personal del taller',
              description:
                'Nombre, email, contraseña (guardada como un resumen irreversible, nunca en texto) y rol en cada taller.',
            },
            {
              term: 'Técnicos',
              description:
                'Las sesiones abiertas y los links de acceso al portal, para saber quién entró y cerrar el acceso cuando corresponde.',
            },
            {
              term: 'De uso',
              description:
                'Qué días entró cada persona y por qué camino llegó el cliente al portal (un email, un link del taller o el QR), y qué pantallas y botones se usan. Se guardan con un número interno, sin nombres, emails ni patentes.',
            },
          ],
        },
        {
          kind: 'paragraph',
          text: 'No se guardan datos de tarjetas ni de pagos, y no se registra la ubicación de las personas.',
        },
      ],
    },
    {
      id: 'purposes',
      title: 'Para qué se usan',
      blocks: [
        {
          kind: 'list',
          items: [
            'Llevar el historial de mantenimiento de cada vehículo y las órdenes de trabajo.',
            'Mostrarle a cada cliente, en el portal, sus vehículos, sus visitas, sus fotos y sus turnos.',
            'Mandar por email el link para entrar al portal, los avisos de cómo va el vehículo (solo si el cliente acepta avisos) y la respuesta a un turno pedido.',
            'Avisarle al taller qué vehículos tienen un mantenimiento próximo o vencido.',
            'Medir cuánto y cómo se usa CarStatus, para mejorarlo y para saber qué partes le sirven a cada taller.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No se usan para publicidad, no se arman perfiles y no se comparten con otros talleres.',
        },
      ],
    },
    {
      id: 'consent',
      title: 'Consentimiento',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El taller pide tu consentimiento al cargar tus datos, de forma clara e informada. Al pedir el link del portal aceptás esta política. Podés retirar el consentimiento cuando quieras, por ejemplo para dejar de recibir avisos por email: pedíselo al taller.',
        },
      ],
    },
    {
      id: 'who-sees-it',
      title: 'Quién ve los datos',
      blocks: [
        {
          kind: 'list',
          items: [
            'El personal del taller, según su rol (dueño o asesor).',
            'El cliente, en el portal, solo lo suyo. Nunca ve las notas internas del taller.',
            'Quien tenga un link del portal mientras sirve (7 días): no lo reenvíes.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Para funcionar, CarStatus usa estos proveedores:',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Hostinger (servidor)',
              description:
                'El servidor donde corre el sistema y se guardan la base de datos y las fotos.',
            },
            {
              term: 'Hostinger (correo)',
              description: 'El servicio que manda los emails del sistema.',
            },
            {
              term: 'OpenStreetMap',
              description:
                'El mapa con la ubicación del taller. Al mostrarlo, tu navegador se conecta a OpenStreetMap, que recibe tu dirección IP. El botón para ir hasta el taller abre Google Maps.',
            },
            {
              term: 'WhatsApp',
              description:
                'Los botones de WhatsApp abren tu propia app; lo que mandes desde ahí queda sujeto a las reglas de WhatsApp.',
            },
            {
              term: 'Anthropic (asistente de recepción, si el taller lo usa)',
              description:
                'Cuando el taller arma una orden o resume el historial de un vehículo con el asistente, lo que se escribió o dictó, las fotos y el historial del vehículo van a Claude, de Anthropic, con la cuenta del propio taller. Lo que propone queda guardado junto a la orden o al vehículo.',
            },
            {
              term: 'OpenAI o Deepgram (notas de voz y lectura en voz alta, si el taller las usa)',
              description:
                'Si el taller graba la recepción en una nota de voz, el audio va al proveedor que eligió, con la cuenta del propio taller, para pasarlo a texto. Si elige una voz de OpenAI para escuchar el resumen del historial, el texto del resumen va a OpenAI para leerlo en voz alta. Con el dictado y la voz del celular, lo procesa el navegador o el teléfono según sus propias reglas.',
            },
            {
              term: 'PostHog (analítica de uso)',
              description:
                'Recibe qué pantallas se abren y qué botones se tocan, con los textos de la pantalla tapados. Al personal lo identifica con un número interno y al cliente no lo identifica. No graba la pantalla.',
            },
          ],
        },
      ],
    },
    {
      id: 'retention',
      title: 'Cuánto tiempo se guardan',
      blocks: [
        {
          kind: 'list',
          items: [
            'Los datos de clientes y vehículos, mientras el taller los tenga cargados. El historial de servicio se conserva como registro del vehículo hasta que el taller lo borre o se pida su supresión cuando corresponda.',
            'Las notas de voz de la recepción se borran a los 90 días; lo que se dijo queda escrito en la orden.',
            'El link del portal sirve 7 días; la sesión del portal dura 90 días o hasta tocar **Salir**.',
            'La sesión del personal se renueva sola hasta 30 días sin entrar, o hasta tocar **Salir**.',
            'Si un taller deja de usar CarStatus, se acuerda con él cómo se le entregan sus datos y cuándo se borran.',
          ],
        },
      ],
    },
    {
      id: 'security',
      title: 'Cómo se cuidan',
      blocks: [
        {
          kind: 'list',
          items: [
            'Todo viaja cifrado (HTTPS).',
            'Las contraseñas y los accesos se guardan como un resumen irreversible (hash): ni el taller ni CarStatus pueden leerlos.',
            'Cada persona del taller ve solo lo que permite su rol, y cada taller ve solo sus datos.',
            'Las fotos se abren con links que vencen a la hora.',
          ],
        },
      ],
    },
    {
      id: 'rights',
      title: 'Tus derechos y cómo ejercerlos',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La Ley N.º 7593/2025 de Protección de Datos Personales de Paraguay rige plenamente desde fines de 2027; CarStatus ya sigue sus principios. Tenés derecho a:',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Acceso', description: 'Saber qué datos tuyos hay y pedir una copia.' },
            { term: 'Rectificación', description: 'Corregir los que estén mal o incompletos.' },
            {
              term: 'Supresión',
              description:
                'Pedir que se borren cuando ya no hagan falta o retires tu consentimiento.',
            },
            { term: 'Oposición', description: 'Pedir que no se usen para algo en particular.' },
          ],
        },
        {
          kind: 'steps',
          items: [
            'Pedíselo primero al taller, que es el responsable de tus datos: por los medios de contacto que figuran en el portal.',
            `Si el taller no te responde, o tu consulta es sobre CarStatus, escribí a **${LEGAL_CONTACT_EMAIL}**.`,
          ],
        },
      ],
    },
    {
      id: 'changes',
      title: 'Cambios a esta política',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cuando cambie, se actualiza la fecha de arriba. Si el cambio es importante, el taller te avisa.',
        },
      ],
    },
  ],
};
