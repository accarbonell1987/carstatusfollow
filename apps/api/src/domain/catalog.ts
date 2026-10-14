/** A kind of job the shop offers, with its usual labor price. */
export interface ServiceType {
  id: string;
  name: string;
  description: string | null;
  defaultLaborPrice: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceTypeInput {
  name: string;
  description: string | null;
  defaultLaborPrice: number;
}

/** A part the shop sells, with a reference price. There is no stock in the MVP. */
export interface Part {
  id: string;
  sku: string | null;
  name: string;
  brand: string | null;
  unitPrice: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PartInput {
  sku: string | null;
  name: string;
  brand: string | null;
  unitPrice: number;
}
