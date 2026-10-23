/**
 * The staff navigation, grouped so the top bar stays short. Each section appears once;
 * the groups only decide where it is shown.
 */
import {
  CalendarCheckIcon,
  CalendarClockIcon,
  CarIcon,
  ClipboardListIcon,
  HammerIcon,
  HistoryIcon,
  HomeIcon,
  PackageIcon,
  StoreIcon,
  UsersIcon,
  UsersRoundIcon,
  WrenchIcon,
} from 'lucide-react';

import type { NavigationGroup } from './shell.types';

import { routes } from '@/shared';

export const navigationGroups: NavigationGroup[] = [
  {
    id: 'home',
    label: 'Inicio',
    items: [{ href: routes.home, label: 'Inicio', icon: HomeIcon }],
  },
  {
    id: 'work',
    label: 'Trabajo',
    items: [
      { href: routes.serviceOrders, label: 'Órdenes', icon: ClipboardListIcon },
      { href: routes.repairJobs, label: 'Reparaciones', icon: HammerIcon, module: 'repairs' },
      { href: routes.appointments, label: 'Turnos', icon: CalendarCheckIcon, module: 'portal' },
      {
        href: routes.maintenance,
        label: 'Mantenimiento',
        icon: CalendarClockIcon,
        module: 'maintenance',
      },
    ],
  },
  {
    id: 'customers',
    label: 'Clientes',
    items: [
      { href: routes.customers, label: 'Clientes', icon: UsersIcon },
      { href: routes.vehicles, label: 'Vehículos', icon: CarIcon },
      { href: routes.history, label: 'Historial', icon: HistoryIcon },
    ],
  },
  {
    id: 'catalog',
    label: 'Catálogo',
    items: [
      { href: routes.serviceTypes, label: 'Servicios', icon: WrenchIcon },
      { href: routes.parts, label: 'Repuestos', icon: PackageIcon },
    ],
  },
  {
    id: 'admin',
    label: 'Administración',
    items: [
      { href: routes.shopSettings, label: 'Taller', icon: StoreIcon },
      { href: routes.team, label: 'Equipo', icon: UsersRoundIcon, isOwnerOnly: true },
    ],
  },
];
