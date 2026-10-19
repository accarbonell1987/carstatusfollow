import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@core/ui';
import { MoreHorizontalIcon } from 'lucide-react';

import type { StaffMember } from '../staff.types';

interface MemberActionsMenuProps {
  member: StaffMember;
  onChangeRole: (member: StaffMember) => void;
  onResetPassword: (member: StaffMember) => void;
  onRemove: (member: StaffMember) => void;
}

export function MemberActionsMenu({
  member,
  onChangeRole,
  onResetPassword,
  onRemove,
}: MemberActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Acciones para ${member.name}`}>
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onSelect={() => {
            onChangeRole(member);
          }}
        >
          Cambiar rol
        </DropdownMenuItem>
        {/* A shared account's password belongs to its holder, not to this shop. */}
        <DropdownMenuItem
          disabled={member.hasOtherShops}
          onSelect={() => {
            onResetPassword(member);
          }}
        >
          {member.hasOtherShops ? 'Contraseña: la cambia la persona' : 'Nueva contraseña'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive"
          onSelect={() => {
            onRemove(member);
          }}
        >
          Quitar del equipo
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
