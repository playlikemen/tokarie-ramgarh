import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { type ActionResult, err, ok } from "@/lib/action-result";
import { AppError, toActionError } from "@/server/errors";
import { log } from "@/server/log";

/**
 * Wraps a Server Action with Zod input validation and typed ActionResult error mapping.
 * Preserves Next.js redirect/notFound control-flow errors via unstable_rethrow.
 */
export function action<TSchema extends z.ZodTypeAny, TOutput>(
  schema: TSchema,
  handler: (input: z.infer<TSchema>) => Promise<TOutput>,
): (rawInput: unknown) => Promise<ActionResult<TOutput>> {
  return async (rawInput: unknown): Promise<ActionResult<TOutput>> => {
    const parsed = schema.safeParse(rawInput);
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      const fieldErrors: Record<string, string[]> = {};
      for (const [key, messages] of Object.entries(flattened.fieldErrors)) {
        if (Array.isArray(messages) && messages.length > 0) {
          fieldErrors[key] = messages.filter(
            (m): m is string => typeof m === "string",
          );
        }
      }
      const message =
        flattened.formErrors[0] ?? "Please check the highlighted fields.";
      return err("VALIDATION", message, fieldErrors);
    }

    try {
      const data = await handler(parsed.data);
      return ok(data);
    } catch (error) {
      unstable_rethrow(error);
      if (!(error instanceof AppError)) {
        log.error("action.unhandled_error", {
          errorName: error instanceof Error ? error.name : "UnknownError",
          message: error instanceof Error ? error.message : String(error),
        });
      }
      return { ok: false, error: toActionError(error) };
    }
  };
}
