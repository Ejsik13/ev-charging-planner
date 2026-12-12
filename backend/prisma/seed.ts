import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const INITIAL_CHARGERS = [
  {
    code: "UK-LON-01",
    name: "Canary Wharf Fast A1",
    location: "London, Canada Square Level -1",
    powerKw: 22,
    connector: "Type 2",
  },
  {
    code: "UK-LON-02",
    name: "Paddington Rapid B2",
    location: "London, Praed Street Bay 4",
    powerKw: 50,
    connector: "CCS2",
  },
  {
    code: "UK-MAN-01",
    name: "Piccadilly Hub C1",
    location: "Manchester, Station Approach",
    powerKw: 150,
    connector: "CCS2",
  },
  {
    code: "UK-EDI-01",
    name: "Waverley Green D1",
    location: "Edinburgh, New Street Parking",
    powerKw: 22,
    connector: "Type 2",
  },
];

async function main() {
  for (const charger of INITIAL_CHARGERS) {
    await prisma.charger.upsert({
      where: { code: charger.code },
      update: {
        name: charger.name,
        location: charger.location,
        powerKw: charger.powerKw,
        connector: charger.connector,
      },
      create: charger,
    });
  }

  const total = await prisma.charger.count();
  console.log(`Seed completed. Chargers in database: ${total}`);
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
