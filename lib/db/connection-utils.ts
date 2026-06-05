/** True when an error likely means the pooled client died (idle timeout, restart, etc.). */
export function isConnectionError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  const code = "code" in error ? String((error as NodeJS.ErrnoException).code ?? "") : "";

  return (
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT" ||
    code === "EPIPE" ||
    code === "57P01" || // admin_shutdown
    code === "57P03" || // cannot_connect_now
    code === "08006" || // connection_failure
    msg.includes("connection terminated") ||
    msg.includes("connection reset") ||
    msg.includes("connection closed") ||
    msg.includes("connection refused") ||
    msg.includes("timeout") ||
    msg.includes("socket hang up") ||
    msg.includes("cannot use a pool after calling end") ||
    msg.includes("client has encountered a connection error")
  );
}
