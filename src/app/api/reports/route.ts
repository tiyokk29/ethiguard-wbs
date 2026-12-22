import { Prisma } from "@/generated/prisma/client";
import { randomInt, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { encryptText } from "@/lib/crypto";
import { reportFieldAad } from "@/lib/encryption-context";
import { prisma } from "@/lib/prisma";
import { readJsonBody, validationError } from "@/lib/http";
import { reportSubmissionSchema } from "@/lib/validation";

const TICKET_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function createTicketCode(): string {
  const characters = Array.from({ length: 8 }, () =>
    TICKET_ALPHABET[randomInt(TICKET_ALPHABET.length)],
  ).join("");

  return `WBS-${characters.slice(0, 4)}-${characters.slice(4)}`;
}

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = reportSubmissionSchema.safeParse(body.data);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const input = parsed.data;
  const reportId = randomUUID();
  const title = encryptText(input.title, reportFieldAad(reportId, "title"));
  const description = encryptText(
    input.description,
    reportFieldAad(reportId, "description"),
  );
  const identity =
    !input.isAnonymous && input.identity &&
    (input.identity.name || input.identity.email)
      ? encryptText(
          JSON.stringify({
            name: input.identity.name ?? "",
            email: input.identity.email ?? "",
          }),
          reportFieldAad(reportId, "identity"),
        )
      : null;
  const evidenceNote = input.evidenceNote
    ? encryptText(
        input.evidenceNote,
        reportFieldAad(reportId, "evidenceNote"),
      )
    : null;
  const encryptionTimeMs =
    title.durationMs +
    description.durationMs +
    (identity?.durationMs ?? 0) +
    (evidenceNote?.durationMs ?? 0);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const report = await prisma.report.create({
        data: {
          id: reportId,
          ticketCode: createTicketCode(),
          category: input.category,
          isAnonymous: input.isAnonymous,
          encryptedIdentity: identity?.encrypted ?? null,
          encryptedTitle: title.encrypted,
          encryptedDescription: description.encrypted,
          encryptedEvidenceNote: evidenceNote?.encrypted ?? null,
          encryptionTimeMs,
        },
        select: { ticketCode: true },
      });

      return NextResponse.json({ ticketCode: report.ticketCode }, { status: 201 });
    } catch (error) {
      const isTicketCollision =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        Array.isArray(error.meta?.target) &&
        error.meta.target.includes("ticketCode");

      if (!isTicketCollision) {
        throw error;
      }
      if (attempt === 4) {
        return NextResponse.json(
          { error: "Kode tiket tidak dapat dibuat. Silakan coba kembali." },
          { status: 503 },
        );
      }
    }
  }

  throw new Error("Pembuatan kode tiket berakhir tanpa hasil.");
}
