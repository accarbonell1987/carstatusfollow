'use client';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Switch,
} from '@core/ui';
import {
  ArrowRightLeftIcon,
  CameraIcon,
  ClipboardListIcon,
  LockIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  SaveIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';

import type { ActivityEntry } from '../order-activity';
import { formatStageDate } from '../order-stages';

import {
  DeleteConfirmationDialog,
  DictatedTextarea,
  InitialsAvatar,
  pickRowActions,
  RowActionsMenu,
} from '@/shared/components';

const systemIcons: Record<Exclude<ActivityEntry['kind'], 'note'>, LucideIcon> = {
  status: ArrowRightLeftIcon,
  photo: CameraIcon,
  notice: MailIcon,
  intake: ClipboardListIcon,
};

interface OrderLogCardProps {
  entries: ActivityEntry[];
  /** Who is writing, for the composer's avatar. */
  writerName: string;
  /** A delivered or cancelled order keeps its log as it was. */
  isOpen: boolean;
  isSaving: boolean;
  /** Whether the shop's plan has customer notices; without them the switch is not shown. */
  hasNotices: boolean;
  isNotifyOn: boolean;
  /** Why the switch is locked; null when it can be flipped. */
  notifyBlockReason: string | null;
  isSending: boolean;
  onNotifyChange?: ((isOn: boolean) => void) | undefined;
  /** Missing when the person can't change the order, or the order no longer takes notices. */
  onSend?: (() => void) | undefined;
  /** Missing when the person only reads: no composer then. Each resolves true once saved. */
  onAdd?: ((text: string) => Promise<boolean>) | undefined;
  onEdit: (noteId: string, text: string) => Promise<boolean>;
  onDelete: (noteId: string) => Promise<boolean>;
}

/**
 * The order's log ("Bitácora"): what the system recorded (status changes, photos, notices, the
 * reception) and the notes the team left, newest first, with a composer at the bottom. Notes
 * are edited by their author or an owner; system entries never are.
 */
export function OrderLogCard({
  entries,
  writerName,
  isOpen,
  isSaving,
  hasNotices,
  isNotifyOn,
  notifyBlockReason,
  isSending,
  onNotifyChange,
  onSend,
  onAdd,
  onEdit,
  onDelete,
}: OrderLogCardProps) {
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [toDelete, setToDelete] = useState<ActivityEntry | null>(null);

  const submitDraft = async () => {
    if (onAdd && (await onAdd(draft.trim()))) {
      setDraft('');
    }
  };

  const saveEdit = async () => {
    if (editing && (await onEdit(editing.id, editing.text.trim()))) {
      setEditing(null);
    }
  };

  const confirmDelete = async () => {
    if (toDelete?.note) {
      await onDelete(toDelete.note.id);
    }
    setToDelete(null);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Bitácora</CardTitle>
          <CardDescription>
            Lo que pasó con la orden y lo que anotó el equipo. Se cierra al entregar o cancelar.
          </CardDescription>
        </div>
        {hasNotices ? (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Field orientation="horizontal" className="w-auto">
              <Switch
                id="order-notify-customer"
                checked={isNotifyOn}
                disabled={!onNotifyChange || isSaving}
                onCheckedChange={(checked) => {
                  onNotifyChange?.(checked);
                }}
              />
              <div className="flex flex-col">
                <FieldLabel htmlFor="order-notify-customer">Avisos al cliente</FieldLabel>
                {notifyBlockReason ? (
                  <span className="text-muted-foreground text-xs">{notifyBlockReason}</span>
                ) : null}
              </div>
            </Field>
            {onSend ? (
              <Button size="sm" variant="outline" onClick={onSend} disabled={isSending}>
                <SendIcon />
                {isSending ? 'Enviando…' : 'Avisar ahora'}
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {entries.length === 0 ? (
          <p className="text-muted-foreground text-sm">Todavía no pasó nada en esta orden.</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {entries.map((entry) => (
              <LogEntry
                key={entry.id}
                entry={entry}
                isOpen={isOpen}
                editing={editing?.id === entry.note?.id ? editing : null}
                isSaving={isSaving}
                onStartEdit={() => {
                  setEditing(entry.note ? { id: entry.note.id, text: entry.text } : null);
                }}
                onEditChange={(text) => {
                  setEditing((current) => (current ? { ...current, text } : current));
                }}
                onCancelEdit={() => {
                  setEditing(null);
                }}
                onSaveEdit={() => {
                  void saveEdit();
                }}
                onDelete={() => {
                  setToDelete(entry);
                }}
              />
            ))}
          </ol>
        )}

        {!isOpen ? (
          <p className="text-muted-foreground flex items-center gap-2 border-t pt-4 text-sm">
            <LockIcon className="size-4" aria-hidden />
            La bitácora quedó cerrada: la orden ya se entregó o se canceló.
          </p>
        ) : onAdd ? (
          <div className="flex items-start gap-3 border-t pt-4">
            <InitialsAvatar name={writerName} size="sm" className="hidden sm:flex" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <DictatedTextarea
                aria-label="Nueva nota para la bitácora"
                placeholder="Anotá algo para el equipo o dictalo…"
                value={draft}
                onChange={setDraft}
                maxLength={2000}
                rows={2}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-muted-foreground text-xs">
                  La edita quien la escribió y el dueño. Los eventos del sistema no se tocan.
                </p>
                <Button
                  onClick={() => {
                    void submitDraft();
                  }}
                  disabled={isSaving || draft.trim() === ''}
                >
                  <PlusIcon />
                  Agregar nota
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>

      <DeleteConfirmationDialog
        open={toDelete !== null}
        onOpenChange={(isDialogOpen) => {
          if (!isDialogOpen) {
            setToDelete(null);
          }
        }}
        entityType="nota"
        itemName={toDelete ? `de ${toDelete.who ?? 'la bitácora'}` : ''}
        onConfirm={() => {
          void confirmDelete();
        }}
        loading={isSaving}
      />
    </Card>
  );
}

interface LogEntryProps {
  entry: ActivityEntry;
  isOpen: boolean;
  /** The text being edited, when this note is in edit mode. */
  editing: { id: string; text: string } | null;
  isSaving: boolean;
  onStartEdit: () => void;
  onEditChange: (text: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onDelete: () => void;
}

function LogEntry({
  entry,
  isOpen,
  editing,
  isSaving,
  onStartEdit,
  onEditChange,
  onCancelEdit,
  onSaveEdit,
  onDelete,
}: LogEntryProps) {
  const note = entry.note;
  const SystemIcon = entry.kind === 'note' ? null : systemIcons[entry.kind];
  const menuActions =
    note?.canChange && isOpen && !editing
      ? pickRowActions(
          { key: 'edit', label: 'Editar', icon: PencilIcon, onSelect: onStartEdit },
          {
            key: 'delete',
            label: 'Borrar',
            icon: Trash2Icon,
            isDestructive: true,
            onSelect: onDelete,
          }
        )
      : [];

  return (
    <li className="flex items-start gap-3 text-sm">
      {SystemIcon ? (
        <span
          className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-full"
          aria-hidden
        >
          <SystemIcon className="size-4" />
        </span>
      ) : (
        <InitialsAvatar name={entry.who ?? '?'} size="sm" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2">
          <span className="font-medium">{entry.who ?? (note ? 'Sin autor' : 'Sistema')}</span>
          <span className="text-muted-foreground text-xs">{formatStageDate(entry.at)}</span>
          {note?.editedAt ? (
            <span className="text-muted-foreground text-xs">
              editado · {formatStageDate(note.editedAt)}
            </span>
          ) : null}
          {menuActions.length > 0 ? (
            <div className="ml-auto">
              <RowActionsMenu actions={menuActions} rowLabel="la nota" />
            </div>
          ) : null}
        </div>
        {editing ? (
          <div className="flex flex-col gap-2">
            <DictatedTextarea
              aria-label="Editar la nota"
              value={editing.text}
              onChange={onEditChange}
              maxLength={2000}
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={onCancelEdit}>
                <XIcon />
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={onSaveEdit}
                disabled={isSaving || editing.text.trim() === ''}
              >
                <SaveIcon />
                Guardar
              </Button>
            </div>
          </div>
        ) : note ? (
          <p className="bg-muted/50 rounded-md px-3 py-2 whitespace-pre-line">{entry.text}</p>
        ) : (
          <p className="text-muted-foreground">{entry.text}</p>
        )}
      </div>
    </li>
  );
}
