import type { HelpTopic } from '../help.types';

import { appointmentsTopic } from './appointments';
import { customerPortalTopic } from './customer-portal';
import { customersAndVehiclesTopic } from './customers-and-vehicles';
import { dashboardTopic } from './dashboard';
import { faqTopic } from './faq';
import { gettingStartedTopic } from './getting-started';
import { maintenanceTopic } from './maintenance';
import { repairsTopic } from './repairs';
import { serviceOrdersTopic } from './service-orders';
import { shopSetupTopic } from './shop-setup';

/** Every help topic, in the order a new worker would read them. */
export const helpTopics: HelpTopic[] = [
  gettingStartedTopic,
  dashboardTopic,
  shopSetupTopic,
  customersAndVehiclesTopic,
  serviceOrdersTopic,
  repairsTopic,
  appointmentsTopic,
  maintenanceTopic,
  customerPortalTopic,
  faqTopic,
];
