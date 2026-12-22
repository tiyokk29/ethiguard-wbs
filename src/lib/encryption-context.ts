export type ReportEncryptedField =
  | "identity"
  | "title"
  | "description"
  | "evidenceNote"
  | "adminNote";

export function reportFieldAad(
  reportId: string,
  field: ReportEncryptedField,
): string {
  return `ethiguard:report:v1:${reportId}:${field}`;
}
