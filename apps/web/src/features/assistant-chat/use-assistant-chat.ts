'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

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
import type { AssistantConversation, AssistantMessage } from '@/types/entities';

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
  const { assistant } = useDomainServices();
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

  return {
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
