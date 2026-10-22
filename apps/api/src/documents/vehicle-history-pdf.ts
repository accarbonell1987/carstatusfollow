import PDFDocument from 'pdfkit';

import type { MaintenanceDue } from '../domain/maintenance.js';
import type {
  FuelLevel,
  ServiceOrderIntake,
  WarningLight,
} from '../domain/service-order-intake.js';
import type { ServiceOrder } from '../domain/service-order.js';
import type { ShopProfile } from '../domain/shop.js';
import type { SupplyUse } from '../domain/vehicle-timeline.js';
import type { UsageUnit, Vehicle } from '../domain/vehicle.js';
import { formatMoney } from '../lib/money.js';

/** Everything the history document shows. Internal order notes are left out on purpose. */
export interface VehicleHistory {
  shop: ShopProfile;
  vehicle: Vehicle;
  /** Finished and delivered orders, newest first, with how the vehicle came in. */
  orders: (ServiceOrder & { intake: ServiceOrderIntake | null })[];
  /** Parts those orders used, added up. */
  supplies: SupplyUse[];
  /** The vehicle's reminders, most urgent first. */
  upcoming: MaintenanceDue[];
  generatedAt: Date;
}

// The document is read by the shop's customers, so its text is Spanish like the web UI.
const unitLabels: Record<UsageUnit, string> = { km: 'km', mi: 'mi', hours: 'h' };
const dueStatusLabels: Record<MaintenanceDue['status'], string> = {
  overdue: 'Vencido',
  due: 'Por vencer',
  upcoming: 'Al día',
};

const fuelLabels: Record<FuelLevel, string> = {
  empty: 'reserva',
  quarter: '1/4',
  half: '1/2',
  three_quarters: '3/4',
  full: 'lleno',
};
const warningLightLabels: Record<WarningLight, string> = {
  check_engine: 'motor',
  oil: 'aceite',
  battery: 'batería',
  brakes: 'frenos',
  abs: 'ABS',
  airbag: 'airbag',
  temperature: 'temperatura',
  tire_pressure: 'presión de cubiertas',
};

const MARGIN = 50;
const PAGE = { width: 595.28, height: 841.89 };
const CONTENT_WIDTH = PAGE.width - MARGIN * 2;
const AMOUNT_WIDTH = 90;
const MUTED = '#666666';

/** Renders the vehicle's service history as an A4 PDF. */
export function renderVehicleHistoryPdf(history: VehicleHistory): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: MARGIN,
    info: { Title: `Historial ${describeVehicle(history.vehicle)}`, Author: history.shop.name },
  });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
    doc.on('error', reject);
  });

  const format = createFormatters(history.shop);
  writeHeader(doc, history, format);
  writeUpcoming(doc, history, format);
  writeSupplies(doc, history, format);
  writeOrders(doc, history, format);
  doc.end();
  return finished;
}

type Formatters = ReturnType<typeof createFormatters>;

function createFormatters({ currency, timezone }: ShopProfile) {
  const number = new Intl.NumberFormat('es-AR');
  const date = new Intl.DateTimeFormat('es-AR', { timeZone: timezone });
  // Some ICU versions use narrow no-break spaces, which the built-in PDF fonts lack.
  const plain = (text: string) => text.replace(/\u202f/g, ' ');
  return {
    money: (amount: number) => formatMoney(amount, currency),
    number: (value: number) => number.format(value),
    date: (instant: Date) => plain(date.format(instant)),
    /** "2027-04-14" → "14/04/2027", without moving it through a timezone. */
    calendarDate: (day: string) => day.split('-').reverse().join('/'),
  };
}

function writeHeader(doc: PDFKit.PDFDocument, history: VehicleHistory, format: Formatters) {
  const { shop, vehicle, generatedAt } = history;
  const unit = unitLabels[vehicle.usageUnit];
  doc.font('Helvetica-Bold').fontSize(18).text(shop.name);
  doc.font('Helvetica').fontSize(10).fillColor(MUTED);
  if (shop.slogan) {
    doc.font('Helvetica-Oblique').text(shop.slogan).font('Helvetica');
  }
  const contact = [shop.address, shop.phone].filter((line): line is string => line !== null);
  if (contact.length > 0) {
    doc.text(contact.join(' · '));
  }
  doc.text(`Historial de mantenimiento · Emitido el ${format.date(generatedAt)}`);
  doc.moveDown(1.2);

  doc.fillColor('black').font('Helvetica-Bold').fontSize(14).text(describeVehicle(vehicle));
  const details = [
    vehicle.year === null ? null : `Año ${String(vehicle.year)}`,
    vehicle.vin ? `VIN ${vehicle.vin}` : null,
    vehicle.currentOdometer > 0
      ? `${format.number(vehicle.currentOdometer)} ${unit} actuales`
      : null,
  ].filter((detail): detail is string => detail !== null);
  doc.font('Helvetica').fontSize(10);
  if (details.length > 0) {
    doc.text(details.join(' · '));
  }
  doc.text(`Cliente: ${vehicle.customer.name}`);
  doc.moveDown(1);
}

