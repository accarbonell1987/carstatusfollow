'use client';

import {
  Field,
  FieldDescription,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';

import type { StaffRole } from '../staff.types';

import { roleDescriptions, roleLabels, staffRoles } from '@/shared';

interface RoleFieldProps {
  id: string;
  value: StaffRole;
  onChange: (role: StaffRole) => void;
}

/** The role picker, with what the chosen role may do spelled out under it. */
export function RoleField({ id, value, onChange }: RoleFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Rol</FieldLabel>
      <Select
        value={value}
        onValueChange={(role) => {
          onChange(role as StaffRole);
        }}
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {staffRoles.map((role) => (
            <SelectItem key={role} value={role}>
              {roleLabels[role]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>{roleDescriptions[value]}</FieldDescription>
    </Field>
  );
}
