import type { IntakeDraft, IntakeProposal } from '../../domain/intake-draft.js';
import type {
  ConfirmedReception,
  CorrectableField,
  DraftUsageRow,
  LearnedReception,
} from '../../domain/intake-learning.js';
import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';

import type {
  IntakeAudio,
  IntakeDraftRepository,
  NewIntakeDraft,
  SettledDraft,
  UnsettledDraft,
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

  async listUnsettled(shopId: string, usedBefore: Date, limit: number): Promise<UnsettledDraft[]> {
    const rows = await this.database.intakeDraft.findMany({
      where: { shopId, settledAt: null, serviceOrderId: { not: null }, usedAt: { lt: usedBefore } },
      select: { id: true, serviceOrderId: true, usedAt: true, proposal: true },
      orderBy: { usedAt: 'asc' },
      take: limit,
    });
    return rows.flatMap((row) =>
      row.serviceOrderId && row.usedAt
        ? [
            {
              id: row.id,
              serviceOrderId: row.serviceOrderId,
              usedAt: row.usedAt,
              proposal: row.proposal as unknown as IntakeProposal,
            },
          ]
        : []
    );
  }

  async settle(shopId: string, id: string, result: SettledDraft): Promise<void> {
    await this.database.intakeDraft.updateMany({
      where: { shopId, id },
      data: {
        confirmed:
          result.confirmed === null
            ? Prisma.DbNull
            : (result.confirmed as unknown as Prisma.InputJsonValue),
        corrections: result.corrections,
        settledAt: new Date(),
      },
    });
  }

  async listLearned(shopId: string, limit: number): Promise<LearnedReception[]> {
    const rows = await this.database.intakeDraft.findMany({
      where: { shopId, settledAt: { not: null }, confirmed: { not: Prisma.DbNull } },
      select: {
        text: true,
        transcript: true,
        photoCount: true,
        proposal: true,
        confirmed: true,
        corrections: true,
      },
      orderBy: { usedAt: 'desc' },
      take: limit,
    });
    return rows.map((row) => ({
      text: row.text,
      transcript: row.transcript,
      photoCount: row.photoCount,
      proposal: row.proposal as unknown as IntakeProposal,
      confirmed: row.confirmed as unknown as ConfirmedReception,
      corrections: row.corrections as CorrectableField[],
    }));
  }

  async listUsage(shopId: string, since: Date): Promise<DraftUsageRow[]> {
    const rows = await this.database.intakeDraft.findMany({
      where: { shopId, createdAt: { gte: since } },
      select: {
        createdAt: true,
        usedAt: true,
        transcript: true,
        photoCount: true,
        settledAt: true,
        corrections: true,
        model: true,
        inputTokens: true,
        outputTokens: true,
        cacheReadTokens: true,
      },
    });
    return rows.map(({ transcript, settledAt, ...row }) => ({
      ...row,
      hasVoice: transcript !== null,
      settled: settledAt !== null,
    }));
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
