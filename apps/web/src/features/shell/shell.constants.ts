/**
 * The staff navigation, grouped by what the person is doing so the top bar stays short:
 * the work of the day (Taller), the fleet it is done on (Vehículos), who owns it (Clientes)
 * and what the owner sets up once (Configuración). Each section appears once; the groups
 * only decide where it is shown.
 */
import {
  BellIcon,
  CalendarCheckIcon,
  CalendarCogIcon,
  CalendarClockIcon,
  CarIcon,
  ClipboardListIcon,
  HammerIcon,
  HistoryIcon,
  HomeIcon,
  KanbanIcon,
  LayoutTemplateIcon,
  PackageIcon,
  SparklesIcon,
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
    id: 'workshop',
    label: 'Taller',
    items: [
      { href: routes.serviceOrders, label: 'Órdenes', icon: ClipboardListIcon },
      { href: routes.serviceOrderBoard, label: 'Tablero', icon: KanbanIcon },
      { href: routes.repairJobs, label: 'Reparaciones', icon: HammerIcon, module: 'repairs' },
      { href: routes.appointments, label: 'Turnos', icon: CalendarCheckIcon, module: 'portal' },
    ],
  },
  {
    id: 'vehicles',
    label: 'Vehículos',
    items: [
      { href: routes.vehicles, label: 'Vehículos', icon: CarIcon },
      { href: routes.history, label: 'Historial', icon: HistoryIcon },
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
    items: [{ href: routes.customers, label: 'Clientes', icon: UsersIcon }],
  },
  {
    id: 'settings',
    label: 'Configuración',
    items: [
      { href: routes.shopSettings, label: 'Taller', icon: StoreIcon },
      {
        href: routes.customerNoticeSettings,
        label: 'Avisos',
        icon: BellIcon,
        module: 'portal',
      },
      { href: routes.assistantSettings, label: 'Asistente', icon: SparklesIcon },
      { href: routes.serviceTypes, label: 'Servicios', icon: WrenchIcon },
      { href: routes.parts, label: 'Repuestos', icon: PackageIcon },
      {
        href: routes.repairTemplates,
        label: 'Plantillas',
        icon: LayoutTemplateIcon,
        module: 'repairs',
      },
      {
        href: routes.maintenancePlans,
        label: 'Planes de mantenimiento',
        icon: CalendarCogIcon,
        module: 'maintenance',
      },
      { href: routes.team, label: 'Equipo', icon: UsersRoundIcon, isOwnerOnly: true },
    ],
  },
];
