import type { PrismaClient } from '../../generated/prisma/client.js';

import type {
  PlatformAiModelChoice,
  PlatformAiModelRepository,
} from './platform-ai-models.repository.js';

const ROW_ID = 'platform';

export class PlatformAiModelPrismaRepository implements PlatformAiModelRepository {
  constructor(private readonly database: PrismaClient) {}

  async find(): Promise<PlatformAiModelChoice> {
    const row = await this.database.platformAiModels.findUnique({ where: { id: ROW_ID } });
    return { reception: row?.receptionModel ?? null, summary: row?.summaryModel ?? null };
  }

  async save(choice: PlatformAiModelChoice): Promise<PlatformAiModelChoice> {
    const data = { receptionModel: choice.reception, summaryModel: choice.summary };
    await this.database.platformAiModels.upsert({
      where: { id: ROW_ID },
      create: { id: ROW_ID, ...data },
      update: data,
    });
    return choice;
  }
}
