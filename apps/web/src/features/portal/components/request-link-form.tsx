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
import { MailIcon } from 'lucide-react';
import Link from 'next/link';
import { useState, type SyntheticEvent } from 'react';

import { routes } from '@/shared';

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
          <div className="relative">
            <MailIcon
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              id="portal-email"
              className="pl-9"
              type="email"
              autoComplete="email"
              placeholder="nombre@ejemplo.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
              required
            />
          </div>
        </Field>
        <Button type="submit" disabled={isSubmitting || email.trim() === ''}>
          {isSubmitting ? <Spinner /> : <MailIcon />}
          Mandame el link
        </Button>
        <p className="text-muted-foreground text-xs">
          El link sirve 7 días; con él, este celular queda adentro 90 días.
        </p>
        {/* Informed consent before the email is used, as Ley 7593/2025 asks; no checkbox,
            because asking for the link is already the customer's own act. */}
        <p className="text-muted-foreground text-xs">
          Al continuar aceptás la{' '}
          <Link href={routes.legalPrivacy} className="text-foreground underline underline-offset-4">
            Política de privacidad
          </Link>
          .
        </p>
      </FieldGroup>
    </form>
  );
}
