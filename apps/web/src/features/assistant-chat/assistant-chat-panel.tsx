'use client';

import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Spinner,
  cn,
} from '@core/ui';
import {
  CheckIcon,
  HistoryIcon,
  MessageSquarePlusIcon,
  SendIcon,
  SparklesIcon,
  Trash2Icon,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { actionStateLabel } from './assistant-actions';
import {
  MAX_CHAT_MESSAGE_LENGTH,
  canSendMessage,
  conversationTitle,
  describeMessageCounter,
  exampleQuestions,
  formatConversationDay,
  isSendKey,
  linkHref,
} from './assistant-chat';
import { useAssistantChat } from './use-assistant-chat';

import { DeleteConfirmationDialog, DictatedTextarea } from '@/shared/components';
import type { AssistantAction, AssistantMessage } from '@/types/entities';

interface AssistantChatPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * The shop assistant as a side panel: ask about orders, appointments, customers and figures,
 * in a conversation that is kept until the person deletes it. It may propose a change, but
 * nothing happens until the person taps Confirmar on that proposal's card.
 */
export function AssistantChatPanel({ open, onOpenChange }: AssistantChatPanelProps) {
  const chat = useAssistantChat({ isOpen: open });
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  // The latest message is the one being read.
  useEffect(() => {
    const thread = threadRef.current;
    if (thread) {
      thread.scrollTop = thread.scrollHeight;
    }
  }, [chat.messages, chat.isThinking, isHistoryOpen, open]);

  const isBlank = chat.messages.length === 0 && !chat.isThinking;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
          <SheetHeader className="gap-3 border-b p-4 pr-12">
            <div>
              <SheetTitle>Asistente</SheetTitle>
              <SheetDescription>
                Preguntale por órdenes, turnos, clientes y números del taller.
              </SheetDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                id="assistant-chat-new"
                variant="outline"
                size="sm"
                disabled={chat.isThinking}
                onClick={() => {
                  chat.startNew();
                  setIsHistoryOpen(false);
                }}
              >
                <MessageSquarePlusIcon />
                Nueva conversación
              </Button>
              <Button
                id="assistant-chat-history"
                variant={isHistoryOpen ? 'secondary' : 'outline'}
                size="sm"
                aria-pressed={isHistoryOpen}
                onClick={() => {
                  setIsHistoryOpen((isShown) => !isShown);
                }}
              >
                <HistoryIcon />
                Conversaciones anteriores
              </Button>
            </div>
          </SheetHeader>

          <div ref={threadRef} className="flex-1 overflow-y-auto p-4">
            {isHistoryOpen ? (
              <ConversationList
                chat={chat}
                onOpened={() => {
                  setIsHistoryOpen(false);
                }}
              />
            ) : isBlank && !chat.isOpening ? (
              <EmptyChat
                onAsk={(question) => void chat.send(question)}
                disabled={chat.isThinking}
              />
            ) : (
              <Thread
                messages={chat.messages}
                isThinking={chat.isThinking}
                isOpening={chat.isOpening}
                busyActionId={chat.busyActionId}
                onConfirm={(messageId, action) => void chat.confirmAction(messageId, action)}
                onDismiss={(messageId, action) => void chat.dismissAction(messageId, action)}
                onNavigate={() => {
                  onOpenChange(false);
                }}
              />
            )}
          </div>

          {chat.notice ? (
            <p role="alert" className="text-destructive border-t px-4 py-2 text-sm">
              {chat.notice}
            </p>
          ) : null}

          <form
            className="flex flex-col gap-2 border-t p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void chat.send();
            }}
          >
            <DictatedTextarea
              id="assistant-chat-input"
              aria-label="Escribí tu pregunta"
              placeholder="Escribí tu pregunta…"
              rows={3}
              maxLength={MAX_CHAT_MESSAGE_LENGTH}
              value={chat.draft}
              onChange={chat.setDraft}
              onKeyDown={(event) => {
                if (
                  isSendKey({
                    key: event.key,
                    shiftKey: event.shiftKey,
                    isComposing: event.nativeEvent.isComposing,
                  })
                ) {
                  event.preventDefault();
                  void chat.send();
                }
              }}
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-xs">{describeMessageCounter(chat.draft)}</p>
              <Button
                id="assistant-chat-send"
                type="submit"
                disabled={chat.isThinking || !canSendMessage(chat.draft)}
              >
                <SendIcon />
                Enviar
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
      <DeleteConfirmationDialog
        open={chat.pendingDelete !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            chat.cancelDelete();
          }
        }}
        entityType="conversación"
        itemName={chat.pendingDelete ? conversationTitle(chat.pendingDelete) : ''}
        loading={chat.isDeleting}
        onConfirm={() => void chat.confirmDelete()}
      />
    </>
  );
}

