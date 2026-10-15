export const routes = {
  home: '/',
  signIn: '/sign-in',
  customers: '/customers',
  vehicles: '/vehicles',
  serviceTypes: '/service-types',
  parts: '/parts',
  serviceOrders: '/orders',
  serviceOrder: (id: string) => `/orders/${id}`,
} as const;
