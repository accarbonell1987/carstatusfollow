import type { StaffRole } from '@/types/entities';

/** How a role reads on screen; shared by the dashboard and the team screen. */
export const roleLabels: Record<StaffRole, string> = {
  owner: 'Dueño',
  front_desk: 'Asesor',
};

/** What each role may do, in the words the owner reads when choosing one. Mirrors requireRole. */
export const roleDescriptions: Record<StaffRole, string> = {
  owner: 'Todo, incluidos precios, planes de mantenimiento y el equipo.',
  front_desk:
    'Recibe los vehículos: clientes, vehículos, órdenes y turnos. No borra registros ni cambia precios.',
};

export const staffRoles: StaffRole[] = ['owner', 'front_desk'];
