import type { WarningLight } from '@/types/entities';

/**
 * The symbols as they light up on a dashboard, drawn as line icons so the front desk
 * recognizes them at a glance instead of reading a generic icon.
 */
const paths: Record<WarningLight, string[]> = {
  check_engine: ['M4 10h2V8h4V6h4v2h3l2 3h2v5h-2l-2 3H8l-2-3H4z'],
  oil: [
    'M3 14h12l6-5-4 1-2-2H7l-2 2H3z',
    'M20 15c0 1.2-.8 2-1.5 2S17 16.2 17 15s1.5-3 1.5-3 1.5 1.8 1.5 3z',
  ],
  battery: ['M3 7h18v12H3z', 'M7 7V5M17 7V5M7 13h4M15 11v4M13 13h4'],
  brakes: [
    'M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12z',
    'M5 6a9 9 0 0 0 0 12M19 6a9 9 0 0 1 0 12M12 9v3M12 15h.01',
  ],
  abs: ['M12 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14z', 'M8.5 14l1.5-4 1.5 4M9 13h2M15.5 10h-2v4h2'],
  airbag: [
    'M9 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4z',
    'M9 8v6l4 4M9 11h4',
    'M17.5 5.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7z',
  ],
  temperature: [
    'M12 3v11',
    'M12 14a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
    'M12 6h3M12 9h3M4 21c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0',
  ],
  tire_pressure: ['M6 5c-2 3-2 9 0 12h12c2-3 2-9 0-12M12 8v4M12 15h.01M5 20h14'],
};

interface WarningLightIconProps {
  light: WarningLight;
  className?: string | undefined;
}

export function WarningLightIcon({ light, className }: WarningLightIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {paths[light].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
