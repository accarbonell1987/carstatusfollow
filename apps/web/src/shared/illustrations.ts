/**
 * The drawings for empty lists, the sign-in screen and the customer portal, in
 * `public/animations` (see its README).
 */
export const illustrations = {
  orders: '/animations/empty-orders.lottie',
  search: '/animations/empty-search.lottie',
  vehicles: '/animations/empty-vehicles.lottie',
  customers: '/animations/empty-customers.lottie',
  repairs: '/animations/empty-repairs.lottie',
  catalog: '/animations/empty-catalog.lottie',
  photos: '/animations/empty-photos.lottie',
  'all-done': '/animations/all-done.lottie',
  calendar: '/animations/today-appointments.lottie',
  'car-ready': '/animations/car-ready.lottie',
  workshop: '/animations/car-working.lottie',
  'car-repair': '/animations/car-repair.lottie',
  'car-waiting': '/animations/car-waiting.lottie',
  messages: '/animations/pending-requests.lottie',
} as const;

export type IllustrationName = keyof typeof illustrations;
