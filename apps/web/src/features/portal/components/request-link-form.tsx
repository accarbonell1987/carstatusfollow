'use client';

import {
  Alert,
  AlertDescription,
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Spinner,
} from '@core/ui';
import { useState, type SyntheticEvent } from 'react';

interface RequestLinkFormProps {
  onSubmit: (email: string) => void;
  isSubmitting: boolean;
  errorMessage: string | null;
}

/** Asks for the email the shop has on file, to send the portal link there. */
export function RequestLinkForm({ onSubmit, isSubmitting, errorMessage }: RequestLinkFormProps) {
  const [email, setEmail] = useState('');

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(email.trim());
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel htmlFor="portal-email">Tu email</FieldLabel>
          <Input
            id="portal-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            required
          />
        </Field>
        <Button type="submit" disabled={isSubmitting || email.trim() === ''}>
          {isSubmitting ? <Spinner /> : null}
          Mandame el link
        </Button>
      </FieldGroup>
    </form>
  );
}
