/**
 * The suggested starter catalog a shop can load with one click: the services, parts,
 * maintenance plans and repair templates most workshops in Paraguay and the River Plate
 * offer, named the way they say them. Prices are 0 on purpose (made-up prices in guaraníes would be worse than
 * none) and plans are loaded switched off, because an active plan writes reminders for
 * every vehicle of its type: the owner decides which ones to turn on.
 */
import type { RepairTemplateInput, RepairTemplateStage } from './repair-template.js';
import type { VehicleType } from './vehicle.js';

export interface StarterServiceType {
  name: string;
  description: string;
}

export interface StarterMaintenanceRule {
  /** Must match the name of a service in STARTER_SERVICE_TYPES. */
  serviceTypeName: string;
  vehicleType: VehicleType;
  everyDistance: number | null;
  everyMonths: number | null;
}

export const STARTER_SERVICE_TYPES: readonly StarterServiceType[] = [
  { name: 'Cambio de aceite y filtro', description: 'Aceite de motor y filtro de aceite.' },
  { name: 'Cambio de filtro de aire', description: 'Filtro de aire del motor.' },
  { name: 'Cambio de filtro de combustible', description: 'Filtro de nafta o gasoil.' },
  { name: 'Cambio de filtro de habitáculo', description: 'Filtro de aire de la cabina.' },
  { name: 'Alineación y balanceo', description: 'Alineación del tren delantero y balanceo.' },
  { name: 'Rotación de neumáticos', description: 'Rotación de cubiertas para un desgaste parejo.' },
  { name: 'Cambio de pastillas de freno', description: 'Pastillas delanteras o traseras.' },
  { name: 'Cambio de discos de freno', description: 'Discos de freno, por eje.' },
  { name: 'Cambio de líquido de frenos', description: 'Reemplazo y purga del líquido de frenos.' },
  { name: 'Revisión de frenos', description: 'Control de pastillas, discos, zapatas y pérdidas.' },
  {
    name: 'Cambio de correa de distribución',
    description: 'Correa, tensor y, si corresponde, bomba de agua.',
  },
  { name: 'Cambio de correa de accesorios', description: 'Correa poly-V del alternador y otros.' },
  { name: 'Cambio de bujías', description: 'Juego de bujías.' },
  { name: 'Limpieza de inyectores', description: 'Limpieza y prueba de inyectores.' },
  { name: 'Escaneo computarizado', description: 'Lectura y borrado de códigos de falla.' },
  { name: 'Cambio de batería', description: 'Batería nueva y control de carga.' },
  {
    name: 'Revisión de carga y alternador',
    description: 'Control de batería, alternador y arranque.',
  },
  { name: 'Cambio de líquido refrigerante', description: 'Vaciado y carga del refrigerante.' },
  {
    name: 'Servicio de aire acondicionado',
    description: 'Control de pérdidas, carga de gas y filtro.',
  },
  { name: 'Cambio de amortiguadores', description: 'Amortiguadores, por eje.' },
  {
    name: 'Revisión de tren delantero',
    description: 'Rótulas, bieletas, terminales y bujes.',
  },
  { name: 'Cambio de embrague', description: 'Kit de embrague: disco, placa y crapodina.' },
  { name: 'Cambio de aceite de caja', description: 'Aceite de la caja de cambios.' },
  { name: 'Cambio de aceite de diferencial', description: 'Aceite del diferencial.' },
  { name: 'Engrase general', description: 'Engrase de crucetas, rótulas y puntos de engrase.' },
  {
    name: 'Revisión general pre-viaje',
    description: 'Niveles, frenos, luces, cubiertas y suspensión.',
  },
  { name: 'Diagnóstico eléctrico', description: 'Búsqueda de fallas en el sistema eléctrico.' },
  { name: 'Cambio de lámparas', description: 'Lámparas de faros y señalización.' },
  { name: 'Cambio de escobillas', description: 'Escobillas del limpiaparabrisas.' },
  { name: 'Service de moto', description: 'Aceite, filtro, ajuste de cadena y controles.' },
  {
    name: 'Cambio de kit de arrastre (cadena y piñones)',
    description: 'Cadena, piñón y corona de la moto.',
  },
  { name: 'Ajuste de válvulas', description: 'Control y regulación de la luz de válvulas.' },
  {
    name: 'Purga de tanques de aire (camión)',
    description: 'Drenaje del agua de los tanques de aire de frenos.',
  },
];

