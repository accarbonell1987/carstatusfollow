// Feature modules - Screaming Architecture
// Re-export page components with named exports to avoid conflicts
export { AppointmentsPage, useAppointments } from './appointments';
export { CustomersPage, useCustomers } from './customers';
export { DashboardPage } from './dashboard';
export { HelpPage, HelpTopicPage, useHelpSearch } from './help';
export { CookiesPage, LegalLayout, PrivacyPage, TermsPage } from './legal';
export {
  MaintenancePage,
  MaintenancePlansPage,
  useMaintenanceDue,
  useMaintenanceRules,
} from './maintenance';
export { PartsPage, useParts } from './parts';
export {
  PortalAccountLayout,
  PortalHelpPage,
  PortalHomePage,
  PortalLayout,
  PortalLinkPage,
  PortalVehicleCodePage,
  PortalVehiclePage,
} from './portal';
export {
  ServiceOrderBoardPage,
  ServiceOrderPage,
  ServiceOrdersPage,
  useServiceOrder,
  useServiceOrders,
} from './service-orders';
export { ServiceTypesPage, useServiceTypes } from './service-types';
export { ShopLayout } from './shell';
export { TeamPage, useTeam } from './team';
export { VehiclePage, VehiclesPage, useVehicles } from './vehicles';

export type { Appointment } from './appointments';
export type { Customer, CustomerFormData } from './customers';
export type { HelpSearchResult, HelpTopic } from './help';
export type { LegalDocument } from './legal';
export type { MaintenanceDue, MaintenanceRule, RuleFormData } from './maintenance';
export type { Part, PartFormData } from './parts';
export type { PortalOverview, PortalVehicle, PortalVehicleDetail } from './portal';
export type { ServiceOrder, ServiceOrderSummary } from './service-orders';
export type { ServiceType, ServiceTypeFormData } from './service-types';
export type { Vehicle, VehicleFormData } from './vehicles';
