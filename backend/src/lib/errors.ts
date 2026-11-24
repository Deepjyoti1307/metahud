import type { ApiError as ApiErrorDTO } from "@aroma/shared";

type ErrorCode = ApiErrorDTO["error"]["code"];

/**
 * Domain error base. Carries a stable machine-readable `code` and an
 * end-user-safe `message`. Internal detail (raw SQL, stack, payment payloads)
 * must NEVER be put in `message`.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(status: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = code;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends ApiError {
  constructor(message = "Validation failed", details?: unknown) {
    super(400, "VALIDATION_ERROR", message, details);
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = "Authentication required") {
    super(401, "UNAUTHENTICATED", message);
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = "Permission denied") {
    super(403, "FORBIDDEN", message);
  }
}

export class NotFoundError extends ApiError {
  constructor(message = "Resource not found") {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictError extends ApiError {
  constructor(message = "Resource conflict", details?: unknown) {
    super(409, "CONFLICT", message, details);
  }
}

export class FileTooLargeError extends ApiError {
  constructor(message = "File too large") {
    super(413, "FILE_TOO_LARGE", message);
  }
}

export class RateLimitError extends ApiError {
  constructor(message = "Too many requests") {
    super(429, "RATE_LIMITED", message);
  }
}

/** Serialize an ApiError to the shared DTO envelope. */
export function toApiError(err: ApiError): ApiErrorDTO {
  return { error: { code: err.code, message: err.message } };
}
