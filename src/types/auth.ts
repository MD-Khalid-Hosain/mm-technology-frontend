/** Signed-in customer as returned by the Laravel auth endpoints. */
export type Customer = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
};

/** Result of an auth Server Action, rendered by its form. */
export type AuthFormState<Field extends string, Values> = {
  /** Form-level message, e.g. wrong credentials or a server problem. */
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** Submitted values to refill the form (never passwords). */
  values?: Values;
  /** Signed in: the page to load next (see `useSignedInRedirect`). */
  redirectTo?: string;
};

export type LoginField = "login" | "password";
export type LoginState = AuthFormState<LoginField, { login: string; remember: boolean }>;

export type RegisterField = "name" | "phone" | "email" | "password" | "passwordConfirmation";
export type RegisterValues = { name: string; phone: string; email: string };
export type RegisterState = AuthFormState<RegisterField, RegisterValues>;

/**
 * Registration waiting for its one-time code. The account is created only
 * when the code is verified. Phone and email arrive masked from the API.
 */
export type PendingRegistration = {
  id: string;
  /** Masked, e.g. "019******27". */
  phone: string;
  /** Masked, e.g. "kh***@gmail.com". */
  email: string;
  codeLength: number;
  /** Seconds until the current code expires. */
  expiresIn: number;
  /** Seconds until "Resend code" is allowed. */
  resendIn: number;
};

/**
 * Password reset waiting for its one-time code (`verified: false`), or for the
 * new password once the code has been confirmed (`verified: true`; `expiresIn`
 * is then the time left to choose it). Phone and email arrive masked; email is
 * empty when the account has none.
 */
export type PasswordReset = PendingRegistration & { verified: boolean };

export type ForgotPasswordState = AuthFormState<"login", { login: string }>;

export type NewPasswordField = "password" | "passwordConfirmation";
export type NewPasswordState = AuthFormState<NewPasswordField, never> & {
  /** The reset is gone (expired, already used): only "Start over" helps. */
  closed?: boolean;
};

/** Result of submitting the one-time code. */
export type OtpState = {
  error?: string;
  /** The registration or reset is gone (expired, too many attempts): only "Start over" helps. */
  closed?: boolean;
  /** Verified and signed in: the page to load next (see `useSignedInRedirect`). */
  redirectTo?: string;
};

/** Result of "Resend code": the refreshed registration, or why it failed. */
export type OtpResendState = {
  error?: string;
  verification?: PendingRegistration;
};
