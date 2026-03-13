export function validate(msg: IntuMessage): void {
  if (msg.body === null || msg.body === undefined || typeof msg.body !== "object") {
    throw new Error("Message body must be a non-null object");
  }
  const resource = msg.body as { resourceType?: string };
  if (resource.resourceType !== "MedicationRequest") {
    throw new Error("Expected MedicationRequest resource, got: " + (resource.resourceType ?? "undefined"));
  }
}
