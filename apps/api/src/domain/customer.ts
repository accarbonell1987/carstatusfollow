export type CustomerKind = 'person' | 'company';

export interface Customer {
  id: string;
  kind: CustomerKind;
  name: string;
  documentId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  notifyOptIn: boolean;
  marketingOptIn: boolean;
  vehicleCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Writable fields. Optional text fields take null to clear them. */
export interface CustomerInput {
  kind: CustomerKind;
  name: string;
  documentId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  notifyOptIn: boolean;
  marketingOptIn: boolean;
}
