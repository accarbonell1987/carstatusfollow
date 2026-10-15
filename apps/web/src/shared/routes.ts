export const routes = {
  home: '/',
  signIn: '/sign-in',
  customers: '/customers',
  vehicles: '/vehicles',
  /** One vehicle: its details and its photos. */
  vehicle: (id: string) => `/vehicles/${encodeURIComponent(id)}`,
  serviceTypes: '/service-types',
  parts: '/parts',
  serviceOrders: '/orders',
  serviceOrderBoard: '/orders/board',
  serviceOrder: (id: string) => `/orders/${id}`,
  maintenance: '/maintenance',
  maintenancePlans: '/maintenance/plans',
  appointments: '/appointments',
  staff: '/staff',
  account: '/account',
  /** How to use the system and the shop's procedures, for staff. */
  help: '/help',
  helpTopic: (slug: string) => `/help/${encodeURIComponent(slug)}`,
  /** The shop's own profile: name, contact details and map location. */
  shopSettings: '/settings',
  /** A vehicle's maintenance history: every order it had. */
  vehicleHistory: (vehicleId: string) => `/orders?vehicleId=${encodeURIComponent(vehicleId)}`,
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
