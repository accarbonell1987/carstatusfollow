import {
  CalendarClockIcon,
  CarIcon,
  ClipboardListIcon,
  HomeIcon,
  PackageIcon,
  UsersIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react';

import { routes } from '@/shared';

export interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const navigationItems: NavigationItem[] = [
  { href: routes.home, label: 'Inicio', icon: HomeIcon },
  { href: routes.serviceOrders, label: 'Órdenes', icon: ClipboardListIcon },
  { href: routes.maintenance, label: 'Mantenimiento', icon: CalendarClockIcon },
  { href: routes.customers, label: 'Clientes', icon: UsersIcon },
  { href: routes.vehicles, label: 'Vehículos', icon: CarIcon },
  { href: routes.serviceTypes, label: 'Servicios', icon: WrenchIcon },
  { href: routes.parts, label: 'Repuestos', icon: PackageIcon },
];
