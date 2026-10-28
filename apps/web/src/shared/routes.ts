export const routes = {
  home: '/',
  customers: '/customers',
  vehicles: '/vehicles',
  /** One vehicle: its details and its photos. */
  vehicle: (id: string) => `/vehicles/${encodeURIComponent(id)}`,
  serviceTypes: '/service-types',
  parts: '/parts',
  serviceOrders: '/orders',
  /** Nueva recepción: the header's main action from any screen; it opens an order or a repair. */
  newReception: '/orders/new',
  /** Nueva recepción with the vehicle already picked. */
  newReceptionFor: (vehicleId: string) => `/orders/new?vehicleId=${encodeURIComponent(vehicleId)}`,
  serviceOrderBoard: '/orders/board',
  serviceOrder: (id: string) => `/orders/${id}`,
  /** Long repairs split into stages, each with its own order. */
  repairJobs: '/repairs',
  repairJob: (id: string) => `/repairs/${encodeURIComponent(id)}`,
  /** The plans of stages a new repair can start from. */
  repairTemplates: '/repairs/templates',
  /** The repair list, narrowed to one vehicle and ready to open a new repair for it. */
  vehicleRepairJobs: (vehicleId: string) => `/repairs?vehicleId=${encodeURIComponent(vehicleId)}`,
  /** The vehicle's repairs with the dialog to open a new one already up. */
  newVehicleRepairJob: (vehicleId: string) =>
    `/repairs?vehicleId=${encodeURIComponent(vehicleId)}&new=1`,
  maintenance: '/maintenance',
  maintenancePlans: '/maintenance/plans',
  appointments: '/appointments',
  /** How to use the system and the shop's procedures, for staff. */
  help: '/help',
  helpTopic: (slug: string) => `/help/${encodeURIComponent(slug)}`,
  /** The shop's own data: logo, contact details, money and clock. */
  shopSettings: '/settings',
  /** Which status changes email the customer, when the plan has the portal. */
  customerNoticeSettings: '/settings/notices',
  /** The reception assistant: who does each task, the shop's keys and the usage. */
  assistantSettings: '/settings/assistant',
  /** The organization's people and their CarStatus role; inviting them is Corehub's. */
  team: '/team',
  /** Finds a vehicle by plate, owner, year or odometer to open its history. */
  history: '/history',
  /** A vehicle's timeline: every visit, its reception record, repairs, totals and parts used. */
  vehicleHistory: (vehicleId: string) => `/history/${encodeURIComponent(vehicleId)}`,
  customerHistory: (customerId: string) => `/orders?customerId=${encodeURIComponent(customerId)}`,
  /** The customer portal: what the shop's customers see, signed in with a link. */
  portal: '/portal',
  /** How the portal works, for customers; open without a session so it can explain how to get in. */
  portalHelp: '/portal/help',
  portalVehicle: (vehicleId: string) => `/portal/vehicles/${encodeURIComponent(vehicleId)}`,
  /**
   * Legal pages, open without a session to staff and customers alike. The paths are in
   * Spanish because people read and share them.
   */
  legalTerms: '/legal/terminos',
  legalPrivacy: '/legal/privacidad',
  legalCookies: '/legal/cookies',
} as const;
