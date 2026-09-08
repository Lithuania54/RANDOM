"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import type { AuthFormState } from "@/features/auth/auth-contract";
import {
  authErrorState,
  isAccountExistenceError,
  reportAuthDiagnostic,
} from "@/features/auth/auth-errors";
import { getSafeReturnPath } from "@/features/auth/safe-return-path";
import { RECOVERY_PROOF_COOKIE } from "@/features/auth/recovery-proof";
import { readDisplayName, readEmail, readPassword } from "@/features/auth/auth-validation";
import { getSiteUrl } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function signInAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const emailResult = readEmail(formData);
  if (emailResult.error) return emailResult.error;
  const passwordResult = readPassword(formData);
  if (passwordResult.error) return passwordResult.error;
  const returnToValue = formData.get("returnTo");
  const returnTo = getSafeReturnPath(
    typeof returnToValue === "string" ? returnToValue : null,
  );

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: emailResult.email,
      password: passwordResult.password,
    });
    if (error) {
      reportAuthDiagnostic("sign-in", error);
      return authErrorState(error, "sign-in");
    }
  } catch (error) {
    reportAuthDiagnostic("sign-in", error);
    return authErrorState(error, "sign-in");
  }

  redirect(returnTo);
}

export async function signUpAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const displayNameResult = readDisplayName(formData);
  if (displayNameResult.error) return displayNameResult.error;
  const emailResult = readEmail(formData);
  if (emailResult.error) return emailResult.error;
  const passwordResult = readPassword(formData, { confirm: true });
  if (passwordResult.error) return passwordResult.error;

  let hasSession = false;
  const returnValue = formData.get("returnTo");
  const returnTo = getSafeReturnPath(typeof returnValue === "string" ? returnValue : null);

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: emailResult.email,
      password: passwordResult.password,
      options: {
        data: { display_name: displayNameResult.displayName },
        emailRedirectTo: `${getSiteUrl()}/auth/callback`,
      },
    });
    if (error && !isAccountExistenceError(error)) {
      reportAuthDiagnostic("sign-up", error);
      return authErrorState(error, "sign-up");
    }
    hasSession = Boolean(data.session);
    if (!hasSession)
      (await cookies()).set("discovery-auth-return", returnTo, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/auth/callback",
        maxAge: 1800,
      });
  } catch (error) {
    reportAuthDiagnostic("sign-up", error);
    return authErrorState(error, "sign-up");
  }

  if (hasSession) redirect(returnTo);

  return {
    status: "success",
    message:
      "Check your email for the confirmation link. If an account already exists, no additional email may be sent.",
  };
}

export async function requestPasswordRecoveryAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const emailResult = readEmail(formData);
  if (emailResult.error) return emailResult.error;

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(emailResult.email, {
      redirectTo: `${getSiteUrl()}/auth/recovery`,
    });
    if (error) {
      reportAuthDiagnostic("recovery", error);
      return authErrorState(error, "recovery");
    }
  } catch (error) {
    reportAuthDiagnostic("recovery", error);
    return authErrorState(error, "recovery");
  }

  return {
    status: "success",
    message: "If the account exists, a recovery link is waiting in its email inbox.",
  };
}

export async function updatePasswordAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const passwordResult = readPassword(formData, { confirm: true });
  if (passwordResult.error) return passwordResult.error;

  try {
    const cookieStore = await cookies();
    if (!cookieStore.get(RECOVERY_PROOF_COOKIE)?.value) {
      return {
        status: "error",
        message: "This recovery link is invalid or expired. Request a new one.",
      };
    }
    const supabase = await createSupabaseServerClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError || !claimsData?.claims?.sub) {
      return {
        status: "error",
        message: "This recovery link is invalid or expired. Request a new one.",
      };
    }
    const { error } = await supabase.auth.updateUser({
      password: passwordResult.password,
    });
    if (error) {
      reportAuthDiagnostic("password", error);
      return authErrorState(error, "password");
    }
    cookieStore.delete({ name: RECOVERY_PROOF_COOKIE, path: "/reset-password" });
  } catch (error) {
    reportAuthDiagnostic("password", error);
    return authErrorState(error, "password");
  }

  redirect("/reset-password?updated=1");
}
