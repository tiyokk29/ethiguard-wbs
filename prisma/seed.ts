import "dotenv/config";

import { PrismaLibSql } from "@prisma/adapter-libsql";
import { hash } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const databaseUrl =
  process.env.DATABASE_URL || "file:./prisma/dev.db";

const prisma = new PrismaClient({
  adapter: new PrismaLibSql({ url: databaseUrl }),
});

async function main() {
  const initialPassword = process.env.ADMIN_INITIAL_PASSWORD;
  const passwordBytes = initialPassword
    ? Buffer.byteLength(initialPassword, "utf8")
    : 0;
  if (!initialPassword || initialPassword.length < 16 || passwordBytes > 72) {
    throw new Error(
      "ADMIN_INITIAL_PASSWORD wajib memiliki minimal 16 karakter dan maksimal 72 byte UTF-8.",
    );
  }

  const passwordHash = await hash(initialPassword, 12);

  await prisma.admin.upsert({
    where: { username: "admin" },
    update: { passwordHash, name: "Administrator EthiGuard" },
    create: {
      username: "admin",
      passwordHash,
      name: "Administrator EthiGuard",
    },
  });
}

main()
  .catch((error: unknown) => {
    console.error("Gagal membuat akun admin:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
