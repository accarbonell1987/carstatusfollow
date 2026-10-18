import { LayoutDashboardIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/** Operational home, not a second board or an editable schedule. */
export const dashboardTopic: HelpTopic = {
  slug: 'dashboard',
  title: 'Resumen del taller',
  summary: 'Cómo leer los pendientes, turnos y etapas de reparación al entrar.',
  icon: LayoutDashboardIcon,
  sections: [
    {
      id: 'overview',
      title: 'Qué muestra el resumen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La pantalla de inicio cuenta todas las órdenes abiertas del taller, las que están en trabajo, las que esperan repuestos y las terminadas pendientes de entrega. También muestra turnos confirmados para hoy y pedidos por responder. Los números abarcan todo el taller, aunque las listas de abajo muestren solo algunos casos.',
        },
        {
          kind: 'paragraph',
          text: '**Necesita atención** prioriza reparaciones con fecha vencida o en pausa, órdenes esperando repuestos, pedidos de turno y órdenes abiertas hace más tiempo. Una orden antigua no significa que esté vencida. La fecha de apertura o pedido, cuando figura, usa la hora del taller; las fechas estimadas son días del calendario, no horas. Solo se marca vencida una reparación abierta cuya fecha estimada ya pasó. **Agenda de hoy** usa la hora del taller; **Reparaciones abiertas** cuenta etapas completadas, no horas de trabajo. Los estados muestran texto e ícono además del color.',
        },
        {
          kind: 'tip',
          text: 'Tocá un número o una fila para ir a la pantalla correspondiente. Los enlaces de “Ver todos” abren las listas completas. El resumen no cambia estados: para mover órdenes usá el tablero.',
        },
      ],
      links: [{ href: routes.home, label: 'Ir al resumen' }],
    },
    {
      id: 'refresh',
      title: 'Actualizar y solucionar errores',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tocá **Actualizar** para pedir datos nuevos. Debajo del resumen figura cuándo se actualizó y el día y la zona horaria del taller. Si falla la actualización, vas a ver un aviso y los últimos datos disponibles, no números en cero; tocá **Reintentar**. Si falla la primera carga, no aparecen cifras hasta que se pueda cargar.',
        },
        {
          kind: 'paragraph',
          text: 'Los accesos para cargar clientes, vehículos u órdenes llevan a sus pantallas: no abren formularios automáticamente. El mecánico puede consultar el resumen, pero no ve los accesos de creación que corresponden a recepción y al dueño.',
        },
      ],
    },
  ],
};
