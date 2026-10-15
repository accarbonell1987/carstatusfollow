import {
  CalendarCheckIcon,
  CalendarClockIcon,
  CarIcon,
  ClipboardListIcon,
  HomeIcon,
  PackageIcon,
  UserCogIcon,
  StoreIcon,
  UsersIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react';

import { routes } from '@/shared';

export interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** A count worth a look, such as requests waiting for an answer. */
  badge?: number | undefined;
  /** Shown only to owners; the API refuses everybody else anyway. */
  isOwnerOnly?: boolean | undefined;
}

export const navigationItems: NavigationItem[] = [
  { href: routes.home, label: 'Inicio', icon: HomeIcon },
  { href: routes.serviceOrders, label: 'Órdenes', icon: ClipboardListIcon },
  { href: routes.appointments, label: 'Turnos', icon: CalendarCheckIcon },
  { href: routes.maintenance, label: 'Mantenimiento', icon: CalendarClockIcon },
  { href: routes.customers, label: 'Clientes', icon: UsersIcon },
  { href: routes.vehicles, label: 'Vehículos', icon: CarIcon },
  { href: routes.serviceTypes, label: 'Servicios', icon: WrenchIcon },
  { href: routes.parts, label: 'Repuestos', icon: PackageIcon },
  { href: routes.staff, label: 'Equipo', icon: UserCogIcon, isOwnerOnly: true },
  { href: routes.shopSettings, label: 'Taller', icon: StoreIcon },
];
