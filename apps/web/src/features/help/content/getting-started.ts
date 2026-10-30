import { RocketIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

/** Signing in through the hub, the three roles and the person's own account. Mirrors usePermissions. */
export const gettingStartedTopic: HelpTopic = {
  slug: 'getting-started',
  title: 'Primeros pasos',
  summary:
    'Cómo entrar desde Corehub, qué puede hacer cada rol, cómo buscar y dónde está tu cuenta.',
  icon: RocketIcon,
  sections: [
    {
      id: 'sign-in',
      title: 'Entrar al sistema',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Entrá a **Corehub** con tu cuenta de la organización: anda en la compu, en una tablet o en el celular.',
            'Abrí **CarStatus** desde tus aplicaciones. Arriba queda la barra de Corehub con tu organización y tu usuario, y debajo la de CarStatus con el nombre del taller y las secciones, agrupadas en **Taller** (Órdenes, Tablero, Reparaciones, Turnos), **Vehículos** (Vehículos, Historial, Mantenimiento), **Clientes** y **Configuración** (Taller, Servicios, Repuestos, Plantillas, Planes de mantenimiento, Equipo). En una pantalla ancha, las de Configuración muestran a la izquierda una lista para pasar de una a otra. A la derecha están **Nueva recepción**, **Buscar**, **Ayuda** y el ícono de **Comentarios**. En el celular las secciones están en el menú **☰**, arriba a la izquierda, junto con **Ayuda**.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'La sesión es la de Corehub: para salir, cerrá la sesión desde Corehub. Hacelo siempre en una compu que usan varias personas.',
        },
        {
          kind: 'tip',
          text: 'Todos los cuadros de texto (nombres, títulos, descripciones, notas, la recepción, el diagnóstico y los buscadores) tienen un micrófono a la derecha: tocalo y dictá; lo que decís se suma a lo escrito. Los campos de email, teléfono, fechas, números, patente y VIN se escriben a mano. Si el dueño eligió **OpenAI** en **Configuración → Asistente → Dictado**, lo que decís se va escribiendo en el cuadro mientras hablás (con un par de segundos de demora) y al tocar de nuevo queda el texto final, en cualquier navegador. Si no, usa el dictado del navegador (Chrome, Edge, Safari), que a veces falla en algunas computadoras y celulares.',
        },
        {
          kind: 'tip',
          text: 'En las listas de **Órdenes**, **Vehículos**, **Clientes** y **Mantenimiento**, tocar una fila abre su detalle (en **Clientes**, sus órdenes). En el celular cada fila es una tarjeta y sus acciones (editar, borrar, descargar) están en el menú **…**.',
        },
        {
          kind: 'tip',
          text: 'La cuenta te la crea el administrador de tu organización invitándote desde Corehub. Si no tenés usuario o no te acordás la contraseña, recuperala desde la pantalla de entrada de Corehub o pedile ayuda a él.',
        },
      ],
    },
    {
      id: 'roles',
      title: 'Roles: qué puede hacer cada uno',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cada persona del taller tiene un rol. El rol decide qué botones ve: si algo no te aparece, seguramente tu rol no lo permite.',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Dueño',
              description:
                'Puede todo: además de lo del asesor, fija los precios de **Servicios** y **Repuestos**, arma los planes de mantenimiento, carga los datos del **Taller**, y borra clientes y vehículos.',
            },
            {
              term: 'Asesor',
              description:
                'El encargado de recepción. Carga y edita clientes y vehículos, abre y trabaja las órdenes (estados, trabajos, repuestos, fotos, diagnóstico y notas), responde los pedidos de turno, manda el link del portal, sigue los recordatorios de mantenimiento y puede borrar fotos. No borra clientes ni vehículos y no cambia los precios del catálogo.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Si al intentar algo ves "Tu rol no permite hacer esto", pedíselo al dueño. El rol solo lo cambia el dueño.',
        },
      ],
    },
    {
      id: 'search',
      title: 'Buscar cualquier cosa (Ctrl+K)',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Desde cualquier pantalla apretá **Ctrl+K** (en una Mac, **Cmd+K**) o tocá **Buscar** arriba a la derecha (en el celular es la lupa).',
            'Escribí al menos 2 letras: una patente, el nombre del cliente, la marca o el número de orden.',
            'Los resultados salen agrupados en **Órdenes**, **Vehículos** y **Clientes**. Elegí uno: una orden se abre; un vehículo o un cliente te muestra todas sus órdenes.',
          ],
        },
      ],
    },
    {
      id: 'shop-assistant',
      title: 'Asistente del taller',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es un chat para preguntarle al sistema por el taller. Tocá el ícono flotante de conversación **Abrir asistente** abajo a la derecha, escribí tu pregunta o dictala con el micrófono, y apretá **Enviar** (o Enter; con Shift+Enter hacés un renglón nuevo).',
        },
        {
          kind: 'list',
          items: [
            'Responde sobre **órdenes**, **turnos**, **clientes** y **números** del taller, por ejemplo "¿Qué órdenes están esperando repuestos?". Si te nombra una orden, un vehículo o un cliente, lo podés abrir tocando su botón.',
            'Entiende las preguntas de seguimiento: podés seguir la conversación sin repetir todo.',
            'Los montos de dinero los ve solo el dueño, igual que en el resumen.',
            'Cada persona ve solo **sus** conversaciones: ni el dueño lee las de los demás. Quedan guardadas hasta que las borres, con el botón del tacho en **Conversaciones anteriores**.',
            'También te puede **proponer** cambiar el estado de una orden, cargar una nota en su registro, y confirmar o rechazar un turno. La propuesta aparece como una tarjeta abajo de la respuesta: **no pasa nada hasta que toques Confirmar** (o la descartás con **Descartar**), y se hace con tus permisos, igual que si lo hicieras a mano. Los mails al cliente salen como cuando lo hacés vos.',
          ],
        },
        {
          kind: 'tip',
          text: 'Si dice que el asistente no está configurado, el dueño lo activa en **Configuración** › **Asistente**. Puede equivocarse: ante la duda, abrí la orden y fijate.',
        },
      ],
    },
    {
      id: 'account',
      title: 'Mi cuenta: tu nombre, tu email y tu contraseña',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tu cuenta es la de Corehub. Tu nombre está arriba a la derecha, en la barra de Corehub: desde ahí entrás a tu perfil, donde cambiás tus datos y tu contraseña, y cerrás la sesión.',
        },
      ],
    },
  ],
};
