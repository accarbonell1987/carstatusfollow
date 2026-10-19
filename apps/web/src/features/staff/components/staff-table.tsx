import { Badge } from '@core/ui';

import type { StaffMember } from '../staff.types';

import { MemberActionsMenu } from './member-actions-menu';

import { roleLabels } from '@/shared';
import { DataTable, type DataTableColumn } from '@/shared/components';

interface StaffTableProps {
  members: StaffMember[];
  /** The signed-in owner: their own row has no actions, they change it from Mi cuenta. */
  currentUserId: string;
  isLoading: boolean;
  onChangeRole: (member: StaffMember) => void;
  onResetPassword: (member: StaffMember) => void;
  onRemove: (member: StaffMember) => void;
}

export function StaffTable({
  members,
  currentUserId,
  isLoading,
  onChangeRole,
  onResetPassword,
  onRemove,
}: StaffTableProps) {
  const columns: DataTableColumn<StaffMember>[] = [
    {
      key: 'name',
      header: 'Nombre',
      mobile: 'title',
      render: (member) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{member.name}</span>
          {member.id === currentUserId ? <Badge variant="outline">Vos</Badge> : null}
        </div>
      ),
    },
    { key: 'email', header: 'Email', mobile: 'detail', render: (member) => member.email },
    {
      key: 'role',
      header: 'Rol',
      mobile: 'aside',
      render: (member) => <Badge variant="secondary">{roleLabels[member.role]}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-16',
      mobile: 'aside',
      render: (member) =>
        member.id === currentUserId ? null : (
          <MemberActionsMenu
            member={member}
            onChangeRole={onChangeRole}
            onResetPassword={onResetPassword}
            onRemove={onRemove}
          />
        ),
    },
  ];

  return (
    <DataTable
      items={members}
      columns={columns}
      getRowKey={(member) => member.id}
      loading={isLoading}
      emptyMessage="Todavía no hay nadie en el equipo."
    />
  );
}
