import { z } from "zod";

export const reportCategories = [
  "Penyalahgunaan Akses Sistem",
  "Pelanggaran Kode Etik",
  "Kebocoran Data/Privasi",
  "Konflik Kepentingan",
  "Lainnya",
] as const;

export const reportStatuses = [
  "PENDING",
  "INVESTIGATING",
  "RESOLVED",
  "REJECTED",
] as const;

export const reportStatusSchema = z.enum(reportStatuses);
export type ReportStatus = z.infer<typeof reportStatusSchema>;

const identitySchema = z
  .object({
    name: z
      .string()
      .trim()
      .max(120, "Nama maksimal 120 karakter.")
      .optional(),
    email: z
      .string()
      .trim()
      .max(254, "Email maksimal 254 karakter.")
      .email("Masukkan alamat email yang valid.")
      .optional()
      .or(z.literal("")),
  })
  .strict();

const reportFields = {
  category: z.enum(reportCategories),
  title: z
    .string()
    .trim()
    .min(1, "Judul wajib diisi.")
    .max(160, "Judul maksimal 160 karakter."),
  description: z
    .string()
    .trim()
    .min(1, "Kronologi wajib diisi.")
    .max(20_000, "Kronologi maksimal 20.000 karakter."),
  evidenceNote: z
    .string()
    .trim()
    .max(2_000, "Catatan bukti maksimal 2.000 karakter.")
    .optional(),
};

export const reportSubmissionSchema = z.discriminatedUnion("isAnonymous", [
  z
    .object({
      ...reportFields,
      isAnonymous: z.literal(true),
    })
    .strict(),
  z
    .object({
      ...reportFields,
      isAnonymous: z.literal(false),
      identity: identitySchema.optional(),
    })
    .strict(),
]);

export const trackingQuerySchema = z.object({
  ticketCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^WBS-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Format kode tiket tidak valid."),
});

export const loginSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, "Nama pengguna wajib diisi.")
      .max(64, "Nama pengguna maksimal 64 karakter."),
    password: z
      .string()
      .min(1, "Kata sandi wajib diisi.")
      .max(128, "Kata sandi maksimal 128 karakter."),
  })
  .strict();

export const reportIdSchema = z.string().uuid();

export const reportUpdateSchema = z
  .object({
    status: reportStatusSchema,
    adminNote: z.string().trim().max(20_000).optional(),
  })
  .strict();

export const reportStatusFilterSchema = z.object({
  status: reportStatusSchema.optional(),
});
