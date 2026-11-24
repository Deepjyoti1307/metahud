import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ApiError, toApiError } from "../lib/errors";

/**
 * Final error handler. Maps ApiError (and known Prisma errors) to the stable
 * typed envelope. Internal detail (SQL, stack, raw payloads) is never leaked
 * to clients — only logged server-side.
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json(
    toApiError(new ApiError(404, "NOT_FOUND", "Route not found")),
  );
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  // Known ApiError → its status + code.
  if (err instanceof ApiError) {
    res.status(err.status).json(toApiError(err));
    return;
  }

  // Prisma unique-constraint violation → 409 CONFLICT (e.g. duplicate email).
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json(
        toApiError(
          new ApiError(409, "CONFLICT", "A resource with that unique value already exists"),
        ),
      );
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json(toApiError(new ApiError(404, "NOT_FOUND", "Record not found")));
      return;
    }
    // eslint-disable-next-line no-console
    console.error("[prisma]", err.code, err.message);
    res.status(500).json(toApiError(new ApiError(500, "INTERNAL_ERROR", "Internal error")));
    return;
  }

  // Multer file-size limit → 413.
  if (err && typeof err === "object" && "code" in err && err.code === "LIMIT_FILE_SIZE") {
    res.status(413).json(
      toApiError(new ApiError(413, "FILE_TOO_LARGE", "Uploaded file exceeds the size limit")),
    );
    return;
  }

  // Unknown → generic 500, log full detail server-side only.
  // eslint-disable-next-line no-console
  console.error("[errorHandler]", err);
  res.status(500).json(toApiError(new ApiError(500, "INTERNAL_ERROR", "Internal error")));
}