function EmptyChat({ onAsk, disabled }: { onAsk: (question: string) => void; disabled: boolean }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        <SparklesIcon className="h-4 w-4" />
        Probá con una de estas preguntas o escribí la tuya:
      </p>
      {exampleQuestions.map((question) => (
        <Button
          key={question}
          variant="outline"
          className="h-auto w-full justify-start py-2 text-left whitespace-normal"
          disabled={disabled}
          onClick={() => {
            onAsk(question);
          }}
        >
          {question}
        </Button>
      ))}
    </div>
  );
}

function Thread({
  messages,
  isThinking,
  isOpening,
  busyActionId,
  onConfirm,
  onDismiss,
  onNavigate,
}: {
  messages: AssistantMessage[];
  isThinking: boolean;
  isOpening: boolean;
  busyActionId: string | null;
  onConfirm: (messageId: string, action: AssistantAction) => void;
  onDismiss: (messageId: string, action: AssistantAction) => void;
  onNavigate: () => void;
}) {
  if (isOpening) {
    return (
      <p className="text-muted-foreground flex items-center gap-2 text-sm" role="status">
        <Spinner /> Abriendo la conversación…
      </p>
    );
  }
  return (
    <ol className="flex flex-col gap-3" aria-label="Conversación">
      {messages.map((message) => (
        <li
          key={message.id}
          className={cn(
            'flex flex-col gap-2',
            message.role === 'user' ? 'items-end' : 'items-start'
          )}
        >
          <div
            className={cn(
              'max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap',
              message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
            )}
          >
            {message.content}
          </div>
          {message.links.length > 0 ? (
            <div className="flex max-w-[85%] flex-wrap gap-1.5">
              {message.links.map((link) => (
                <Button key={`${link.kind}-${link.id}`} variant="outline" size="sm" asChild>
                  <Link href={linkHref(link)} onClick={onNavigate}>
                    {link.label}
                  </Link>
                </Button>
              ))}
            </div>
          ) : null}
          {message.actions.map((action) => (
            <ActionCard
              key={action.id}
              action={action}
              isBusy={busyActionId === action.id}
              isLocked={busyActionId !== null}
              onConfirm={() => {
                onConfirm(message.id, action);
              }}
              onDismiss={() => {
                onDismiss(message.id, action);
              }}
            />
          ))}
        </li>
      ))}
      {isThinking ? (
        <li className="text-muted-foreground flex items-center gap-2 text-sm" role="status">
          <Spinner /> Pensando…
        </li>
      ) : null}
    </ol>
  );
}

/** A proposal of the assistant: it runs only when the person taps Confirmar. */
function ActionCard({
  action,
  isBusy,
  isLocked,
  onConfirm,
  onDismiss,
}: {
  action: AssistantAction;
  isBusy: boolean;
  isLocked: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  const state = actionStateLabel(action);
  return (
    <div className="bg-card flex w-full max-w-[85%] flex-col gap-2 rounded-lg border p-3 text-sm">
      <p className="font-medium">{action.summary}</p>
      {action.detail ? <p className="text-muted-foreground text-xs">{action.detail}</p> : null}
      {state === null ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={isLocked} onClick={onConfirm}>
            {isBusy ? <Spinner /> : <CheckIcon />}
            Confirmar
          </Button>
          <Button size="sm" variant="outline" disabled={isLocked} onClick={onDismiss}>
            Descartar
          </Button>
        </div>
      ) : (
        <p
          role={action.status === 'failed' ? 'alert' : 'status'}
          className={cn(
            'text-xs font-medium',
            action.status === 'failed' ? 'text-destructive' : 'text-muted-foreground'
          )}
        >
          {state}
        </p>
      )}
    </div>
  );
}

function ConversationList({
  chat,
  onOpened,
}: {
  chat: ReturnType<typeof useAssistantChat>;
  onOpened: () => void;
}) {
  if (chat.isLoadingList) {
    return (
      <p className="text-muted-foreground flex items-center gap-2 text-sm" role="status">
        <Spinner /> Cargando…
      </p>
    );
  }
  if (chat.conversations.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">Todavía no tenés conversaciones guardadas.</p>
    );
  }
  return (
    <ul className="flex flex-col gap-1">
      {chat.conversations.map((conversation) => (
        <li
          key={conversation.id}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1"
        >
          <Button
            variant={conversation.id === chat.currentId ? 'secondary' : 'ghost'}
            className="justify-between gap-2 text-left"
            disabled={chat.isThinking}
            onClick={() => {
              void chat.open(conversation.id).then(onOpened);
            }}
          >
            <span className="truncate">{conversationTitle(conversation)}</span>
            <span className="text-muted-foreground shrink-0 text-xs font-normal">
              {formatConversationDay(conversation.updatedAt)}
            </span>
          </Button>
          <Button
            variant="ghost-destructive"
            size="icon-sm"
            aria-label={`Borrar la conversación "${conversationTitle(conversation)}"`}
            title="Borrar conversación"
            onClick={() => {
              chat.askDelete(conversation);
            }}
          >
            <Trash2Icon />
          </Button>
        </li>
      ))}
    </ul>
  );
}
