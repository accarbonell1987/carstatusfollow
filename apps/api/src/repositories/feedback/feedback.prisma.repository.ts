import type { Feedback, FeedbackStatus, NewFeedback } from '../../domain/feedback.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { FeedbackListFilter, FeedbackRepository } from './feedback.repository.js';

const withShopName = { shop: { select: { name: true } } } as const;

interface FeedbackRow {
  id: string;
  shopId: string;
  authorKind: Feedback['author']['kind'];
  authorId: string;
  authorName: string;
  authorEmail: string | null;
  authorRole: string | null;
  kind: Feedback['kind'];
  message: string;
  page: string | null;
  userAgent: string | null;
  appVersion: string | null;
  photoKey: string | null;
  status: FeedbackStatus;
  createdAt: Date;
  shop: { name: string };
}

function toFeedback(row: FeedbackRow): Feedback {
  return {
    id: row.id,
    shopId: row.shopId,
    shopName: row.shop.name,
    author: {
      kind: row.authorKind,
      id: row.authorId,
      name: row.authorName,
      email: row.authorEmail,
      role: row.authorRole,
    },
    kind: row.kind,
    message: row.message,
    page: row.page,
    userAgent: row.userAgent,
    appVersion: row.appVersion,
    photoKey: row.photoKey,
    status: row.status,
    createdAt: row.createdAt,
  };
}

export class FeedbackPrismaRepository implements FeedbackRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(feedback: NewFeedback): Promise<Feedback> {
    const row = await this.prisma.feedback.create({
      data: {
        id: feedback.id,
        shopId: feedback.shopId,
        authorKind: feedback.author.kind,
        authorId: feedback.author.id,
        authorName: feedback.author.name,
        authorEmail: feedback.author.email,
        authorRole: feedback.author.role,
        kind: feedback.kind,
        message: feedback.message,
        page: feedback.page,
        userAgent: feedback.userAgent,
        appVersion: feedback.appVersion,
        photoKey: feedback.photoKey,
      },
      include: withShopName,
    });
    return toFeedback(row);
  }

  async list({ status, limit }: FeedbackListFilter): Promise<Feedback[]> {
    const rows = await this.prisma.feedback.findMany({
      where: status ? { status } : {},
      include: withShopName,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toFeedback);
  }

  async setStatus(id: string, status: FeedbackStatus): Promise<Feedback | null> {
    const { count } = await this.prisma.feedback.updateMany({ where: { id }, data: { status } });
    if (count === 0) {
      return null;
    }
    const row = await this.prisma.feedback.findUniqueOrThrow({
      where: { id },
      include: withShopName,
    });
    return toFeedback(row);
  }
}
