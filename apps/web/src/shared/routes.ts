export const routes = {
  home: '/',
  signIn: '/sign-in',
  customers: '/customers',
  vehicles: '/vehicles',
  serviceTypes: '/service-types',
  parts: '/parts',
  serviceOrders: '/orders',
  serviceOrderBoard: '/orders/board',
  serviceOrder: (id: string) => `/orders/${id}`,
  maintenance: '/maintenance',
  maintenancePlans: '/maintenance/plans',
  /** A vehicle's maintenance history: every order it had. */
  vehicleHistory: (vehicleId: string) => `/orders?vehicleId=${encodeURIComponent(vehicleId)}`,
  customerHistory: (customerId: string) => `/orders?customerId=${encodeURIComponent(customerId)}`,
} as const;
