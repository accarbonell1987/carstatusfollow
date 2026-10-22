import type { IntakeDraft, IntakeProposal } from '../../domain/intake-draft.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type {
  IntakeAudio,
  IntakeDraftRepository,
  NewIntakeDraft,
} from './intake-draft.repository.js';

type IntakeDraftRow = Prisma.IntakeDraftGetPayload<object>;

export class IntakeDraftPrismaRepository implements IntakeDraftRepository {
  constructor(private readonly database: PrismaClient) {}

  async create(shopId: string, input: NewIntakeDraft): Promise<IntakeDraft> {
    const row = await this.database.intakeDraft.create({
      data: {
        ...input,
        shopId,
        // A plain JSON copy: the proposal has no dates or classes.
        proposal: input.proposal as unknown as Prisma.InputJsonValue,
      },
    });
    return toDraft(row);
  }

  async findById(shopId: string, id: string): Promise<IntakeDraft | null> {
    const row = await this.database.intakeDraft.findFirst({ where: { shopId, id } });
    return row ? toDraft(row) : null;
  }

  async markUsed(shopId: string, id: string, serviceOrderId: string): Promise<boolean> {
    const { count } = await this.database.intakeDraft.updateMany({
      where: { shopId, id, serviceOrderId: null },
      data: { serviceOrderId, usedAt: new Date() },
    });
    return count === 1;
  }

  async attachAudio(shopId: string, id: string, audio: IntakeAudio): Promise<void> {
    await this.database.intakeDraft.updateMany({
      where: { shopId, id },
      data: { audioKey: audio.key, audioContentType: audio.contentType },
    });
  }

  async findAudioForOrder(shopId: string, serviceOrderId: string): Promise<IntakeAudio | null> {
    const row = await this.database.intakeDraft.findFirst({
      where: { shopId, serviceOrderId, audioKey: { not: null } },
      select: { audioKey: true, audioContentType: true },
    });
    return row?.audioKey
      ? { key: row.audioKey, contentType: row.audioContentType ?? 'application/octet-stream' }
      : null;
  }

  async findAudioBefore(date: Date, limit: number): Promise<{ id: string; key: string }[]> {
    const rows = await this.database.intakeDraft.findMany({
      where: { createdAt: { lt: date }, audioKey: { not: null } },
      select: { id: true, audioKey: true },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
    return rows.flatMap((row) => (row.audioKey ? [{ id: row.id, key: row.audioKey }] : []));
  }

  async clearAudio(ids: readonly string[]): Promise<void> {
    await this.database.intakeDraft.updateMany({
      where: { id: { in: [...ids] } },
      data: { audioKey: null, audioContentType: null },
    });
  }
}

function toDraft(row: IntakeDraftRow): IntakeDraft {
  return {
    id: row.id,
    shopId: row.shopId,
    text: row.text,
    transcript: row.transcript,
    photoCount: row.photoCount,
    proposal: row.proposal as unknown as IntakeProposal,
    serviceOrderId: row.serviceOrderId,
    createdAt: row.createdAt,
  };
}
