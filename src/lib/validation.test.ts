import assert from "node:assert/strict";
import test from "node:test";
import {
  reportSubmissionSchema,
  trackingQuerySchema,
} from "./validation";

const validReport = {
  category: "Pelanggaran Kode Etik",
  title: "Laporan perilaku tidak etis",
  description: "Kronologi kejadian yang dilaporkan.",
  isAnonymous: true,
};

test("report validation accepts anonymous reports without identity", () => {
  assert.equal(reportSubmissionSchema.safeParse(validReport).success, true);
});

test("report validation rejects identity fields in anonymous mode", () => {
  const parsed = reportSubmissionSchema.safeParse({
    ...validReport,
    identity: { email: "pelapor@example.test" },
  });

  assert.equal(parsed.success, false);
});

test("report validation accepts optional encrypted identity in confidential mode", () => {
  const parsed = reportSubmissionSchema.safeParse({
    ...validReport,
    isAnonymous: false,
    identity: { name: "Pelapor", email: "pelapor@example.test" },
  });

  assert.equal(parsed.success, true);
});

test("tracking validation normalizes ticket codes and rejects other formats", () => {
  assert.deepEqual(
    trackingQuerySchema.parse({ ticketCode: "wbs-abcd-2345" }),
    { ticketCode: "WBS-ABCD-2345" },
  );
  assert.equal(trackingQuerySchema.safeParse({ ticketCode: "WBS-123" }).success, false);
});
