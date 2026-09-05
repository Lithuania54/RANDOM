"use client";

import { useActionState } from "react";

import {
  requestPasswordRecoveryAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
} from "@/features/auth/auth-actions";
import { INITIAL_AUTH_FORM_STATE, type AuthFormState } from "@/features/auth/auth-contract";

import styles from "./auth.module.css";

function FormStatus({ state }: { state: AuthFormState }) {
  if (!state.message) return null;
  return (
    <p
      className={styles.status}
      data-status={state.status}
      role={state.status === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      {state.message}
    </p>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span className={styles.fieldError} id={id} role="alert">
      {message}
    </span>
  );
}

function SubmitButton({ pending, children }: { pending: boolean; children: string }) {
  return (
    <button className={styles.submit} type="submit" disabled={pending}>
      {pending ? "Working…" : children}
    </button>
  );
}

export function SignInForm({ returnTo }: { returnTo: string }) {
  const [state, action, pending] = useActionState(signInAction, INITIAL_AUTH_FORM_STATE);
  return (
    <form className={styles.form} action={action} noValidate>
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className={styles.field}>
        <span>Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "sign-in-email-error" : undefined}
        />
        <FieldError id="sign-in-email-error" message={state.fieldErrors?.email} />
      </label>
      <label className={styles.field}>
        <span>Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={
            state.fieldErrors?.password ? "sign-in-password-error" : undefined
          }
        />
        <FieldError id="sign-in-password-error" message={state.fieldErrors?.password} />
      </label>
      <FormStatus state={state} />
      <SubmitButton pending={pending}>Sign in</SubmitButton>
    </form>
  );
}

export function SignUpForm({ returnTo = "/explore" }: { returnTo?: string }) {
  const [state, action, pending] = useActionState(signUpAction, INITIAL_AUTH_FORM_STATE);
  return (
    <form className={styles.form} action={action} noValidate>
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className={styles.field}>
        <span>Display name</span>
        <input
          name="displayName"
          type="text"
          autoComplete="name"
          maxLength={80}
          required
          aria-invalid={Boolean(state.fieldErrors?.displayName)}
          aria-describedby={
            state.fieldErrors?.displayName ? "sign-up-name-error" : undefined
          }
        />
        <FieldError id="sign-up-name-error" message={state.fieldErrors?.displayName} />
      </label>
      <label className={styles.field}>
        <span>Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "sign-up-email-error" : undefined}
        />
        <FieldError id="sign-up-email-error" message={state.fieldErrors?.email} />
      </label>
      <label className={styles.field}>
        <span>Password</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby="sign-up-password-help sign-up-password-error"
        />
        <small id="sign-up-password-help">
          At least 8 characters, including a letter and number.
        </small>
        <FieldError id="sign-up-password-error" message={state.fieldErrors?.password} />
      </label>
      <label className={styles.field}>
        <span>Confirm password</span>
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          aria-describedby={
            state.fieldErrors?.confirmPassword ? "sign-up-confirm-error" : undefined
          }
        />
        <FieldError
          id="sign-up-confirm-error"
          message={state.fieldErrors?.confirmPassword}
        />
      </label>
      <FormStatus state={state} />
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    requestPasswordRecoveryAction,
    INITIAL_AUTH_FORM_STATE,
  );
  return (
    <form className={styles.form} action={action} noValidate>
      <label className={styles.field}>
        <span>Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "recovery-email-error" : undefined}
        />
        <FieldError id="recovery-email-error" message={state.fieldErrors?.email} />
      </label>
      <FormStatus state={state} />
      <SubmitButton pending={pending}>Send recovery link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(
    updatePasswordAction,
    INITIAL_AUTH_FORM_STATE,
  );
  return (
    <form className={styles.form} action={action} noValidate>
      <label className={styles.field}>
        <span>New password</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby="reset-password-help reset-password-error"
        />
        <small id="reset-password-help">
          At least 8 characters, including a letter and number.
        </small>
        <FieldError id="reset-password-error" message={state.fieldErrors?.password} />
      </label>
      <label className={styles.field}>
        <span>Confirm new password</span>
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          aria-describedby={
            state.fieldErrors?.confirmPassword ? "reset-confirm-error" : undefined
          }
        />
        <FieldError id="reset-confirm-error" message={state.fieldErrors?.confirmPassword} />
      </label>
      <FormStatus state={state} />
      <SubmitButton pending={pending}>Update password</SubmitButton>
    </form>
  );
}
