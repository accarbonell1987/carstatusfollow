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
          text: 'La pantalla de inicio cuenta todas las órdenes abiertas del taller, las que están en trabajo, las que esperan repuestos y las terminadas pendientes de entrega. También muestra turnos confirmados para hoy y pedidos por responder. Los números abarcan todo el taller, aunque las listas de abajo muestren solo algunos casos. Debajo de cada número, una línea dice qué significa hoy: cuántas órdenes no se empezaron, cuántas llevan más de 7 días en trabajo o esperando repuestos (en naranja), a qué hora es el próximo turno o si hay pedidos por responder.',
        },
        {
          kind: 'paragraph',
          text: '**Necesita atención** prioriza reparaciones con fecha vencida o en pausa, órdenes esperando repuestos, pedidos de turno y órdenes abiertas hace más tiempo. Una orden antigua no significa que esté vencida. La fecha de apertura o pedido, cuando figura, usa la hora del taller; las fechas estimadas son días del calendario, no horas. Solo se marca vencida una reparación abierta cuya fecha estimada ya pasó. **Agenda de hoy** usa la hora del taller; **Reparaciones abiertas** cuenta etapas completadas, no horas de trabajo. Los estados muestran texto e ícono además del color. Cada fila de **Necesita atención** tiene su botón: **Abrir** lleva a la orden o la reparación y **Responder** a Turnos. En **Agenda de hoy**, **Recibir** abre **Nueva recepción** con el vehículo del turno ya elegido.',
        },
        {
          kind: 'tip',
          text: 'Tocá un número para ir a la pantalla correspondiente. **Ver tablero**, **Todos los turnos** y **Todas las reparaciones** abren las listas completas; arriba está **Abrir tablero** (**Nueva recepción** queda siempre en la barra de arriba), y al pie los accesos rápidos. El resumen no cambia estados: para mover órdenes usá el tablero.',
        },
      ],
      links: [{ href: routes.home, label: 'Ir al resumen' }],
    },
    {
      id: 'charts',
      title: 'Gráficos y estadísticas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Debajo de los números hay gráficos. **Estado de las órdenes** muestra una barra por estado: recibidas, en trabajo, esperando repuestos y listas para entregar. **Carga de trabajo** cuenta las órdenes en trabajo y esperando repuestos según cuántos días llevan en el taller. Abajo, **Cómo viene el taller** junta los gráficos en pestañas; la primera, **Órdenes por semana**, compara abiertas y entregadas en las últimas ocho semanas. Pasá el puntero por una barra para ver el detalle.',
        },
        {
          kind: 'paragraph',
          text: 'Lo que ve cada rol cambia. El dueño ve además las pestañas **Facturación por semana** y **Mano de obra y repuestos**, armados con el total de las órdenes entregadas. El asesor y el dueño ven la pestaña **Turnos de la semana** (confirmados para los próximos siete días, mañana o tarde según la hora del taller) y **Mantenimientos** (avisos vencidos, por vencer y próximos, sin contar los pospuestos). Turnos y mantenimientos aparecen solo si el plan del taller los incluye.',
        },
        {
          kind: 'tip',
          text: 'Las animaciones de las tarjetas son decorativas: el mecánico con el auto en el elevador acompaña a “En trabajo”, la llave a “Esperando repuestos” y el auto que anda a “Listas para entregar”. Si tu sistema tiene activado reducir el movimiento, quedan quietos.',
        },
      ],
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
          text: 'Los accesos para cargar clientes, vehículos u órdenes llevan a sus pantallas: no abren formularios automáticamente.',
        },
      ],
    },
  ],
};
