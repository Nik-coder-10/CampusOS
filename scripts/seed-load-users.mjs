import { PrismaClient } from "@prisma/client";
import { hashPassword } from "@campusos/auth";

const count = Number(process.env.LOAD_USERS ?? 100);
const passwordHash = hashPassword("load-test-password-123");
const prisma = new PrismaClient();

for (let index = 1; index <= count; index += 1) {
  const email = `load${index}@example.edu`;
  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name: `Synthetic Student ${index}`,
      passwordHash,
      emailVerifiedAt: new Date(),
      role: "STUDENT",
    },
    update: { passwordHash, emailVerifiedAt: new Date() },
  });
}
console.log(`Seeded ${count} synthetic load-test users.`);
await prisma.$disconnect();
