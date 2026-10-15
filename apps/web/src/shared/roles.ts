import type { StaffRole } from '@/types/entities';

/** How a role reads on screen; shared by the dashboard and the team screen. */
export const roleLabels: Record<StaffRole, string> = {
  owner: 'Dueño',
  front_desk: 'Recepción',
  mechanic: 'Mecánico',
};

/** What each role may do, in the words the owner reads when choosing one. Mirrors requireRole. */
export const roleDescriptions: Record<StaffRole, string> = {
  owner: 'Todo, incluidos precios, planes de mantenimiento y el equipo.',
  front_desk: 'Clientes, vehículos, órdenes y turnos. No borra registros ni cambia precios.',
  mechanic: 'Trabaja las órdenes: ítems, estados y fotos. No abre órdenes ni carga clientes.',
};

export const staffRoles: StaffRole[] = ['owner', 'front_desk', 'mechanic'];
