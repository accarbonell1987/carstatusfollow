import type { VehicleCatalogEntry } from './vehicle-catalog.js';

/**
 * Makes and models sold in Paraguay, curated by hand because the free public source (NHTSA
 * vPIC) is the US market: it lacks the local motorcycle brands, most Chinese brands and
 * regional models such as the Hilux.
 *
 * Pickups and SUVs go under `car`, like the vehicle form's own "Auto". A make with an empty
 * list is one whose lineup we are not sure enough to write down: it is still suggested as a
 * make, and the models the shops type show up from their own vehicles. Add here, never
 * rename: the import only adds what is missing.
 */
export const CURATED_VEHICLE_CATALOG: readonly VehicleCatalogEntry[] = [
  // ─── Cars, SUVs and pickups (some makes also build vans, trucks or buses) ───
  {
    make: 'Toyota',
    models: {
      car: [
        'Hilux',
        'Corolla',
        'Corolla Cross',
        'Yaris',
        'Etios',
        'RAV4',
        'Fortuner',
        'Land Cruiser Prado',
        'Vitz',
        'Allion',
        'Premio',
      ],
      van: ['Hiace'],
      bus: ['Coaster'],
    },
  },
  {
    make: 'Nissan',
    models: { car: ['Frontier', 'Sentra', 'Versa', 'March', 'Kicks', 'X-Trail', 'Note', 'Tiida'] },
  },
  {
    make: 'Hyundai',
    models: {
      car: ['Tucson', 'Creta', 'HB20', 'Accent', 'Santa Fe', 'i10', 'Elantra'],
      van: ['H-1'],
      truck: ['HD78', 'H100'],
      bus: ['County'],
    },
  },
  {
    make: 'Kia',
    models: {
      car: ['Picanto', 'Rio', 'Sportage', 'Sorento', 'Seltos', 'Soluto', 'Cerato'],
      truck: ['K2500', 'Bongo'],
    },
  },
  {
    make: 'Chevrolet',
    models: { car: ['Onix', 'Prisma', 'Cruze', 'S10', 'Tracker', 'Spin', 'Montana', 'Joy'] },
  },
  {
    make: 'Volkswagen',
    models: {
      car: ['Gol', 'Polo', 'Virtus', 'Amarok', 'T-Cross', 'Saveiro', 'Voyage', 'Tiguan'],
      truck: ['Delivery', 'Constellation'],
    },
  },
  {
    make: 'Ford',
    models: {
      car: ['Ranger', 'EcoSport', 'Ka', 'Fiesta', 'Focus', 'Territory', 'Everest'],
      van: ['Transit'],
      truck: ['Cargo'],
    },
  },
  {
    make: 'Fiat',
    models: { car: ['Strada', 'Toro', 'Cronos', 'Mobi', 'Argo', 'Uno', 'Palio'] },
  },
  {
    make: 'Renault',
    models: {
      car: ['Kwid', 'Sandero', 'Logan', 'Duster', 'Oroch', 'Captur'],
      van: ['Kangoo'],
    },
  },
  {
    make: 'Suzuki',
    models: {
      car: ['Swift', 'Vitara', 'Grand Vitara', 'Jimny', 'Ertiga', 'Celerio', 'Alto'],
      motorcycle: ['GN 125', 'EN 125', 'AX 100'],
    },
  },
  {
    make: 'Mitsubishi',
    models: { car: ['L200', 'Outlander', 'Montero', 'ASX', 'Pajero'] },
  },
  {
    make: 'Honda',
    models: {
      car: ['Civic', 'City', 'HR-V', 'CR-V', 'Fit', 'WR-V'],
      motorcycle: ['CG 150 Titan', 'XR 150L', 'XR 190L', 'CB 190R', 'Wave 110', 'Biz 125'],
    },
  },
  {
    make: 'Mazda',
    models: { car: ['BT-50', 'CX-5', 'CX-30', 'Mazda3', 'Demio'] },
  },
  {
    make: 'Peugeot',
    models: { car: ['208', '2008', '3008'], van: ['Partner'] },
  },
  {
    make: 'Chery',
    models: { car: ['Tiggo 2', 'Tiggo 4', 'Tiggo 7', 'Tiggo 8', 'QQ'] },
  },
  {
    make: 'JAC',
    models: { car: ['S2', 'S3', 'T6', 'T8', 'J7'], truck: [] },
  },
  {
    make: 'Great Wall',
    models: { car: ['Wingle', 'Poer'] },
  },
  {
    make: 'Haval',
    models: { car: ['H6', 'H2', 'Jolion'] },
  },
  {
    make: 'Changan',
    models: { car: ['CS35', 'CS55', 'Alsvin', 'Hunter'] },
  },
  {
    make: 'BYD',
    models: { car: ['Dolphin', 'Yuan Plus', 'Song', 'Seal'] },
  },
  { make: 'Geely', models: { car: [] } },
  {
    make: 'DFSK',
    models: { car: ['Glory 580'], van: ['C35'], truck: ['C31'] },
  },
  {
    make: 'Isuzu',
    models: { car: ['D-Max', 'MU-X'], truck: ['NPR', 'NQR'] },
  },
  {
    make: 'Mercedes-Benz',
    models: {
      car: ['Clase A', 'Clase C', 'Clase E', 'GLA', 'GLC', 'GLE'],
      van: ['Sprinter'],
      truck: ['Accelo', 'Atego', 'Axor', 'Actros'],
      bus: ['OF 1721', 'O 500'],
    },
  },
  {
    make: 'BMW',
    models: { car: ['Serie 1', 'Serie 3', 'Serie 5', 'X1', 'X3', 'X5'] },
  },
  {
    make: 'Audi',
    models: { car: ['A1', 'A3', 'A4', 'Q3', 'Q5', 'Q7'] },
  },
  {
    make: 'Jeep',
    models: { car: ['Renegade', 'Compass', 'Wrangler', 'Grand Cherokee'] },
  },
  {
    make: 'Land Rover',
    models: {
      car: ['Defender', 'Discovery', 'Range Rover', 'Range Rover Evoque', 'Range Rover Sport'],
    },
  },
  {
    make: 'Subaru',
    models: { car: ['Forester', 'XV', 'Outback', 'Impreza'] },
  },

  // ─── Motorcycles ───
  // Local brands: we do not know their lineups well enough to list models.
  { make: 'Kenton', models: { motorcycle: [] } },
  { make: 'Leopard', models: { motorcycle: [] } },
  { make: 'Star', models: { motorcycle: [] } },
  { make: 'Taiga', models: { motorcycle: [] } },
  { make: 'Zanella', models: { motorcycle: [] } },
  { make: 'Motomel', models: { motorcycle: [] } },
  {
    make: 'Yamaha',
    models: { motorcycle: ['YBR 125', 'FZ', 'XTZ 125', 'XTZ 250', 'Crypton'] },
  },
  {
    make: 'Bajaj',
    models: { motorcycle: ['Boxer', 'Pulsar NS 200', 'Rouser'] },
  },
  {
    make: 'TVS',
    models: { motorcycle: ['Apache RTR 160', 'Apache RTR 200'] },
  },
  {
    make: 'KTM',
    models: { motorcycle: ['Duke 200', 'Duke 390', 'RC 200', '390 Adventure'] },
  },
  {
    make: 'Kawasaki',
    models: { motorcycle: ['Ninja 400', 'Z400', 'Versys 650', 'KLR 650'] },
  },

  // ─── Trucks ───
  { make: 'Scania', models: { truck: ['P', 'G', 'R'] } },
  {
    make: 'Volvo',
    models: { car: ['XC40', 'XC60', 'XC90'], truck: ['FH', 'FM', 'VM'] },
  },
  { make: 'Iveco', models: { truck: ['Daily', 'Tector'] } },
  { make: 'Hino', models: { truck: [] } },
  { make: 'Foton', models: { truck: ['Aumark'] } },
];