function writeUpcoming(doc: PDFKit.PDFDocument, history: VehicleHistory, format: Formatters) {
  if (history.upcoming.length === 0) {
    return;
  }
  writeSectionTitle(doc, 'Próximos services');
  for (const due of history.upcoming) {
    const unit = unitLabels[due.vehicle.usageUnit];
    const targets = [
      due.dueOdometer === null ? null : `a los ${format.number(due.dueOdometer)} ${unit}`,
      due.dueDate === null ? null : `el ${format.calendarDate(due.dueDate)}`,
    ].filter((target): target is string => target !== null);
    ensureRoom(doc, 16);
    doc
      .font('Helvetica-Bold')
      .text(`${due.serviceType.name}  `, { continued: true })
      .font('Helvetica')
      .text(`${targets.join(' o ')} · ${dueStatusLabels[due.status]}`);
  }
  doc.moveDown(1);
}

function writeOrders(doc: PDFKit.PDFDocument, history: VehicleHistory, format: Formatters) {
  writeSectionTitle(doc, 'Services realizados');
  if (history.orders.length === 0) {
    doc.font('Helvetica').fontSize(10).fillColor(MUTED).text('Todavía no hay services terminados.');
    return;
  }
  const unit = unitLabels[history.vehicle.usageUnit];
  for (const order of history.orders) {
    ensureRoom(doc, 60);
    const heading = [
      `Orden #${String(order.number)}`,
      format.date(order.finishedAt ?? order.openedAt),
      order.odometerIn === null ? null : `${format.number(order.odometerIn)} ${unit}`,
    ].filter((part): part is string => part !== null);
    doc.fillColor('black').font('Helvetica-Bold').fontSize(11).text(heading.join(' · '));
    doc.font('Helvetica').fontSize(10);
    if (order.complaint) {
      doc.fillColor(MUTED).text(`Motivo: ${order.complaint}`);
    }
    if (order.diagnosis) {
      doc.fillColor(MUTED).text(`Diagnóstico: ${order.diagnosis}`);
    }
    const reception = order.intake ? describeIntake(order.intake) : null;
    if (reception) {
      doc.fillColor(MUTED).text(`Al ingresar: ${reception}`);
    }
    doc.fillColor('black').moveDown(0.3);
    for (const item of order.items) {
      const quantity = item.quantity === 1 ? '' : `${format.number(item.quantity)} × `;
      writeAmountRow(doc, `${quantity}${item.description}`, format.money(item.lineTotal));
    }
    if (order.tax > 0) {
      writeAmountRow(doc, 'Impuestos', format.money(order.tax));
    }
    doc.font('Helvetica-Bold');
    writeAmountRow(doc, 'Total', format.money(order.total));
    doc.font('Helvetica').moveDown(0.8);
  }
}

function writeSupplies(doc: PDFKit.PDFDocument, history: VehicleHistory, format: Formatters) {
  if (history.supplies.length === 0) {
    return;
  }
  writeSectionTitle(doc, 'Repuestos e insumos usados');
  for (const supply of history.supplies) {
    const times = supply.orderCount === 1 ? '1 orden' : `${String(supply.orderCount)} órdenes`;
    writeAmountRow(
      doc,
      `${supply.description}: ${format.number(supply.quantity)} en ${times}`,
      format.money(supply.spent)
    );
  }
  doc.moveDown(1);
}

/** The reception record in one line, for the customer: what they can recognize. */
function describeIntake(intake: ServiceOrderIntake): string | null {
  const parts = [
    intake.fuelLevel ? `combustible ${fuelLabels[intake.fuelLevel]}` : null,
    intake.warningLights.length > 0
      ? `testigos ${intake.warningLights.map((light) => warningLightLabels[light]).join(', ')}`
      : null,
    intake.priorDamage ? `daños previos: ${intake.priorDamage}` : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}

function writeSectionTitle(doc: PDFKit.PDFDocument, title: string) {
  ensureRoom(doc, 40);
  doc.fillColor('black').font('Helvetica-Bold').fontSize(12).text(title);
  doc
    .moveTo(MARGIN, doc.y + 2)
    .lineTo(PAGE.width - MARGIN, doc.y + 2)
    .strokeColor('#cccccc')
    .stroke();
  doc.moveDown(0.6).font('Helvetica').fontSize(10);
}

/** A description on the left and its amount right-aligned on the same line. */
function writeAmountRow(doc: PDFKit.PDFDocument, label: string, amount: string) {
  ensureRoom(doc, 16);
  const top = doc.y;
  const labelWidth = CONTENT_WIDTH - AMOUNT_WIDTH - 10;
  doc.text(label, MARGIN, top, { width: labelWidth });
  const bottom = doc.y;
  doc.text(amount, PAGE.width - MARGIN - AMOUNT_WIDTH, top, {
    width: AMOUNT_WIDTH,
    align: 'right',
  });
  doc.x = MARGIN;
  doc.y = Math.max(bottom, doc.y);
}

/** Starts a new page when what comes next would not fit. */
function ensureRoom(doc: PDFKit.PDFDocument, height: number) {
  if (doc.y + height > PAGE.height - MARGIN) {
    doc.addPage();
  }
}

function describeVehicle(vehicle: Pick<Vehicle, 'make' | 'model' | 'plate'>): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.plate ? `${name} · ${vehicle.plate}` : name;
}
