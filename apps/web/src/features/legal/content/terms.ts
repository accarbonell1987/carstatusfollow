import { LEGAL_CONTACT_EMAIL, LEGAL_UPDATED_ON } from '../legal.constants';
import type { LegalDocument } from '../legal.types';

import { routes } from '@/shared';

/**
 * Terms of use draft: what the shop accepts by using CarStatus, and the few rules for its
 * staff and its customers in the portal. The shop/processor split matches the privacy policy.
 */
export const termsDocument: LegalDocument = {
  href: routes.legalTerms,
  title: 'Términos y condiciones',
  summary: 'Las reglas de uso de CarStatus para los talleres, su personal y sus clientes.',
  updatedOn: LEGAL_UPDATED_ON,
  isDraft: true,
  sections: [
    {
      id: 'service',
      title: 'Qué es CarStatus',
      blocks: [
        {
          kind: 'paragraph',
          text: 'CarStatus es un sistema para talleres de vehículos: clientes, vehículos, órdenes de servicio con fotos, recordatorios de mantenimiento y turnos, más un portal donde cada cliente sigue su vehículo desde el celular. Al usarlo aceptás estos términos.',
        },
      ],
    },
    {
      id: 'accounts',
      title: 'Cuentas y acceso',
      blocks: [
        {
          kind: 'list',
          items: [
            'Cada persona del taller entra con su propia cuenta. Cuidá tu contraseña y no la compartas.',
            'El dueño del taller decide quién entra y con qué rol, y es quien quita el acceso a quien ya no trabaja ahí.',
            'El link del portal es personal: quien lo tenga puede entrar mientras sirva (7 días). Si lo abriste en un dispositivo ajeno, tocá **Salir** al terminar.',
          ],
        },
      ],
    },
    {
      id: 'shop-responsibilities',
      title: 'Lo que le toca al taller',
      blocks: [
        {
          kind: 'list',
          items: [
            'Que lo que carga sea correcto: datos de clientes y vehículos, diagnósticos, precios y fotos.',
            'Tener el consentimiento de sus clientes para cargar sus datos y mandarles avisos.',
            'Atender los pedidos de sus clientes sobre sus datos (ver, corregir o borrar).',
            'No cargar nada ilegal, ofensivo o que no tenga derecho a usar.',
          ],
        },
        {
          kind: 'warning',
          text: 'Los montos de las órdenes son informativos: CarStatus no emite facturas ni comprobantes fiscales.',
        },
      ],
    },
    {
      id: 'personal-data',
      title: 'Datos personales',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El taller es el responsable de los datos de sus clientes y CarStatus es el encargado del tratamiento: los guarda y procesa solo para prestarle el servicio al taller, siguiendo sus indicaciones. El detalle está en la Política de privacidad.',
        },
      ],
      links: [{ href: routes.legalPrivacy, label: 'Ver la Política de privacidad' }],
    },
    {
      id: 'as-is',
      title: 'El servicio, tal como está',
      blocks: [
        {
          kind: 'list',
          items: [
            'CarStatus se ofrece tal como está. Se trabaja para que funcione siempre, pero puede haber cortes por mantenimiento o problemas del servidor o de los proveedores.',
            'Ante un problema se hace lo posible por recuperar los datos, pero conviene que el taller guarde por su cuenta lo que sea crítico para su negocio (por ejemplo, el PDF del historial de un vehículo).',
            'Las funciones pueden cambiar con el tiempo; cuando un cambio afecte cómo trabaja el taller, se avisa antes.',
          ],
        },
      ],
    },
    {
      id: 'liability',
      title: 'Responsabilidad',
      blocks: [
        {
          kind: 'paragraph',
          text: 'CarStatus no responde por decisiones tomadas con datos que cargó el taller, ni por el trabajo hecho en los vehículos, ni por daños indirectos o lucro cesante derivados del uso o de un corte del servicio, en la medida en que la ley lo permita.',
        },
      ],
    },
    {
      id: 'end-of-service',
      title: 'Cambios y fin del servicio',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Estos términos pueden cambiar; cuando cambien se actualiza la fecha de arriba. Si un taller deja de usar CarStatus, se acuerda con él cómo se le entregan sus datos y cuándo se borran.',
        },
      ],
    },
    {
      id: 'law',
      title: 'Ley aplicable y contacto',
      blocks: [
        {
          kind: 'paragraph',
          text: `Estos términos se rigen por las leyes de la República del Paraguay. Para consultas, escribí a **${LEGAL_CONTACT_EMAIL}**.`,
        },
      ],
    },
  ],
};
