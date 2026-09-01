export type AuthField = "displayName" | "email" | "password" | "confirmPassword";

export interface AuthFormState {
  fieldErrors?: Partial<Record<AuthField, string>>;
  message?: string;
  status: "idle" | "error" | "success";
}

export interface AccountSummary {
  displayName: string;
  email: string | null;
  id: string;
}

export const INITIAL_AUTH_FORM_STATE: AuthFormState = { status: "idle" };
