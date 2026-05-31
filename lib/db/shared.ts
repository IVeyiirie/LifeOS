export type ServiceStatus = "up" | "down" | "skipped";

export type ServiceCheck = {
  status: ServiceStatus;
  message?: string;
};

export function skippedCheck(message: string): ServiceCheck {
  return { status: "skipped", message };
}

export function upCheck(message?: string): ServiceCheck {
  return message ? { status: "up", message } : { status: "up" };
}

export function downCheck(message: string): ServiceCheck {
  return { status: "down", message };
}
