'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { executeAssistantAction, replaceAction } from './assistant-actions';
import {
  canSendMessage,
  conversationTitle,
  isAiNotConfigured,
  mergeMessages,
  NOT_CONFIGURED_MESSAGE,
  optimisticMessage,
  upsertConversation,
} from './assistant-chat';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type {
  AssistantAction,
  AssistantActionUpdate,
  AssistantConversation,
  AssistantMessage,
} from '@/types/entities';

interface UseAssistantChatOptions {
  /** The conversations are read when the panel opens, not before. */
  isOpen: boolean;
}

/**
 * The shop assistant's chat: the person's past conversations, the one open, and sending a
 * question. The question shows at once and the thread says "Pensando…" until the API answers;
 * a failure gives the text back so nothing typed is lost.
 */
export function useAssistantChat({ isOpen }: UseAssistantChatOptions) {
  const { assistant, serviceOrders, appointments } = useDomainServices();
  const [conversations, setConversations] = useState<AssistantConversation[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isOpening, setIsOpening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AssistantConversation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // The chat the person is looking at: an answer that arrives for another one is dropped.
  const viewRef = useRef<string | null>(null);
  // The proposal being run: a second tap on it, or on another, waits for this one.
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let isCurrent = true;
    setIsLoadingList(true);
    assistant
      .listConversations()
      .then((list) => {
        if (isCurrent) {
          setConversations(list);
        }
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingList(false);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [assistant, isOpen]);

  const show = useCallback((id: string | null, thread: AssistantMessage[]) => {
    viewRef.current = id;
    setCurrentId(id);
    setMessages(thread);
    setNotice(null);
  }, []);

  const send = async (question?: string) => {
    const text = (question ?? draft).trim();
    if (isThinking || !canSendMessage(text)) {
      return;
    }
    const conversationId = currentId;
    setMessages((thread) => [...thread, optimisticMessage(text, new Date())]);
    setDraft('');
    setNotice(null);
    setIsThinking(true);
    try {
      if (conversationId === null) {
        const started = await assistant.startConversation(text);
        setConversations((list) => upsertConversation(list, started.conversation));
        show(started.conversation.id, started.messages);
      } else {
        const answered = await assistant.sendMessage(conversationId, text);
        setConversations((list) => {
          const known = list.find((item) => item.id === conversationId);
          return known
            ? upsertConversation(list, { ...known, updatedAt: new Date().toISOString() })
            : list;
        });
        if (viewRef.current === conversationId) {
          setMessages((thread) => mergeMessages(thread, answered.messages));
        }
      }
    } catch (error) {
      if (viewRef.current === conversationId) {
        setMessages((thread) => mergeMessages(thread, []));
        // Only what the person typed comes back; an example question has nothing to restore.
        setDraft((current) => (current === '' ? text : current));
      }
      if (isAiNotConfigured(error)) {
        setNotice(NOT_CONFIGURED_MESSAGE);
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setIsThinking(false);
    }
  };

  const open = async (id: string) => {
    if (isThinking) {
      return;
    }
    setIsOpening(true);
    try {
      const thread = await assistant.getConversation(id);
      show(thread.conversation.id, thread.messages);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsOpening(false);
    }
  };

  const startNew = () => {
    if (isThinking) {
      return;
    }
    show(null, []);
    setDraft('');
  };

  const confirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }
    setIsDeleting(true);
    try {
      await assistant.deleteConversation(pendingDelete.id);
      setConversations((list) => list.filter((item) => item.id !== pendingDelete.id));
      if (viewRef.current === pendingDelete.id) {
        show(null, []);
      }
      toast.success(`Borraste "${conversationTitle(pendingDelete)}".`);
      setPendingDelete(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  /** Records the outcome on the API and on the card; null when the API could not keep it. */
  const record = async (
    messageId: string,
    action: AssistantAction,
    update: AssistantActionUpdate
  ): Promise<AssistantAction | null> => {
    const conversationId = viewRef.current;
    if (conversationId === null) {
      return null;
    }
    try {
      const saved = await assistant.updateAction(conversationId, messageId, action.id, update);
      if (viewRef.current === conversationId) {
        setMessages((thread) => replaceAction(thread, messageId, saved));
      }
      return saved;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return null;
    }
  };

  /** Runs one proposal at a time, and only a pending one. */
  const withAction = async (action: AssistantAction, run: () => Promise<void>) => {
    if (busyRef.current || action.status !== 'pending') {
      return;
    }
    busyRef.current = true;
    setBusyActionId(action.id);
    try {
      await run();
    } finally {
      busyRef.current = false;
      setBusyActionId(null);
    }
  };

  const confirmAction = (messageId: string, action: AssistantAction) =>
    withAction(action, async () => {
      const conversationId = viewRef.current;
      try {
        await executeAssistantAction(action, { serviceOrders, appointments });
      } catch (error) {
        const reason = getErrorMessage(error);
        toast.error(reason);
        await record(messageId, action, { status: 'failed', error: reason.slice(0, 300) });
        return;
      }
      toast.success(`Listo: ${action.summary}`);
      const saved = await record(messageId, action, { status: 'done' });
      // It already ran: if the API could not keep that, the card still must not offer it again.
      if (saved === null && viewRef.current === conversationId) {
        setMessages((thread) =>
          replaceAction(thread, messageId, { ...action, status: 'done', error: null })
        );
      }
    });

  const dismissAction = (messageId: string, action: AssistantAction) =>
    withAction(action, async () => {
      await record(messageId, action, { status: 'dismissed' });
    });

  return {
    busyActionId,
    confirmAction,
    dismissAction,
    conversations,
    isLoadingList,
    currentId,
    messages,
    isOpening,
    isThinking,
    draft,
    setDraft,
    /** Set when the shop has not turned the assistant on; cleared by the next try. */
    notice,
    send,
    open,
    startNew,
    pendingDelete,
    isDeleting,
    askDelete: setPendingDelete,
    cancelDelete: () => {
      setPendingDelete(null);
    },
    confirmDelete,
  };
}
