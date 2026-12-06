import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import {
  type ActionError,
  type ActionResult,
  type ErrorCode,
  ok,
} from "@/lib/action-result";
import { log } from "@/server/log";

const HTTP_STATUS_BY_CODE: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 400,
  CONFLICT: 409,
  INSUFFICIENT_STOCK: 409,
  RATE_LIMITED: 429,
  PAYMENT_FAILED: 402,
  INTERNAL: 500,
};

/**
 * Maps a domain ErrorCode to its canonical HTTP status code.
 */
export function httpStatusForErrorCode(code: ErrorCode): number {
  return HTTP_STATUS_BY_CODE[code];
}

export const toHttpStatus = httpStatusForErrorCode;

/**
 * Typed domain error thrown by services and guards, mapped to ActionResult or HTTP responses.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly fieldErrors?: Record<string, string[]>;
  readonly details?: unknown;
  readonly cause?: unknown;

  constructor(
    code: ErrorCode,
    message: string,
    opts?: {
      fieldErrors?: Record<string, string[]>;
      details?: unknown;
      cause?: unknown;
    },
  ) {
    super(
      message,
      opts?.cause !== undefined ? { cause: opts.cause } : undefined,
    );
    this.name = "AppError";
    this.code = code;
    this.statusCode = HTTP_STATUS_BY_CODE[code];
    this.fieldErrors = opts?.fieldErrors;
    this.details = opts?.details;
    this.cause = opts?.cause;
  }

  static unauthenticated(message = "Please sign in to continue.") {
    return new AppError("UNAUTHENTICATED", message);
  }

  static forbidden(
    message = "You do not have permission to perform this action.",
  ) {
    return new AppError("FORBIDDEN", message);
  }

  static notFound(message = "The requested resource was not found.") {
    return new AppError("NOT_FOUND", message);
  }

  static validation(
    message = "Please check the highlighted fields.",
    fieldErrors?: Record<string, string[]>,
  ) {
    return new AppError("VALIDATION", message, { fieldErrors });
  }

  static conflict(message: string, details?: unknown) {
    return new AppError("CONFLICT", message, { details });
  }

  static insufficientStock(message: string, details?: unknown) {
    return new AppError("INSUFFICIENT_STOCK", message, { details });
  }

  static rateLimited(
    message = "Too many requests. Please wait a moment and try again.",
  ) {
    return new AppError("RATE_LIMITED", message);
  }

  static paymentFailed(message: string, details?: unknown) {
    return new AppError("PAYMENT_FAILED", message, { details });
  }

  static internal(message = "Something went wrong. Please try again.") {
    return new AppError("INTERNAL", message);
  }
}

function normalizeDetails(
  details: unknown,
): Record<string, unknown> | undefined {
  if (details === undefined) return undefined;
  if (typeof details === "object" && details !== null && !Array.isArray(details)) {
    const record: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(details)) {
      record[key] = value;
    }
    return record;
  }
  return { value: details };
}

function zodErrorToActionError(err: z.core.$ZodError): ActionError {
  const flattened = z.flattenError(err);
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(flattened.fieldErrors)) {
    if (Array.isArray(messages)) {
      const strings = messages.filter(
        (msg): msg is string => typeof msg === "string",
      );
      if (strings.length > 0) {
        fieldErrors[key] = strings;
      }
    }
  }
  const message =
    flattened.formErrors[0] ?? "Please check the highlighted fields.";
  return {
    code: "VALIDATION",
    message,
    ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
  };
}

/**
 * Converts any thrown error into a client-safe ActionError, hiding raw internal messages.
 */
export function toActionError(err: unknown): ActionError {
  if (err instanceof AppError) {
    const details = normalizeDetails(err.details);
    return {
      code: err.code,
      message: err.message,
      ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
      ...(details ? { details } : {}),
    };
  }
  if (err instanceof z.core.$ZodError) {
    return zodErrorToActionError(err);
  }
  return {
    code: "INTERNAL",
    message: "Something went wrong. Please try again.",
  };
}

/**
 * Runs an async operation and maps thrown errors into a typed ActionResult,
 * while letting Next.js navigation control-flow errors propagate.
 */
export async function toActionResult<T>(
  fn: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return ok(data);
  } catch (error) {
    unstable_rethrow(error);
    if (
      !(error instanceof AppError) &&
      !(error instanceof z.core.$ZodError)
    ) {
      log.error("action.unhandled_error", { error });
    }
    return { ok: false, error: toActionError(error) };
  }
}

/**
 * Wraps a Server Action with Zod input validation and typed ActionResult error mapping.
 */
export function action<TSchema extends z.ZodType, TResult>(
  schema: TSchema,
  handler: (input: z.infer<TSchema>) => Promise<TResult>,
): (rawInput: unknown) => Promise<ActionResult<TResult>> {
  return async (rawInput: unknown): Promise<ActionResult<TResult>> => {
    const parsed = schema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, error: toActionError(parsed.error) };
    }
    return toActionResult(() => handler(parsed.data));
  };
}
