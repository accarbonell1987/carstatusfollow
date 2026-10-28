import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MessageAction } from '../../domain/assistant-conversation.js';

import { AssistantConversationInMemoryRepository } from './assistant-conversation.in-memory.repository.js';

const SHOP = 'shop-1';
const ANA = 'user-ana';
const BEN = 'user-ben';

const proposal = (id: string, overrides: Partial<MessageAction> = {}): MessageAction => ({
  id,
  kind: 'order_status',
  status: 'pending',
  summary: 'Pasar la orden #8 a En trabajo',
  detail: null,
  target: { orderId: 'o8', orderNumber: 8 },
  payload: { status: 'in_progress' },
  error: null,
  ...overrides,
});

describe('AssistantConversationInMemoryRepository', () => {
  let repository: AssistantConversationInMemoryRepository;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-28T10:00:00Z'));
    repository = new AssistantConversationInMemoryRepository();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const tick = (): void => {
    vi.advanceTimersByTime(60_000);
  };

  it('creates a conversation the person can read back, empty', async () => {
    const created = await repository.create(SHOP, ANA, 'Órdenes de hoy');

    expect(created).toMatchObject({ shopId: SHOP, userId: ANA, title: 'Órdenes de hoy' });
    expect(await repository.findForUser(SHOP, ANA, created.id)).toEqual({
      ...created,
      messages: [],
    });
  });

  it('keeps the title empty when none is given', async () => {
    const created = await repository.create(SHOP, ANA, null);

    expect(created.title).toBeNull();
  });

  it('stores the messages in order, with their links and usage', async () => {
    const { id } = await repository.create(SHOP, ANA, null);
    const link = { kind: 'order' as const, id: 'o1', label: 'Orden 12' };

    const stored = await repository.addMessages(SHOP, id, [
      { role: 'user', content: '¿Cuántas órdenes hay?' },
      {
        role: 'assistant',
        content: 'Hay una: la 12.',
        links: [link],
        model: 'deepseek-flash',
        inputTokens: 10,
        outputTokens: 5,
        cacheReadTokens: 2,
      },
    ]);

    expect(stored?.map((message) => message.role)).toEqual(['user', 'assistant']);
    const found = await repository.findForUser(SHOP, ANA, id);
    expect(found?.messages).toEqual(stored);
    expect(found?.messages[0]).toMatchObject({ links: [], model: null, inputTokens: null });
    expect(found?.messages[1]).toMatchObject({
      links: [link],
      model: 'deepseek-flash',
      inputTokens: 10,
      outputTokens: 5,
      cacheReadTokens: 2,
    });
  });

  it('keeps messages added later after the earlier ones', async () => {
    const { id } = await repository.create(SHOP, ANA, null);
    await repository.addMessages(SHOP, id, [{ role: 'user', content: 'uno' }]);
    tick();
    await repository.addMessages(SHOP, id, [{ role: 'assistant', content: 'dos' }]);

    const found = await repository.findForUser(SHOP, ANA, id);

    expect(found?.messages.map((message) => message.content)).toEqual(['uno', 'dos']);
  });

  it('moves a conversation to the top of the list when a message is added', async () => {
    const first = await repository.create(SHOP, ANA, 'primera');
    tick();
    const second = await repository.create(SHOP, ANA, 'segunda');
    tick();
    expect((await repository.listForUser(SHOP, ANA)).map((c) => c.id)).toEqual([
      second.id,
      first.id,
    ]);

    await repository.addMessages(SHOP, first.id, [{ role: 'user', content: 'hola' }]);

    const list = await repository.listForUser(SHOP, ANA);
    expect(list.map((c) => c.id)).toEqual([first.id, second.id]);
    expect(list[0]?.updatedAt.getTime()).toBeGreaterThan(first.createdAt.getTime());
  });

  it('gives the latest messages oldest first, up to the limit', async () => {
    const { id } = await repository.create(SHOP, ANA, null);
    await repository.addMessages(SHOP, id, [
      { role: 'user', content: 'uno' },
      { role: 'assistant', content: 'dos' },
      { role: 'user', content: 'tres' },
    ]);

    const recent = await repository.recentMessages(SHOP, id, 2);

    expect(recent.map((message) => message.content)).toEqual(['dos', 'tres']);
  });

  // Same observable behavior as the Prisma repository (take: 0, parseMessageLinks, createdAt order).
  describe('parity with the database', () => {
    it('gives no messages for a limit of zero', async () => {
      const conversation = await repository.create(SHOP, ANA, null);
      await repository.addMessages(SHOP, conversation.id, [{ role: 'user', content: 'hola' }]);

      expect(await repository.recentMessages(SHOP, conversation.id, 0)).toEqual([]);
    });

    it('drops stored links that are not valid', async () => {
      const conversation = await repository.create(SHOP, ANA, null);
      const [stored] =
        (await repository.addMessages(SHOP, conversation.id, [
          { role: 'assistant', content: 'Mirá la orden' },
        ])) ?? [];
      if (!stored) throw new Error('no message stored');
      (stored as { links: unknown }).links = [
        { kind: 'order', id: 'order-1', label: 'Orden #1' },
        { kind: 'invoice', id: 'x', label: 'Factura' },
        'garbage',
      ];

      const found = await repository.findForUser(SHOP, ANA, conversation.id);

      expect(found?.messages[0]?.links).toEqual([
        { kind: 'order', id: 'order-1', label: 'Orden #1' },
      ]);
    });

    it('reads messages by their time, whatever order they were stored in', async () => {
      const conversation = await repository.create(SHOP, ANA, null);
      tick();
      await repository.addMessages(SHOP, conversation.id, [{ role: 'user', content: 'segunda' }]);
      const [late] = repository.messages.slice(-1);
      if (!late) throw new Error('no message stored');
      repository.messages.push({
        ...late,
        id: 'older',
        content: 'primera',
        createdAt: new Date('2026-10-28T09:00:00Z'),
      });

      const found = await repository.findForUser(SHOP, ANA, conversation.id);
      const recent = await repository.recentMessages(SHOP, conversation.id, 1);

      expect(found?.messages.map((message) => message.content)).toEqual(['primera', 'segunda']);
      expect(recent.map((message) => message.content)).toEqual(['segunda']);
    });
  });

  describe('actions', () => {
    const withActions = async (actions: MessageAction[]) => {
      const conversation = await repository.create(SHOP, ANA, null);
      const stored = await repository.addMessages(SHOP, conversation.id, [
        { role: 'user', content: 'pasá la 8 a en trabajo' },
        { role: 'assistant', content: 'Te lo propongo.', actions },
      ]);
      return { conversation, messageId: stored?.[1]?.id ?? '' };
    };

    it('stores the proposals with a message and reads them back, none for a typed one', async () => {
      const { conversation } = await withActions([proposal('a1'), proposal('a2')]);

      const found = await repository.findForUser(SHOP, ANA, conversation.id);
      const recent = await repository.recentMessages(SHOP, conversation.id, 10);

      expect(found?.messages[0]?.actions).toEqual([]);
      expect(found?.messages[1]?.actions).toEqual([proposal('a1'), proposal('a2')]);
      expect(recent[1]?.actions).toEqual([proposal('a1'), proposal('a2')]);
    });

    it('drops stored actions that are not valid when reading', async () => {
      const { conversation } = await withActions([proposal('a1')]);
      const stored = repository.messages.find((message) => message.actions.length > 0);
      if (!stored) throw new Error('no message stored');
      (stored as { actions: unknown }).actions = [proposal('a1'), { id: 'a2', kind: 'rm_rf' }];

      const found = await repository.findForUser(SHOP, ANA, conversation.id);

      expect(found?.messages[1]?.actions).toEqual([proposal('a1')]);
    });

    it('records an outcome on one proposal and leaves the others as they were', async () => {
      const { conversation, messageId } = await withActions([proposal('a1'), proposal('a2')]);

      const updated = await repository.updateAction(SHOP, conversation.id, messageId, 'a1', {
        status: 'failed',
        error: 'La orden ya estaba finalizada.',
      });

      expect(updated).toEqual(
        proposal('a1', { status: 'failed', error: 'La orden ya estaba finalizada.' })
      );
      const found = await repository.findForUser(SHOP, ANA, conversation.id);
      expect(found?.messages[1]?.actions).toEqual([
        proposal('a1', { status: 'failed', error: 'La orden ya estaba finalizada.' }),
        proposal('a2'),
      ]);
    });

    it('keeps no error for an outcome that is not a failure', async () => {
      const { conversation, messageId } = await withActions([proposal('a1')]);

      const updated = await repository.updateAction(SHOP, conversation.id, messageId, 'a1', {
        status: 'done',
        error: 'ignored',
      });

      expect(updated).toEqual(proposal('a1', { status: 'done' }));
    });

    it('answers null, and writes nothing, for a proposal that is not pending any more', async () => {
      const { conversation, messageId } = await withActions([proposal('a1')]);
      await repository.updateAction(SHOP, conversation.id, messageId, 'a1', { status: 'done' });

      const again = await repository.updateAction(SHOP, conversation.id, messageId, 'a1', {
        status: 'dismissed',
      });

      expect(again).toBeNull();
      const found = await repository.findForUser(SHOP, ANA, conversation.id);
      expect(found?.messages[1]?.actions[0]?.status).toBe('done');
    });

    it('answers null for an unknown message or action, or another shop or conversation', async () => {
      const { conversation, messageId } = await withActions([proposal('a1')]);
      const other = await repository.create(SHOP, ANA, null);

      expect(
        await repository.updateAction(SHOP, conversation.id, messageId, 'nope', { status: 'done' })
      ).toBeNull();
      expect(
        await repository.updateAction(SHOP, conversation.id, 'nope', 'a1', { status: 'done' })
      ).toBeNull();
      expect(
        await repository.updateAction('shop-2', conversation.id, messageId, 'a1', {
          status: 'done',
        })
      ).toBeNull();
      expect(
        await repository.updateAction(SHOP, other.id, messageId, 'a1', { status: 'done' })
      ).toBeNull();
      const found = await repository.findForUser(SHOP, ANA, conversation.id);
      expect(found?.messages[1]?.actions[0]?.status).toBe('pending');
    });
  });

  describe('isolation', () => {
    it("does not list, find or read another person's conversation", async () => {
      const mine = await repository.create(SHOP, ANA, 'mía');
      await repository.addMessages(SHOP, mine.id, [{ role: 'user', content: 'secreto' }]);

      expect(await repository.listForUser(SHOP, BEN)).toEqual([]);
      expect(await repository.findForUser(SHOP, BEN, mine.id)).toBeNull();
    });

    it("does not list, find or read another shop's conversation", async () => {
      const mine = await repository.create(SHOP, ANA, 'mía');

      expect(await repository.listForUser('shop-2', ANA)).toEqual([]);
      expect(await repository.findForUser('shop-2', ANA, mine.id)).toBeNull();
    });

    it("does not delete another person's or shop's conversation", async () => {
      const mine = await repository.create(SHOP, ANA, 'mía');

      expect(await repository.deleteForUser(SHOP, BEN, mine.id)).toBe(false);
      expect(await repository.deleteForUser('shop-2', ANA, mine.id)).toBe(false);

      expect(await repository.findForUser(SHOP, ANA, mine.id)).not.toBeNull();
    });

    it('writes no message into a conversation of another shop', async () => {
      const mine = await repository.create(SHOP, ANA, 'mía');

      const stored = await repository.addMessages('shop-2', mine.id, [
        { role: 'user', content: 'intruso' },
      ]);

      expect(stored).toBeNull();
      expect((await repository.findForUser(SHOP, ANA, mine.id))?.messages).toEqual([]);
    });

    it('reads no messages of a conversation of another shop', async () => {
      const mine = await repository.create(SHOP, ANA, 'mía');
      await repository.addMessages(SHOP, mine.id, [{ role: 'user', content: 'secreto' }]);

      expect(await repository.recentMessages('shop-2', mine.id, 10)).toEqual([]);
    });
  });

  describe('deleteForUser', () => {
    it('deletes the conversation with its messages', async () => {
      const mine = await repository.create(SHOP, ANA, 'mía');
      const other = await repository.create(SHOP, ANA, 'otra');
      await repository.addMessages(SHOP, mine.id, [{ role: 'user', content: 'hola' }]);
      await repository.addMessages(SHOP, other.id, [{ role: 'user', content: 'chau' }]);

      expect(await repository.deleteForUser(SHOP, ANA, mine.id)).toBe(true);

      expect(await repository.findForUser(SHOP, ANA, mine.id)).toBeNull();
      expect(await repository.recentMessages(SHOP, mine.id, 10)).toEqual([]);
      expect((await repository.listForUser(SHOP, ANA)).map((c) => c.id)).toEqual([other.id]);
      expect((await repository.recentMessages(SHOP, other.id, 10)).length).toBe(1);
    });

    it('says false for a conversation that is not there', async () => {
      expect(await repository.deleteForUser(SHOP, ANA, 'missing')).toBe(false);
    });
  });
});
