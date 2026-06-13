import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  organizationName: z
    .string()
    .min(2, "Organization name must be at least 2 characters")
    .max(100),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const createProjectSchema = z.object({
  name: z.string().min(1, "Project name is required").max(100),
  description: z.string().max(500).optional(),
});

export const cancelSubscriptionSchema = z.object({
  immediate: z.boolean().optional().default(false),
});

export const checkoutSchema = z.object({
  planId: z.string().cuid("Invalid plan ID"),
});

export const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE MY ACCOUNT"),
});

export const trackUsageSchema = z.object({
  metric: z.enum(["PROJECTS", "API_CALLS"]),
  value: z.number().int().min(1).optional(),
});
