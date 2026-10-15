import PDFDocument from 'pdfkit';
import { toBuffer } from 'qrcode';

import type { Vehicle } from '../domain/vehicle.js';

/** What goes on the sticker the shop puts on the vehicle (windshield, door frame). */
export interface VehicleSticker {
  shopName: string;
  vehicle: Pick<Vehicle, 'make' | 'model' | 'plate'>;
  /** Where the QR code leads. */
  url: string;
}

const MM = 72 / 25.4;
// 70 × 100 mm: fits common sticker paper and a corner of the windshield.
const PAGE = { width: 70 * MM, height: 100 * MM };
const MARGIN = 5 * MM;
const QR_SIZE = 50 * MM;
const CONTENT_WIDTH = PAGE.width - MARGIN * 2;

/** Renders one sticker as a PDF page of its real size, ready to print. */
export async function renderVehicleStickerPdf({
  shopName,
  vehicle,
  url,
}: VehicleSticker): Promise<Buffer> {
  // High error correction: the code still scans with a scratch or some dirt on it.
  const qr = await toBuffer(url, { errorCorrectionLevel: 'H', margin: 0, width: 600 });
  const doc = new PDFDocument({
    size: [PAGE.width, PAGE.height],
    margin: MARGIN,
    info: { Title: `Etiqueta ${vehicle.make} ${vehicle.model}`, Author: shopName },
  });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
    doc.on('error', reject);
  });

  // The sticker is read by the shop's customers, so its text is Spanish like the web UI.
  doc.font('Helvetica-Bold').fontSize(13).text(shopName, { width: CONTENT_WIDTH, align: 'center' });
  doc.moveDown(0.5);
  doc.image(qr, (PAGE.width - QR_SIZE) / 2, doc.y, { width: QR_SIZE, height: QR_SIZE });
  doc.y += QR_SIZE + 3 * MM;
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .text('Escaneá para ver el historial y los próximos services de tu vehículo', {
      width: CONTENT_WIDTH,
      align: 'center',
    });
  doc.moveDown(0.6);
  const name = `${vehicle.make} ${vehicle.model}`;
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .text(vehicle.plate ? `${name} · ${vehicle.plate}` : name, {
      width: CONTENT_WIDTH,
      align: 'center',
    });
  doc.end();
  return finished;
}
