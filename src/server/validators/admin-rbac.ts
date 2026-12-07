import { z } from "zod";

export const promoteStaffSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Enter the user's registered email address.")
      .max(200)
      .transform((v) => v.toLowerCase()),
    roleId: z.string().uuid("Select a valid role."),
  })
  .strict();

export const updateStaffSchema = z
  .object({
    userId: z.string().uuid("Invalid user ID."),
    roleId: z.string().uuid("Select a valid role."),
    isActive: z.boolean(),
  })
  .strict();

export const createRoleSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(2, "Role key must be at least 2 characters.")
      .max(50, "Role key is too long.")
      .regex(
        /^[a-z0-9_]+$/,
        "Role key must use lowercase letters, numbers, and underscores.",
      ),
    name: z
      .string()
      .trim()
      .min(2, "Role name must be at least 2 characters.")
      .max(80, "Role name is too long."),
    description: z
      .string()
      .trim()
      .max(400, "Description must be 400 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    permissions: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one permission."),
  })
  .strict();

export const updateRoleSchema = z
  .object({
    id: z.string().uuid("Invalid role ID."),
    name: z
      .string()
      .trim()
      .min(2, "Role name must be at least 2 characters.")
      .max(80, "Role name is too long."),
    description: z
      .string()
      .trim()
      .max(400, "Description must be 400 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    permissions: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one permission."),
  })
  .strict();

export type PromoteStaffInput = z.infer<typeof promoteStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
