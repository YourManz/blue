import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter });

async function main() {
  // Admin user
  const admin = await db.user.upsert({
    where: { email: "admin@blue.dev" },
    update: {},
    create: {
      name: "Blue Admin",
      email: "admin@blue.dev",
      passwordHash: await bcrypt.hash("admin1234", 12),
      role: Role.ADMIN,
      emailVerified: new Date(),
    },
  });

  // Sample contributor
  const contributor = await db.user.upsert({
    where: { email: "contributor@blue.dev" },
    update: {},
    create: {
      name: "Sample Contributor",
      email: "contributor@blue.dev",
      passwordHash: await bcrypt.hash("contrib1234", 12),
      role: Role.CONTRIBUTOR,
      emailVerified: new Date(),
    },
  });

  // Subject: Computing
  const computing = await db.subject.upsert({
    where: { slug: "computing" },
    update: {},
    create: {
      slug: "computing",
      name: "Computing",
      description: "Electronics, software, and computer engineering from first principles.",
    },
  });

  // Hierarchy: Digital Electronics
  const hierarchy = await db.hierarchy.upsert({
    where: { slug: "digital-electronics" },
    update: {},
    create: {
      slug: "digital-electronics",
      name: "Digital Electronics",
      description: "From transistors to processors — a ground-up guide.",
      subjectId: computing.id,
      ownerId: admin.id,
    },
  });

  // Levels 1–3
  const level1 = await db.hierarchyLevel.upsert({
    where: { hierarchyId_levelNumber: { hierarchyId: hierarchy.id, levelNumber: 1 } },
    update: {},
    create: {
      hierarchyId: hierarchy.id,
      levelNumber: 1,
      name: "Foundations",
      description: "Atomic components and basic physics.",
      reviewWindowHours: 48,
    },
  });

  const level2 = await db.hierarchyLevel.upsert({
    where: { hierarchyId_levelNumber: { hierarchyId: hierarchy.id, levelNumber: 2 } },
    update: {},
    create: {
      hierarchyId: hierarchy.id,
      levelNumber: 2,
      name: "Logic Gates",
      description: "Combining transistors into functional logic.",
      reviewWindowHours: 72,
    },
  });

  await db.hierarchyLevel.upsert({
    where: { hierarchyId_levelNumber: { hierarchyId: hierarchy.id, levelNumber: 3 } },
    update: {},
    create: {
      hierarchyId: hierarchy.id,
      levelNumber: 3,
      name: "Combinational Circuits",
      description: "Chaining gates into adders, multiplexers, and decoders.",
      reviewWindowHours: 96,
    },
  });

  // Sample Guide 1 — Level 1
  const guide1 = await db.guide.upsert({
    where: { slug: "how-to-build-a-transistor" },
    update: {},
    create: {
      slug: "how-to-build-a-transistor",
      title: "How to Build a Transistor",
      summary: "A ground-up guide to constructing an NPN bipolar junction transistor from semiconductor materials.",
      authorId: contributor.id,
      status: "PUBLISHED",
      bodySnapshot: "# How to Build a Transistor\n\nA transistor is a three-terminal semiconductor device...",
    },
  });

  // Create a GuideVersion for guide1
  const version1 = await db.guideVersion.upsert({
    where: { guideId_versionNumber: { guideId: guide1.id, versionNumber: 1 } },
    update: {},
    create: {
      guideId: guide1.id,
      authorId: contributor.id,
      versionNumber: 1,
      title: "How to Build a Transistor",
      summary: "A ground-up guide to constructing an NPN bipolar junction transistor from semiconductor materials.",
      body: `# How to Build a Transistor

A transistor is a three-terminal semiconductor device that can amplify or switch electronic signals.

## Materials Needed
- N-type silicon wafer
- P-type silicon dopant (boron)
- N-type dopant (phosphorus or arsenic)
- Photolithography mask
- Acid etching solution

## Steps

### 1. Start with a base silicon wafer
Begin with a lightly doped N-type silicon substrate. This will form the **collector** region.

### 2. Diffuse the P-type base region
Using ion implantation, introduce boron atoms into a defined region of the wafer. This creates the **base** layer.

### 3. Diffuse the N-type emitter
Introduce a heavily doped N+ region inside the P-type base using phosphorus implantation. This is the **emitter**.

### 4. Deposit metal contacts
Use sputtering or evaporation to deposit aluminum contacts on each region (emitter, base, collector).

### 5. Anneal
Heat the wafer to 950°C for 30 minutes to activate dopants and form good ohmic contacts.

## Testing
Apply a small base-emitter voltage (≈0.7V) and observe amplified collector current. A gain (β) of 100–300 is typical for NPN BJTs.
`,
      materialsNeeded: "N-type silicon wafer, boron dopant, phosphorus dopant, photolithography mask, etching solution",
      changeNote: "Initial version",
    },
  });

  // Set currentVersion on guide1
  await db.guide.update({
    where: { id: guide1.id },
    data: { currentVersionId: version1.id },
  });

  // Link guide1 to hierarchy at level 1
  await db.guideHierarchyLink.upsert({
    where: { guideId_hierarchyId: { guideId: guide1.id, hierarchyId: hierarchy.id } },
    update: {},
    create: {
      guideId: guide1.id,
      hierarchyId: hierarchy.id,
      levelId: level1.id,
      isPrimary: true,
    },
  });

  // Sample Guide 2 — Level 2
  const guide2 = await db.guide.upsert({
    where: { slug: "how-to-build-a-nand-gate" },
    update: {},
    create: {
      slug: "how-to-build-a-nand-gate",
      title: "How to Build a NAND Gate",
      summary: "Combine two NPN transistors to form a NAND gate — the universal building block of digital logic.",
      authorId: contributor.id,
      status: "DRAFT",
      bodySnapshot: "# NAND Gate\n\nA NAND gate outputs LOW only when both inputs are HIGH...",
    },
  });

  const version2 = await db.guideVersion.upsert({
    where: { guideId_versionNumber: { guideId: guide2.id, versionNumber: 1 } },
    update: {},
    create: {
      guideId: guide2.id,
      authorId: contributor.id,
      versionNumber: 1,
      title: "How to Build a NAND Gate",
      summary: "Combine two NPN transistors to form a NAND gate — the universal building block of digital logic.",
      body: `# How to Build a NAND Gate

Before reading this guide, you should be familiar with [[How to Build a Transistor]].

A NAND gate outputs LOW only when **both** inputs are HIGH. It is functionally complete — any logic function can be built from NAND gates alone.

## Circuit

Connect two NPN transistors in series between VCC and ground:
- Emitter of T2 → GND
- Collector of T2 → Emitter of T1
- Collector of T1 → Output (via pull-up resistor to VCC)
- Input A → Base of T1
- Input B → Base of T2

## Truth Table

| A | B | Output |
|---|---|--------|
| 0 | 0 | 1      |
| 0 | 1 | 1      |
| 1 | 0 | 1      |
| 1 | 1 | 0      |
`,
      changeNote: "Initial version",
    },
  });

  await db.guide.update({
    where: { id: guide2.id },
    data: { currentVersionId: version2.id },
  });

  await db.guideHierarchyLink.upsert({
    where: { guideId_hierarchyId: { guideId: guide2.id, hierarchyId: hierarchy.id } },
    update: {},
    create: {
      guideId: guide2.id,
      hierarchyId: hierarchy.id,
      levelId: level2.id,
      isPrimary: true,
    },
  });

  // Prerequisite: guide2 requires guide1
  await db.guidePrerequisite.upsert({
    where: { guideId_prerequisiteId: { guideId: guide2.id, prerequisiteId: guide1.id } },
    update: {},
    create: {
      guideId: guide2.id,
      prerequisiteId: guide1.id,
    },
  });

  console.log("✓ Seed complete");
  console.log("  Admin:       admin@blue.dev / admin1234");
  console.log("  Contributor: contributor@blue.dev / contrib1234");
  console.log(`  Subject:     ${computing.name} (slug: ${computing.slug})`);
  console.log(`  Hierarchy:   ${hierarchy.name} (3 levels)`);
  console.log(`  Guides:      "${guide1.title}", "${guide2.title}"`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
