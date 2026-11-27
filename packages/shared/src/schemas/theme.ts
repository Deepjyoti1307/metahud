import { z } from "zod";

export const themeConfigSchema = z.object({
  primaryColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid hex color")
    .default("#4D2F87"),
  accentColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid hex color")
    .default("#C084FC"),
  fontFamily: z.enum(["sans", "serif", "mono"]).default("sans"),
  bannerText: z.string().max(200).optional().default(""),
  announcement: z.string().max(300).optional().default(""),
  gridColumns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(4),
  density: z.enum(["compact", "comfortable"]).default("comfortable"),
});

export type ThemeConfigInput = z.infer<typeof themeConfigSchema>;
