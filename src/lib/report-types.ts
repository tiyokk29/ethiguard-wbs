export type InspectorField = {
  label: string;
  encrypted: string | null;
  plaintext: string | null;
  plainBytes: number | null;
  cipherBytes: number | null;
  storedBytes: number | null;
  integrity: "verified" | "failed" | "not-applicable";
};
