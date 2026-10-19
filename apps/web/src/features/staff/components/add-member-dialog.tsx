'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
} from '@core/ui';
import { useState, type SyntheticEvent } from 'react';

import { EMPTY_MEMBER_FORM } from '../staff.constants';
import { isMemberFormComplete, type MemberFormData } from '../staff.types';

import { PasswordField } from './password-field';
import { RoleField } from './role-field';

interface AddMemberDialogProps {
  isSaving: boolean;
  onSubmit: (form: MemberFormData) => void;
  onClose: () => void;
}

/** Mount it only while open, so every time starts from an empty form. */
export function AddMemberDialog({ isSaving, onSubmit, onClose }: AddMemberDialogProps) {
  const [formData, setFormData] = useState<MemberFormData>(EMPTY_MEMBER_FORM);

  const setField = <K extends keyof MemberFormData>(key: K, value: MemberFormData[K]) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(formData);
  };

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Sumar al equipo</DialogTitle>
            <DialogDescription>
              Entra con su email y esta contraseña. Si ya tiene cuenta en otro taller, se suma con
              la contraseña que ya usa.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="member-name">Nombre</FieldLabel>
              <Input
                id="member-name"
                value={formData.name}
                onChange={(event) => {
                  setField('name', event.target.value);
                }}
                required
                autoFocus
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="member-email">Email</FieldLabel>
              <Input
                id="member-email"
                type="email"
                autoComplete="off"
                value={formData.email}
                onChange={(event) => {
                  setField('email', event.target.value);
                }}
                required
              />
            </Field>
            <RoleField
              id="member-role"
              value={formData.role}
              onChange={(role) => {
                setField('role', role);
              }}
            />
            <PasswordField
              id="member-password"
              label="Contraseña inicial"
              value={formData.password}
              onChange={(password) => {
                setField('password', password);
              }}
            />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isMemberFormComplete(formData)}>
              {isSaving ? 'Guardando…' : 'Sumar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
