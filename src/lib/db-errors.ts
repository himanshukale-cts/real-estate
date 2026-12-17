/**
 * Maps database errors to messages safe to show users. Our RPCs raise
 * user-facing messages with custom SQLSTATEs (see the foundation migration);
 * anything else becomes a generic message so internals never leak.
 */
export type DbErrorKind =
  | "auth_required"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "invalid"
  | "invalid_transition"
  | "duplicate"
  | "unknown";

const KINDS: Record<string, DbErrorKind> = {
  RE401: "auth_required",
  RE403: "forbidden",
  RE404: "not_found",
  RE409: "conflict",
  RE422: "invalid",
  RE423: "invalid_transition",
  RE424: "duplicate",
};

export const GENERIC_ERROR = "Something went wrong. Please try again.";

export function describeDbError(error: { code?: string; message?: string } | null | undefined): {
  kind: DbErrorKind;
  message: string;
} {
  const kind = (error?.code && KINDS[error.code]) || "unknown";
  if (kind === "unknown") return { kind, message: GENERIC_ERROR };
  return { kind, message: error?.message || GENERIC_ERROR };
}
