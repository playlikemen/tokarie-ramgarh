import { z } from "zod";

export const loginSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(1, "Password is required.")
      .max(128, "Password is too long."),
  })
  .strict();

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name is too long."),
    email: z.string().trim().email("Enter a valid email address."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z
      .string()
      .min(8, "Please confirm your password.")
      .max(128, "Password is too long."),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address."),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "Reset token is missing or invalid."),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z
      .string()
      .min(8, "Please confirm your new password.")
      .max(128, "Password is too long."),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name is too long."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required.")
      .max(128, "Password is too long."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z
      .string()
      .min(8, "Please confirm your new password.")
      .max(128, "Password is too long."),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const addressIdSchema = z
  .object({
    addressId: z.string().uuid("Invalid address identifier."),
  })
  .strict();

export const cancelCustomerOrderSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    reason: z
      .string()
      .trim()
      .max(500, "Reason must be 500 characters or less.")
      .optional()
      .default(""),
  })
  .strict();

export const requestReturnOrderSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    reason: z
      .string()
      .trim()
      .min(5, "Please describe why you are requesting a return (min 5 characters).")
      .max(500, "Reason must be 500 characters or less."),
  })
  .strict();

export const markNotificationReadSchema = z
  .object({
    notificationId: z.string().uuid("Invalid notification identifier."),
  })
  .strict();

export const emptyAccountActionSchema = z.object({}).strict();

const NEXT_PATH_BASE = "https://local.invalid";

/**
 * Ensures `?next=` redirects stay strictly relative to this origin.
 * Control characters and backslashes are rejected outright because browsers
 * strip/normalise them (e.g. `/\t/evil.com` becomes `//evil.com`).
 */
export function sanitizeNextPath(
  raw?: string | null,
  fallback = "/account",
): string {
  if (!raw) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(raw)) return fallback;
  try {
    const url = new URL(raw.trim(), NEXT_PATH_BASE);
    if (url.origin !== NEXT_PATH_BASE) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CancelCustomerOrderInput = z.infer<typeof cancelCustomerOrderSchema>;
export type RequestReturnOrderInput = z.infer<typeof requestReturnOrderSchema>;
