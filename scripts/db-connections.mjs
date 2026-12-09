import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const samples = [];
for (let index = 0; index < 40; index += 1) {
  const rows = await prisma.$queryRaw`SELECT count(*)::int AS connections FROM pg_stat_activity WHERE datname = current_database()`;
  samples.push(rows[0].connections);
  await new Promise((resolve) => setTimeout(resolve, 400));
}
console.log(
  JSON.stringify({
    maxConnections: Math.max(...samples),
    averageConnections: Math.round(samples.reduce((a, b) => a + b, 0) / samples.length),
    samples: samples.length,
  }),
);
await prisma.$disconnect();
