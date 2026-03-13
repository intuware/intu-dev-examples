const SUPPORTED_RESOURCES = new Set([
  "Patient",
  "Encounter",
  "Observation",
  "DiagnosticReport",
  "MedicationRequest",
  "AllergyIntolerance",
  "ServiceRequest",
  "Condition",
  "Immunization",
  "Appointment",
  "Coverage",
  "Procedure",
]);

export function validate(msg: IntuMessage): void {
  if (msg.body === null || msg.body === undefined || typeof msg.body !== "object") {
    throw new Error("Message body must be a non-null FHIR resource object");
  }
  const resource = msg.body as { resourceType?: string };
  if (!resource.resourceType) {
    throw new Error("Missing required field: resourceType");
  }
  if (!SUPPORTED_RESOURCES.has(resource.resourceType)) {
    throw new Error(
      `Unsupported resource type: ${resource.resourceType}. Supported: ${[...SUPPORTED_RESOURCES].join(", ")}`
    );
  }
}
