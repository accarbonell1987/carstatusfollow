import { LEGAL_UPDATED_ON } from '../legal.constants';
import type { LegalDocument } from '../legal.types';

import { routes } from '@/shared';

/**
 * Cookie policy draft. It explains why there is no cookie banner: the app keeps what it needs
 * in localStorage (lib/api/*-token-storage.ts and the theme from @core/shared) and PostHog's
 * anonymous id for usage analytics (lib/analytics.ts), with no advertising and no cross-site
 * tracking. Revisit the banner question if the analytics ever identify people by name.
 */
export const cookiesDocument: LegalDocument = {
  href: routes.legalCookies,
  title: 'Política de cookies',
  summary: 'Qué guarda CarStatus en tu navegador y por qué no hay aviso de cookies.',
  updatedOn: LEGAL_UPDATED_ON,
  isDraft: true,
  sections: [
    {
      id: 'summary',
      title: 'En corto',
      blocks: [
        {
          kind: 'paragraph',
          text: 'CarStatus **no usa cookies de seguimiento ni de publicidad**. Guarda en tu navegador lo necesario para que el sistema funcione y un número al azar para medir cómo se usa, sin saber quién sos. Por eso no te pide aceptar cookies.',
        },
      ],
    },
    {
      id: 'what-is-stored',
      title: 'Qué se guarda en tu navegador',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No son cookies: es el almacenamiento local del navegador (localStorage), que queda en tu dispositivo y no se manda a otros sitios.',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Sesión del personal del taller',
              description:
                'Los accesos que te mantienen adentro del sistema del taller. Se borran al tocar **Salir**.',
            },
            {
              term: 'Sesión del portal',
              description:
                'El acceso del cliente al portal, que dura 90 días. Se borra al tocar **Salir**.',
            },
            {
              term: 'Preferencias de pantalla',
              description: 'El tema claro u oscuro y el color elegidos.',
            },
            {
              term: 'Cambio de precios sin confirmar',
              description:
                'El último cambio de precios de repuestos que se mandó y quedó sin respuesta, para no aplicarlo dos veces. Se borra al saber si se guardó.',
            },
            {
              term: 'Analítica de uso',
              description:
                'Un número al azar que guarda **PostHog** para contar visitas y saber qué pantallas se usan. No lleva tu nombre ni tu email y no se usa en otros sitios.',
            },
          ],
        },
      ],
    },
    {
      id: 'third-parties',
      title: 'Servicios de terceros',
      blocks: [
        {
          kind: 'list',
          items: [
            'El mapa con la ubicación del taller viene de **OpenStreetMap**. Al mostrarlo, tu navegador se conecta a OpenStreetMap, que puede guardar lo que necesite según sus propias reglas.',
            'Los botones para ir hasta el taller abren **Google Maps** y los de WhatsApp abren **WhatsApp**, cada uno con sus propias reglas.',
            'Las tipografías se sirven desde el mismo servidor de CarStatus: no se cargan de Google ni de otro sitio.',
            'La analítica de uso la recibe **PostHog**, con los textos de la pantalla tapados y sin grabar la pantalla.',
          ],
        },
      ],
    },
    {
      id: 'how-to-delete',
      title: 'Cómo borrarlo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tocá **Salir** para cerrar la sesión, o borrá los datos del sitio desde la configuración de tu navegador. Si lo hacés, vas a tener que volver a entrar.',
        },
      ],
    },
  ],
};
