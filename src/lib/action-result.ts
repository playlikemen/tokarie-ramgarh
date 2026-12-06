export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "CONFLICT"
  | "INSUFFICIENT_STOCK"
  | "RATE_LIMITED"
  | "PAYMENT_FAILED"
  | "INTERNAL";

export interface ActionError {
  code: ErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
  details?: unknown;
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError };

/**
 * Constructs a successful ActionResult payload.
 */
export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

/**
 * Constructs a failed ActionResult payload with an ErrorCode and optional field errors or details.
 */
export function err(
  code: ErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
  details?: unknown,
): ActionResult<never> {
  return {
    ok: false,
    error: {
      code,
      message,
      ...(fieldErrors !== undefined ? { fieldErrors } : {}),
      ...(details !== undefined ? { details } : {}),
    },
  };
}
