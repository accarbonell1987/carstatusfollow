/**
 * What CarStatus tells the core-platform IAM about itself on every boot: its modules,
 * shop roles, icon and starting plans. The IAM validates it (the schema lives in
 * core-platform's `@core/product-manifest`) and applies it: modules and roles follow this
 * file each time, and a module left out is deactivated; plans are only created when they
 * do not exist yet, so prices edited in Corehub's backoffice stay.
 *
 * The module ids are the IAM side of `PLAN_MODULES` (domain/plan.ts).
 */
import { CARSTATUS_PRODUCT_ID } from './auth.js';
import { PLAN_MODULES } from './plan.js';

const ALL_MODULES = PLAN_MODULES.map((module) => `carstatus-${module}`);

export const CARSTATUS_MANIFEST = {
  id: CARSTATUS_PRODUCT_ID,
  name: 'CarStatus',
  description: 'Historial de mantenimiento, órdenes y turnos para talleres',
  icon: 'car',
  color: 'teal',
  trial: { enabled: true, durationDays: 14 },
  // No parents on purpose: the IAM hands a module's children to whoever holds the parent,
  // so nesting them under the workshop would give every plan all of them.
  modules: [
    {
      id: 'carstatus-workshop',
      name: 'Taller',
      description: 'Clientes, vehículos, órdenes, tablero e historial',
      icon: 'car',
      color: 'teal',
    },
    {
      id: 'carstatus-portal',
      name: 'Cliente conectado',
      description: 'Portal del cliente, etiqueta QR, mails de estado y turnos',
      icon: 'qr-code',
      color: 'teal',
    },
    {
      id: 'carstatus-maintenance',
      name: 'Mantenimiento',
      description: 'Planes de mantenimiento, llamar hoy y recordatorios por WhatsApp',
      icon: 'wrench',
      color: 'teal',
    },
    {
      id: 'carstatus-repairs',
      name: 'Reparaciones por etapas',
      description: 'Reparaciones largas por etapas y sus plantillas',
      icon: 'hammer',
      color: 'teal',
    },
  ],
  // The roles CarStatus reads from the token's product_roles. Each opens every module: what
  // a role may do inside them is CarStatus's own check, and a role with no modules would
  // hide CarStatus from that member in the hub.
  roles: [
    { key: 'owner', name: 'Dueño', modules: ALL_MODULES },
    { key: 'front_desk', name: 'Recepción', modules: ALL_MODULES },
    { key: 'mechanic', name: 'Mecánico', modules: ALL_MODULES },
  ],
  plans: [
    {
      id: 'carstatus-basic',
      name: 'Básico',
      description: 'Para el taller chico que quiere ordenar su historial.',
      price: 150000,
      currency: 'PYG',
      maxUsers: 3,
      features: [
        'Hasta 3 usuarios',
        'Clientes y vehículos con fotos',
        'Órdenes, tablero e historial en PDF',
        'Soporte por mail',
      ],
      active: true,
      order: 0,
      modules: ['carstatus-workshop'],
    },
    {
      id: 'carstatus-shop',
      name: 'Taller',
      description: 'Para el taller con recepción y varios mecánicos.',
      price: 290000,
      currency: 'PYG',
      maxUsers: 8,
      features: [
        'Hasta 8 usuarios',
        'Todo lo del plan Básico',
        'Portal del cliente, QR y mails de estado',
        'Turnos online',
        'Mantenimiento y recordatorios por WhatsApp',
        'Soporte por WhatsApp',
      ],
      popular: true,
      active: true,
      isDefault: true,
      order: 1,
      modules: ['carstatus-workshop', 'carstatus-portal', 'carstatus-maintenance'],
    },
    {
      id: 'carstatus-pro',
      name: 'Pro',
      description: 'Para el taller grande o con trabajos largos.',
      price: 490000,
      currency: 'PYG',
      maxUsers: 20,
      features: [
        'Hasta 20 usuarios',
        'Todo lo del plan Taller',
        'Reparaciones por etapas y plantillas',
        'Soporte prioritario',
      ],
      active: true,
      order: 2,
      modules: ALL_MODULES,
    },
    {
      id: 'carstatus-pilot',
      name: 'Piloto',
      description: 'Talleres piloto: todo lo de Pro, sin costo y sin fecha de fin.',
      price: 0,
      currency: 'PYG',
      maxUsers: 20,
      features: ['Todo lo del plan Pro', 'Sin costo mientras dure el piloto'],
      // Given by hand to pilot shops, never offered in the onboarding.
      active: false,
      order: 3,
      modules: ALL_MODULES,
    },
  ],
};
