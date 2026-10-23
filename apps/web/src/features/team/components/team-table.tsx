import { Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui';

import { NO_ROLE, roleLabels, statusLabels } from '../team.constants';
import { toRoleValue, toStaffRole, type TeamMember } from '../team.types';

import { DataTable, type DataTableColumn } from '@/shared/components';
import type { StaffRole } from '@/types/entities';

interface TeamTableProps {
  members: TeamMember[];
  isLoading: boolean;
  /** The member whose role is being saved; their select waits. */
  savingId: string | null;
  onRoleChange: (member: TeamMember, role: StaffRole | null) => void;
}

/** Everyone in the organization, with the CarStatus role the admin picks for each. */
export function TeamTable({ members, isLoading, savingId, onRoleChange }: TeamTableProps) {
  const columns: DataTableColumn<TeamMember>[] = [
    {
      key: 'person',
      header: 'Persona',
      mobile: 'title',
      render: (member) => (
        <div className="flex flex-col">
          <span className="font-medium">{member.name ?? member.email}</span>
          {member.name ? (
            <span className="text-muted-foreground text-xs">{member.email}</span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      mobile: 'detail',
      render: (member) => {
        const label = statusLabels[member.status];
        return label ? <Badge variant="outline">{label}</Badge> : 'Activo';
      },
    },
    {
      key: 'role',
      header: 'Rol en CarStatus',
      mobile: 'footer',
      render: (member) =>
        member.isAdmin ? (
          <Badge variant="secondary">Administrador · Dueño</Badge>
        ) : (
          <Select
            value={toRoleValue(member.role)}
            disabled={savingId === member.id}
            onValueChange={(value) => {
              onRoleChange(member, toStaffRole(value));
            }}
          >
            <SelectTrigger
              className="w-full sm:w-48"
              aria-label={`Rol de ${member.name ?? member.email}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="owner">{roleLabels.owner}</SelectItem>
              <SelectItem value="front_desk">{roleLabels.front_desk}</SelectItem>
              <SelectItem value={NO_ROLE}>Sin rol (entra como Asesor)</SelectItem>
            </SelectContent>
          </Select>
        ),
    },
  ];

  return (
    <DataTable
      items={members}
      columns={columns}
      getRowKey={(member) => member.id}
      loading={isLoading}
      emptyMessage="Todavía no hay nadie más en la organización."
    />
  );
}
