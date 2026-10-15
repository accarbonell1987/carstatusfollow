'use client';

import { UserCogIcon } from 'lucide-react';

import {
  AddMemberDialog,
  ChangeRoleDialog,
  RemoveMemberDialog,
  ResetPasswordDialog,
  StaffTable,
} from './components';
import { useStaff } from './hooks';
import type { MemberFormData, StaffRole } from './staff.types';

import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { CrudPageLayout } from '@/shared/components';

/** The team screen. Only owners reach it from the navigation; the API refuses everybody else. */
export function StaffPage() {
  const { canManageStaff } = usePermissions();

  if (!canManageStaff) {
    return (
      <p className="text-muted-foreground container mx-auto px-4 py-8 text-sm">
        Solo el dueño del taller administra el equipo.
      </p>
    );
  }

  return <StaffScreen />;
}

function StaffScreen() {
  const { profile } = useStaffSession();
  const staff = useStaff();
  const { dialog } = staff;

  const handleAdd = (form: MemberFormData) => {
    void staff.add(form);
  };

  const handleChangeRole = (role: StaffRole) => {
    if (dialog?.kind === 'role') {
      void staff.changeRole(dialog.member, role);
    }
  };

  const handleResetPassword = (password: string) => {
    if (dialog?.kind === 'password') {
      void staff.resetPassword(dialog.member, password);
    }
  };

  const handleRemove = () => {
    if (dialog?.kind === 'remove') {
      void staff.remove(dialog.member);
    }
  };

  return (
    <>
      <CrudPageLayout
        icon={<UserCogIcon className="h-8 w-8" />}
        title="Equipo"
        description="Quién trabaja en el taller y qué puede hacer cada uno."
        total={staff.members.length}
        countLabel={staff.members.length === 1 ? 'persona' : 'personas'}
        createLabel="Sumar persona"
        onCreateClick={() => {
          staff.openDialog({ kind: 'add' });
        }}
        error={staff.loadError}
        searchInput={null}
      >
        <StaffTable
          members={staff.members}
          currentUserId={profile.user.id}
          isLoading={staff.isLoading}
          onChangeRole={(member) => {
            staff.openDialog({ kind: 'role', member });
          }}
          onResetPassword={(member) => {
            staff.openDialog({ kind: 'password', member });
          }}
          onRemove={(member) => {
            staff.openDialog({ kind: 'remove', member });
          }}
        />
      </CrudPageLayout>

      {dialog?.kind === 'add' ? (
        <AddMemberDialog
          isSaving={staff.isSaving}
          onSubmit={handleAdd}
          onClose={staff.closeDialog}
        />
      ) : null}
      {dialog?.kind === 'role' ? (
        <ChangeRoleDialog
          key={dialog.member.id}
          member={dialog.member}
          isSaving={staff.isSaving}
          onSubmit={handleChangeRole}
          onClose={staff.closeDialog}
        />
      ) : null}
      {dialog?.kind === 'password' ? (
        <ResetPasswordDialog
          key={dialog.member.id}
          member={dialog.member}
          isSaving={staff.isSaving}
          onSubmit={handleResetPassword}
          onClose={staff.closeDialog}
        />
      ) : null}
      {dialog?.kind === 'remove' ? (
        <RemoveMemberDialog
          key={dialog.member.id}
          member={dialog.member}
          isRemoving={staff.isSaving}
          onConfirm={handleRemove}
          onClose={staff.closeDialog}
        />
      ) : null}
    </>
  );
}
