import { z } from "zod";
import { CONFIG_KEYS } from "./apps";

/** Admin → Apps: compose a notification. */
export const sendNotificationSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(80, "Title must be 80 characters or less"),
  body: z.string().trim().min(1, "Message is required").max(240, "Message must be 240 characters or less"),
  path: z
    .string()
    .trim()
    .max(255)
    .refine((p) => p === "" || (p.startsWith("/") && !p.startsWith("//")), {
      message: "Link must be a path on the website, like /blog/my-post",
    })
    .optional(),
  audience: z.enum(["all", "mobile", "desktop"]).default("all"),
});

const version = z
  .string()
  .trim()
  .regex(/^\d+(\.\d+){0,3}$/, "Use a version like 1.2.0");
const url = z
  .string()
  .trim()
  .max(500)
  .refine((u) => /^https:\/\//i.test(u), { message: "Use an https:// link" });

/** Admin → Apps: release settings. Every key is optional. */
export const appConfigSchema = z
  .object(
    Object.fromEntries(
      CONFIG_KEYS.map((key) => [key, (key.endsWith("_url") ? url : version).optional()])
    ) as Record<(typeof CONFIG_KEYS)[number], z.ZodOptional<z.ZodString>>
  )
  .strict();
