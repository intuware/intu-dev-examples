export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const row = msg.body as Record<string, unknown>;
  const patientName = String(row.patient_name || "Patient");
  const appointmentDate = row.appointment_date;
  const providerName = String(row.provider_name || "your provider");
  const department = String(row.department || "");

  const dateStr =
    appointmentDate instanceof Date
      ? appointmentDate.toLocaleString()
      : String(appointmentDate);

  const body = [
    `Dear ${patientName},`,
    "",
    "This is a reminder for your upcoming appointment:",
    "",
    `  Date/Time: ${dateStr}`,
    `  Provider:  ${providerName}`,
    department ? `  Department: ${department}` : "",
    "",
    "Please arrive 15 minutes before your scheduled time.",
    "",
    "If you need to reschedule, please contact our office.",
    "",
    "Thank you,",
    "Hospital Scheduling",
  ]
    .filter(Boolean)
    .join("\n");

  return { body };
}
