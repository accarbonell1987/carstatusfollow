'use client';

import {
  Alert,
  AlertDescription,
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  PasswordInput,
  Spinner,
} from '@core/ui';
import { useState, type SyntheticEvent } from 'react';

import type { SignInCredentials } from '../auth.types';

interface SignInFormProps {
  onSubmit: (credentials: SignInCredentials) => void;
  isSubmitting: boolean;
  errorMessage: string | null;
}

export function SignInForm({ onSubmit, isSubmitting, errorMessage }: SignInFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({ email: email.trim(), password });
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
          <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
          <Input
            id="sign-in-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="sign-in-password">Contraseña</FieldLabel>
          <PasswordInput
            id="sign-in-password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            required
          />
        </Field>
        <Button type="submit" disabled={isSubmitting || email === '' || password === ''}>
          {isSubmitting ? <Spinner /> : null}
          Ingresar
        </Button>
      </FieldGroup>
    </form>
  );
}
