import type { CorrectableField } from '@/types/entities';

export interface SelectOption {
  value: string;
  label: string;
}

/** The currencies the API accepts (SHOP_CURRENCIES), named the way the owner knows them. */
export const currencyOptions = [
  { value: 'ARS', label: 'Peso argentino (ARS)' },
  { value: 'PYG', label: 'Guaraní (PYG)' },
  { value: 'UYU', label: 'Peso uruguayo (UYU)' },
  { value: 'BOB', label: 'Boliviano (BOB)' },
  { value: 'BRL', label: 'Real (BRL)' },
  { value: 'CLP', label: 'Peso chileno (CLP)' },
  { value: 'COP', label: 'Peso colombiano (COP)' },
  { value: 'PEN', label: 'Sol (PEN)' },
  { value: 'MXN', label: 'Peso mexicano (MXN)' },
  { value: 'USD', label: 'Dólar (USD)' },
  { value: 'EUR', label: 'Euro (EUR)' },
] as const;

/** The region's timezones, by the city people recognize. */
export const timezoneOptions = [
  { value: 'America/Argentina/Buenos_Aires', label: 'Argentina (Buenos Aires)' },
  { value: 'America/Asuncion', label: 'Paraguay (Asunción)' },
  { value: 'America/Montevideo', label: 'Uruguay (Montevideo)' },
  { value: 'America/La_Paz', label: 'Bolivia (La Paz)' },
  { value: 'America/Sao_Paulo', label: 'Brasil (San Pablo)' },
  { value: 'America/Santiago', label: 'Chile (Santiago)' },
  { value: 'America/Bogota', label: 'Colombia (Bogotá)' },
  { value: 'America/Lima', label: 'Perú (Lima)' },
  { value: 'America/Mexico_City', label: 'México (Ciudad de México)' },
  { value: 'Europe/Madrid', label: 'España (Madrid)' },
] as const;

/** A saved value outside the list still shows as itself, so opening the form never changes it. */
export function withCurrent(options: readonly SelectOption[], current: string): SelectOption[] {
  return options.some((option) => option.value === current)
    ? [...options]
    : [...options, { value: current, label: current }];
}

/** The draft fields the usage panel counts, as the person sees them in Nueva recepción. */
export const correctableFieldLabels: Record<CorrectableField, string> = {
  vehicle: 'Vehículo',
  odometer: 'Kilometraje',
  complaint: 'Qué pide el cliente',
  items: 'Ítems',
  fuelLevel: 'Combustible',
  warningLights: 'Testigos',
  priorDamage: 'Daños previos',
  belongings: 'Lo que deja el cliente',
  observations: 'Observaciones',
};

/** The parts of the settings page, each on its own tab; the id goes in `?section=`. */
export const SETTINGS_SECTIONS = [
  { id: 'profile', label: 'Datos' },
  { id: 'notices', label: 'Avisos' },
  { id: 'assistant', label: 'Asistente' },
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]['id'];