/** Generic names without code or brand: each shop adds its own. */
export const STARTER_PART_NAMES: readonly string[] = [
  'Aceite 5W-30 (litro)',
  'Aceite 10W-40 (litro)',
  'Aceite 15W-40 diésel (litro)',
  'Aceite 20W-50 (litro)',
  'Aceite 10W-40 moto 4T (litro)',
  'Filtro de aceite',
  'Filtro de aire',
  'Filtro de combustible',
  'Filtro de habitáculo',
  'Pastillas de freno delanteras',
  'Pastillas de freno traseras',
  'Zapatas de freno',
  'Disco de freno',
  'Líquido de frenos DOT 3',
  'Líquido de frenos DOT 4',
  'Refrigerante (litro)',
  'Bujía',
  'Correa de distribución',
  'Kit de distribución',
  'Correa poly-V',
  'Bomba de agua',
  'Batería 12V 60 Ah',
  'Batería 12V 75 Ah',
  'Escobillas (par)',
  'Lámpara H4',
  'Lámpara H7',
  'Amortiguador delantero',
  'Amortiguador trasero',
  'Rótula',
  'Bieleta',
  'Terminal de dirección',
  'Kit de embrague',
  'Kit de arrastre (moto)',
  'Aceite de caja ATF (litro)',
  'Aceite de caja 80W-90 (litro)',
  'Grasa (kg)',
  'Gas R134a (kg)',
  'Desengrasante',
];

type Interval = [serviceTypeName: string, everyDistance: number | null, everyMonths: number | null];

const CAR_INTERVALS: readonly Interval[] = [
  ['Cambio de aceite y filtro', 10_000, 6],
  ['Cambio de filtro de aire', 20_000, 12],
  ['Cambio de filtro de combustible', 40_000, 24],
  ['Cambio de filtro de habitáculo', 15_000, 12],
  ['Alineación y balanceo', 10_000, 6],
  ['Rotación de neumáticos', 10_000, null],
  ['Revisión de frenos', 20_000, 12],
  ['Cambio de líquido de frenos', null, 24],
  ['Cambio de líquido refrigerante', 40_000, 24],
  ['Cambio de bujías', 40_000, null],
  ['Cambio de correa de distribución', 60_000, 48],
  ['Servicio de aire acondicionado', null, 12],
];

const MOTORCYCLE_INTERVALS: readonly Interval[] = [
  // The same service as for cars, so an oil change on a bike resets the bike's reminder.
  ['Cambio de aceite y filtro', 3_000, 4],
  ['Cambio de filtro de aire', 6_000, null],
  ['Revisión de frenos', 6_000, null],
  ['Cambio de líquido de frenos', null, 24],
  ['Cambio de bujías', 10_000, null],
  ['Cambio de kit de arrastre (cadena y piñones)', 15_000, null],
];

const TRUCK_INTERVALS: readonly Interval[] = [
  ['Cambio de aceite y filtro', 15_000, 6],
  ['Cambio de filtro de aire', 30_000, null],
  ['Cambio de filtro de combustible', 20_000, null],
  ['Alineación y balanceo', 20_000, null],
  ['Rotación de neumáticos', 20_000, null],
  ['Revisión de frenos', 20_000, null],
  ['Cambio de líquido de frenos', null, 24],
  ['Cambio de líquido refrigerante', 60_000, 24],
  ['Engrase general', 5_000, 1],
  ['Purga de tanques de aire (camión)', null, 1],
];

function rulesFor(
  vehicleTypes: readonly VehicleType[],
  intervals: readonly Interval[]
): StarterMaintenanceRule[] {
  return vehicleTypes.flatMap((vehicleType) =>
    intervals.map(([serviceTypeName, everyDistance, everyMonths]) => ({
      serviceTypeName,
      vehicleType,
      everyDistance,
      everyMonths,
    }))
  );
}

/**
 * Rules name their vehicle type instead of using a shop-wide one (vehicleType null): a
 * car's 10.000 km would otherwise reach motorcycles and machinery. Vans service like cars.
 * Buses, machinery and others are left for the shop to plan.
 */
export const STARTER_MAINTENANCE_RULES: readonly StarterMaintenanceRule[] = [
  ...rulesFor(['car', 'van'], CAR_INTERVALS),
  ...rulesFor(['motorcycle'], MOTORCYCLE_INTERVALS),
  ...rulesFor(['truck'], TRUCK_INTERVALS),
];

/** A stage of a starter template: no amounts, those depend on the shop and the vehicle. */
function stage(title: string, customerNote: string, isExternal = false): RepairTemplateStage {
  return { title, customerNote, isExternal, estimatedAmount: null };
}

/**
 * The long repairs a workshop splits into stages, each with what the customer reads in the
 * portal. Stages done at another shop (a machine shop, an injection lab) are marked external.
 */
