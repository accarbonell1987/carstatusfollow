import { createHash, randomUUID } from 'node:crypto';

import { getCurrencyDecimals } from '../lib/money.js';

import type { Part } from './catalog.js';

/** The highest price a part can have, the same as when it is typed by hand. */
export const MAX_PRICE = 9_999_999_999;

const MAX_PERCENT = 1000;
const EXAMPLE_COUNT = 5;

export interface PartPriceChangeRequest {
  /** Positive raises, negative lowers; up to two decimals. */
  percent: number;
  /** Only the parts of this brand, however its letters are cased; null is every part. */
  brand: string | null;
}

export interface PartPriceChange {
  id: string;
  name: string;
  brand: string | null;
  before: number;
  after: number;
}

export interface PartPriceChangePreview {
  /** Parts in the scope, changing or not. */
  total: number;
  /** Parts whose price changes. */
  changed: number;
  /** Parts without a price (0), which stay that way. */
  unpriced: number;
  examples: PartPriceChange[];
  /**
   * Stands for this preview and its exact changes. Applying asks for it back: what is written
   * is what was shown, and a repeated request is told apart from a new change.
   */
  previewToken: string;
}

export interface PartPriceChangeResult {
  /** How many prices changed. */
  changed: number;
  /** It had already been applied: nothing was written this time. */
  isRepeat: boolean;
}

/** -100 % would leave every part at 0, which means "no price". */
export function isValidPercent(percent: number): boolean {
  return (
    percent !== 0 &&
    percent > -100 &&
    percent <= MAX_PERCENT &&
    Math.abs(percent * 100 - Math.round(percent * 100)) < 1e-6
  );
}

/** Guaraníes go to the nearest hundred; the rest, to the currency's own smallest unit. */
function roundingStepInCents(currency: string): bigint {
  return currency === 'PYG' ? 10_000n : 10n ** BigInt(2 - getCurrencyDecimals(currency));
}

/**
 * The new price, computed on whole cents so halves always round up. Rounding never turns a
 * price into 0 nor moves it against the percentage (1.240 + 0,5 % is not 1.200): it stays.
 */
export function changePrice(price: number, percent: number, currency: string): number {
  const step = roundingStepInCents(currency);
  const divisor = 10_000n * step;
  const scaled = BigInt(Math.round(price * 100)) * BigInt(10_000 + Math.round(percent * 100));
  const steps = (scaled * 2n + divisor) / (divisor * 2n);
  const rounded = Number((steps > 0n ? steps : 1n) * step) / 100;
  const isAgainstPercent = percent > 0 ? rounded < price : rounded > price;
  return price === 0 || isAgainstPercent ? price : rounded;
}

/** The parts in the scope and which of them get another price. */
export function planPriceChange(
  parts: readonly Part[],
  { percent, brand }: PartPriceChangeRequest,
  currency: string
): {
  preview: Omit<PartPriceChangePreview, 'previewToken'>;
  changes: PartPriceChange[];
  /** The same for the same changes, whenever they are planned. */
  fingerprint: string;
} {
  const inScope = brand === null ? parts : parts.filter((part) => isSameBrand(part.brand, brand));
  const changes = inScope
    .map(({ id, name, brand: partBrand, unitPrice }) => ({
      id,
      name,
      brand: partBrand,
      before: unitPrice,
      after: changePrice(unitPrice, percent, currency),
    }))
    .filter(({ before, after }) => before !== after);
  return {
    changes,
    preview: {
      total: inScope.length,
      changed: changes.length,
      unpriced: inScope.filter((part) => part.unitPrice === 0).length,
      examples: changes.slice(0, EXAMPLE_COUNT),
    },
    fingerprint: createHash('sha256')
      .update(JSON.stringify(changes.map(({ id, before, after }) => [id, before, after]).sort()))
      .digest('hex'),
  };
}

/**
 * Unique per preview: the fingerprint alone would take a change made again on purpose, from the
 * same prices, for a repeat of the first.
 */
export function createPreviewToken(fingerprint: string): string {
  return `${randomUUID()}.${fingerprint}`;
}

export function isPreviewOf(previewToken: string, fingerprint: string): boolean {
  return previewToken.split('.')[1] === fingerprint;
}

/** The brands in use, once each: "Mann" and "MANN" are the same one. */
export function listBrands(parts: readonly Part[]): string[] {
  const brands = new Map<string, string>();
  for (const { brand } of parts) {
    if (brand && !brands.has(brand.toLowerCase())) {
      brands.set(brand.toLowerCase(), brand);
    }
  }
  return [...brands.values()].sort((first, second) => first.localeCompare(second, 'es'));
}

function isSameBrand(partBrand: string | null, brand: string): boolean {
  return partBrand?.toLowerCase() === brand.trim().toLowerCase();
}
