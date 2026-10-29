/**
 * What CarStatus tells the core-platform IAM about itself on every boot: its modules,
 * shop roles, icon and starting plans. The IAM validates it (the schema lives in
 * core-platform's `@core/product-manifest`) and applies it: modules and roles follow this
 * file each time, and a module left out is deactivated; plans are only created when they
 * do not exist yet, so prices edited in Corehub's backoffice stay.
 *
 * The module ids are the IAM side of `PLAN_MODULES` (domain/plan.ts), and the resources the
 * IAM side of `PLAN_RESOURCES`: a plan caps one with a quota, and no quota means no cap.
 */
import { CARSTATUS_PRODUCT_ID } from './auth.js';
import { PLAN_MODULES, PLAN_RESOURCES } from './plan.js';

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
      description: 'Planes de mantenimiento, llamar hoy y avisos por WhatsApp',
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
  resources: [
    {
      key: PLAN_RESOURCES.users,
      label: 'Personas',
      description:
        'Cuántas personas usan CarStatus en el taller; quien ya entró nunca pierde el lugar',
    },
    {
      key: PLAN_RESOURCES.orders,
      label: 'Órdenes por mes',
      description:
        'Órdenes que el taller abre en el mes, canceladas incluidas; vuelve a cero el día 1',
    },
    {
      key: PLAN_RESOURCES.aiCredits,
      label: 'Créditos de IA por mes',
      description:
        'Lo que gasta el asistente: una recepción 3, un dictado o una respuesta del chat 1; vuelve a cero el día 1',
    },
  ],
  // The roles CarStatus reads from the token's product_roles. Each opens every module: what
  // a role may do inside them is CarStatus's own check, and a role with no modules would
  // hide CarStatus from that member in the hub.
  roles: [
    { key: 'owner', name: 'Dueño', modules: ALL_MODULES },
    { key: 'front_desk', name: 'Asesor', modules: ALL_MODULES },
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
        'Hasta 100 órdenes por mes',
        'Asistente con IA: 150 créditos por mes',
        'Clientes y vehículos con fotos',
        'Órdenes, tablero e historial en PDF',
        'Soporte por mail',
      ],
      active: true,
      order: 0,
      modules: ['carstatus-workshop'],
      quotas: [
        { resource: PLAN_RESOURCES.users, limit: 3, period: 'unlimited' },
        { resource: PLAN_RESOURCES.orders, limit: 100, period: 'month' },
        { resource: PLAN_RESOURCES.aiCredits, limit: 150, period: 'month' },
      ],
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
        'Hasta 300 órdenes por mes',
        'Asistente con IA: 400 créditos por mes',
        'Todo lo del plan Básico',
        'Portal del cliente, QR y mails de estado',
        'Turnos online',
        'Mantenimiento y avisos por WhatsApp con un toque',
        'Soporte por WhatsApp',
      ],
      popular: true,
      active: true,
      isDefault: true,
      order: 1,
      modules: ['carstatus-workshop', 'carstatus-portal', 'carstatus-maintenance'],
      quotas: [
        { resource: PLAN_RESOURCES.users, limit: 8, period: 'unlimited' },
        { resource: PLAN_RESOURCES.orders, limit: 300, period: 'month' },
        { resource: PLAN_RESOURCES.aiCredits, limit: 400, period: 'month' },
      ],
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
        'Hasta 800 órdenes por mes',
        'Asistente con IA: 1.000 créditos por mes',
        'Todo lo del plan Taller',
        'Reparaciones por etapas y plantillas',
        'Soporte prioritario',
      ],
      active: true,
      order: 2,
      modules: ALL_MODULES,
      quotas: [
        { resource: PLAN_RESOURCES.users, limit: 20, period: 'unlimited' },
        { resource: PLAN_RESOURCES.orders, limit: 800, period: 'month' },
        { resource: PLAN_RESOURCES.aiCredits, limit: 1000, period: 'month' },
      ],
    },
    {
      id: 'carstatus-pilot',
      name: 'Piloto',
      description: 'Talleres piloto: todo lo de Pro, sin costo y sin fecha de fin.',
      price: 0,
      currency: 'PYG',
      maxUsers: 20,
      features: [
        'Todo lo del plan Pro',
        'Asistente con IA: 400 créditos por mes',
        'Sin costo mientras dure el piloto',
      ],
      // Given by hand to pilot shops, never offered in the onboarding.
      active: false,
      order: 3,
      modules: ALL_MODULES,
      quotas: [
        { resource: PLAN_RESOURCES.users, limit: 20, period: 'unlimited' },
        { resource: PLAN_RESOURCES.orders, limit: 800, period: 'month' },
        { resource: PLAN_RESOURCES.aiCredits, limit: 400, period: 'month' },
      ],
    },
    {
      id: 'carstatus-enterprise',
      name: 'Enterprise',
      description: 'Para empresas con mucho volumen: sin topes, con la IA facturada a fin de mes.',
      price: 990000,
      currency: 'PYG',
      // The IAM wants a number; with no quotas, CarStatus caps neither people nor orders.
      maxUsers: 1000,
      features: [
        'Todo lo del plan Pro',
        'Sin tope de personas ni de órdenes',
        'Asistente con IA: 2.000 créditos incluidos, el resto facturado a fin de mes',
        'Soporte prioritario con un contacto asignado',
      ],
      // Sold by contract and given by hand, like the pilot.
      active: false,
      order: 4,
      modules: ALL_MODULES,
    },
  ],
};
