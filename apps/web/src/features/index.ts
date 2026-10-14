// Feature modules - Screaming Architecture
// Re-export page components with named exports to avoid conflicts
export { SignInPage, useSignIn } from './auth';
export { DashboardPage, useStaffSession } from './dashboard';

export type { SignInCredentials } from './auth';