export const STARTER_REPAIR_TEMPLATES: readonly RepairTemplateInput[] = [
  {
    name: 'Cigüeñal fundido',
    summary: 'Desarme del motor, rectificación del cigüeñal en una rectificadora y armado.',
    stages: [
      stage('Diagnóstico y presupuesto', 'Revisamos el motor y te pasamos el presupuesto.'),
      stage('Desarme del motor', 'Bajamos y desarmamos el motor para medir las piezas.'),
      stage(
        'Rectificación del cigüeñal',
        'El cigüeñal está en la rectificadora para dejarlo a medida.',
        true
      ),
      stage('Compra de repuestos', 'Conseguimos cojinetes, juntas y bomba de aceite.'),
      stage('Armado del motor', 'Armamos el motor con las piezas nuevas.'),
      stage('Prueba y entrega', 'Probamos el motor andando y te avisamos para retirar.'),
    ],
  },
  {
    name: 'Junta de tapa de cilindros',
    summary: 'Cambio de la junta de la tapa, con cepillado de la tapa en una rectificadora.',
    stages: [
      stage('Diagnóstico', 'Confirmamos la falla con prueba de compresión y de pérdidas.'),
      stage('Desarme de la tapa', 'Sacamos la tapa de cilindros.'),
      stage(
        'Cepillado y prueba de la tapa',
        'La tapa está en la rectificadora para cepillarla y probarla.',
        true
      ),
      stage('Armado', 'Armamos con juntas y bulones nuevos.'),
      stage('Refrigerante y prueba', 'Cargamos refrigerante y probamos que no levante temperatura.'),
    ],
  },
  {
    name: 'Rectificación de motor',
    summary: 'Motor completo: desarme, rectificación en una rectificadora y armado.',
    stages: [
      stage('Diagnóstico y presupuesto', 'Revisamos el motor y te pasamos el presupuesto.'),
      stage('Bajada y desarme del motor', 'Bajamos el motor y lo desarmamos.'),
      stage(
        'Rectificación',
        'Block, cigüeñal y tapa están en la rectificadora.',
        true
      ),
      stage('Compra de repuestos', 'Conseguimos pistones, aros, cojinetes y juntas.'),
      stage('Armado del motor', 'Armamos el motor con las piezas nuevas.'),
      stage('Montaje y puesta en marcha', 'Montamos el motor y lo ponemos en marcha.'),
      stage('Prueba y entrega', 'Lo probamos en la calle y te avisamos para retirar.'),
    ],
  },
  {
    name: 'Embrague completo',
    summary: 'Cambio del kit de embrague, con rectificado del volante si hace falta.',
    stages: [
      stage('Diagnóstico', 'Revisamos el embrague y te pasamos el presupuesto.'),
      stage('Bajada de la caja', 'Bajamos la caja de cambios para llegar al embrague.'),
      stage('Rectificado del volante', 'El volante está en la rectificadora.', true),
      stage('Cambio del kit de embrague', 'Ponemos disco, placa y crapodina nuevos.'),
      stage('Armado y prueba', 'Armamos y probamos los cambios en la calle.'),
    ],
  },
  {
    name: 'Reparación de caja de cambios',
    summary: 'Desarme de la caja manual, cambio de lo gastado y armado.',
    stages: [
      stage('Diagnóstico', 'Probamos la caja y buscamos la falla.'),
      stage('Bajada y desarme de la caja', 'Bajamos la caja y la desarmamos.'),
      stage('Compra de repuestos', 'Conseguimos rulemanes, sincronizados y retenes.'),
      stage('Armado y montaje', 'Armamos la caja y la montamos.'),
      stage('Prueba y entrega', 'Probamos los cambios en la calle y te avisamos para retirar.'),
    ],
  },
  {
    name: 'Bomba e inyectores diésel',
    summary: 'Calibración de la bomba y los inyectores en un laboratorio de inyección.',
    stages: [
      stage('Diagnóstico', 'Revisamos el arranque, el humo y el consumo.'),
      stage('Desmontaje de bomba e inyectores', 'Sacamos la bomba y los inyectores.'),
      stage(
        'Calibración en laboratorio',
        'La bomba y los inyectores están en el laboratorio de inyección.',
        true
      ),
      stage('Montaje y purga', 'Montamos todo y purgamos el sistema de combustible.'),
      stage('Prueba y entrega', 'Probamos el motor y te avisamos para retirar.'),
    ],
  },
  {
    name: 'Sobrecalentamiento',
    summary: 'Radiador, bomba de agua y termostato.',
    stages: [
      stage('Diagnóstico', 'Buscamos por qué levanta temperatura.'),
      stage('Reparación del radiador', 'El radiador está en la radiadorería.', true),
      stage('Bomba de agua y termostato', 'Cambiamos la bomba de agua y el termostato.'),
      stage('Purga y prueba', 'Cargamos refrigerante y probamos que la temperatura no suba.'),
    ],
  },
  {
    name: 'Tren delantero',
    summary: 'Rótulas, bujes, extremos y alineación.',
    stages: [
      stage('Diagnóstico', 'Revisamos el tren delantero y te pasamos el presupuesto.'),
      stage('Compra de repuestos', 'Conseguimos rótulas, bujes y extremos.'),
      stage('Cambio de piezas', 'Cambiamos las piezas gastadas.'),
      stage('Alineación y prueba', 'Alineamos y probamos el auto en la calle.'),
    ],
  },
  {
    name: 'Chapa y pintura',
    summary: 'Arreglo de un golpe: chapa, pintura y armado.',
    stages: [
      stage('Presupuesto', 'Revisamos el golpe y te pasamos el presupuesto.'),
      stage('Desarme y chapa', 'Desarmamos la zona y enderezamos la chapa.'),
      stage('Preparación y pintura', 'Preparamos la superficie y pintamos.'),
      stage('Armado y pulido', 'Armamos y pulimos para entregarlo.'),
    ],
  },
];
