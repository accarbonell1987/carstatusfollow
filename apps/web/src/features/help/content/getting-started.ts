import { RocketIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/** Signing in, the three roles and the person's own account. Mirrors usePermissions. */
export const gettingStartedTopic: HelpTopic = {
  slug: 'getting-started',
  title: 'Primeros pasos',
  summary: 'Cómo entrar, qué puede hacer cada rol, cómo buscar y cómo cambiar tu contraseña.',
  icon: RocketIcon,
  sections: [
    {
      id: 'sign-in',
      title: 'Entrar al sistema',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Abrí el sistema en el navegador: anda en la compu, en una tablet o en el celular.',
            'Escribí tu **Email** y tu **Contraseña**.',
            'Tocá **Ingresar**. Arriba vas a ver el nombre del taller y las secciones. En el celular las secciones están en el menú **☰**, arriba a la izquierda, junto con **Ayuda**, **Mi cuenta** y **Cerrar sesión**.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Para cerrar la sesión tocá el círculo con tus iniciales, arriba a la derecha, y elegí **Cerrar sesión** (en el celular también está al final del menú **☰**). Hacelo siempre en una compu que usan varias personas.',
        },
        {
          kind: 'tip',
          text: 'En las listas de **Órdenes**, **Vehículos**, **Clientes** y **Mantenimiento**, tocar una fila abre su detalle (en **Clientes**, sus órdenes). En el celular cada fila es una tarjeta y sus acciones (editar, borrar, descargar) están en el menú **…**.',
        },
        {
          kind: 'tip',
          text: 'No hay registro abierto: la cuenta te la crea el dueño del taller desde **Equipo**. Si no tenés usuario o no te acordás la contraseña, pedíselo a él.',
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
                'Puede todo: además de lo de recepción, fija los precios de **Servicios** y **Repuestos**, arma los planes de mantenimiento, carga los datos del **Taller**, maneja el **Equipo** y borra clientes y vehículos.',
            },
            {
              term: 'Recepción',
              description:
                'Carga y edita clientes y vehículos, abre órdenes, responde los pedidos de turno, manda el link del portal, sigue los recordatorios de mantenimiento y puede borrar fotos. No borra clientes ni vehículos y no cambia los precios del catálogo.',
            },
            {
              term: 'Mecánico',
              description:
                'Trabaja las órdenes: cambia el estado, agrega trabajos y repuestos, sube fotos y escribe el diagnóstico y las notas. No abre órdenes, no carga clientes ni vehículos y no responde turnos.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Si al intentar algo ves "Tu rol no permite hacer esto", pedíselo a alguien con otro rol o al dueño. El rol solo lo cambia el dueño.',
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
      id: 'account',
      title: 'Mi cuenta: tu nombre, tu email y tu contraseña',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Arriba a la derecha está el círculo con tus iniciales. Tocalo: muestra tu nombre, tu email, tu rol y el taller, y desde ahí entrás a **Mi cuenta**. En el celular también está al final del menú **☰**.',
        },
        {
          kind: 'steps',
          items: [
            'En **Tus datos** cambiá el **Nombre** o el **Email** y tocá **Guardar datos**. Si cambiás el email, la próxima vez entrás con el nuevo.',
            'En **Contraseña** escribí la **Contraseña actual**, la **Contraseña nueva** (al menos 8 caracteres) y repetila. Tocá **Cambiar contraseña**.',
          ],
        },
        {
          kind: 'tip',
          text: 'Al cambiar la contraseña se cierran tus sesiones en los otros dispositivos; en el que estás seguís adentro. Si trabajás en más de un taller con la misma cuenta, el nombre, el email y la contraseña valen para todos.',
        },
      ],
      links: [{ href: routes.account, label: 'Ir a Mi cuenta' }],
    },
  ],
};
