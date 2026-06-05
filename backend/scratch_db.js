import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const players = await prisma.player.findMany({
    include: {
      loadout: true,
      statistics: true
    }
  });
  console.log('PLAYERS:', JSON.stringify(players, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
