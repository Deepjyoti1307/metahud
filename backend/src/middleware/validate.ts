import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { ValidationError } from "../lib/errors";

type Part = "body" | "query" | "params";

/**
 * Validate a request slice against a Zod schema. On success the parsed (and
 * coerced) value replaces the original so handlers receive clean, typed data.
 * Validation errors become a 400 VALIDATION_ERROR with per-field messages.
 */
export function validate(
  partOrSchema: Part | ZodTypeAny,
  maybeSchema?: ZodTypeAny,
): (req: Request, res: Response, next: NextFunction) => void {
  const part: Part = typeof partOrSchema === "string" ? partOrSchema : "body";
  const schema: ZodTypeAny = typeof partOrSchema === "string" ? maybeSchema! : partOrSchema;

  return (req, _res, next) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const issues = result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      }));
      return next(new ValidationError("Validation failed", issues));
    }
    req[part] = result.data;
    next();
  };
}
