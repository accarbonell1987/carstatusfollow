// Feature modules - Screaming Architecture
// Re-export page components with named exports to avoid conflicts
export { SignInPage, useSignIn } from './auth';
export { CustomersPage, useCustomers } from './customers';
export { DashboardPage } from './dashboard';
export { ShopLayout } from './shell';
export { VehiclesPage, useVehicles } from './vehicles';

export type { SignInCredentials } from './auth';
export type { Customer, CustomerFormData } from './customers';
export type { Vehicle, VehicleFormData } from './vehicles';
