import { PrismaClient, ProductStatus } from "@prisma/client";

const prisma = new PrismaClient();

const PRODUCT_ADJECTIVES = [
  "Nordic", "Minimalist", "Ergonomic", "Contemporary", "Artisan",
  "Velvet", "Solid Oak", "Brushed Brass", "Walnut", "Scandinavian",
  "Modular", "Sculptural", "Handcrafted", "Linen", "Matte Black",
  "Monolithic", "Organic", "Lounge", "Architectural", "Textured"
];

const PRODUCT_NOUNS = [
  "Sofa", "Lounge Chair", "Dining Table", "Writing Desk", "Credenza",
  "Nightstand", "Floor Lamp", "Pendant Light", "Wool Rug", "Sideboard",
  "Bookshelf", "Coffee Table", "Armchair", "Console Table", "Wall Sconce",
  "Vase Collection", "Bench", "Ottoman", "Accent Mirror", "Daybed"
];

async function main() {
  console.log("=== Aroma 4,500 Scale Product Seeder ===");

  const merchant = await prisma.merchant.findFirst({
    where: { name: "Demo Furniture" },
    include: {
      store: true,
      categories: {
        include: { subcategories: true },
      },
    },
  });

  if (!merchant || !merchant.store) {
    throw new Error("Demo Furniture merchant or store not found. Please run db seed first.");
  }

  const merchantId = merchant.id;
  const storeId = merchant.store.id;
  const categories = merchant.categories;

  if (categories.length === 0) {
    throw new Error("No categories found for Demo Furniture.");
  }

  const existingCount = await prisma.product.count({
    where: { merchantId },
  });

  console.log(`Current product count for Demo Furniture: ${existingCount}`);

  const TARGET_COUNT = 4500;
  if (existingCount >= TARGET_COUNT) {
    console.log(`Demo Furniture already has ${existingCount} products (>= ${TARGET_COUNT}). Scale verified.`);
    return;
  }

  const needed = TARGET_COUNT - existingCount;
  console.log(`Generating and seeding ${needed} products to reach 4,500 scale...`);

  const BATCH_SIZE = 500;
  let seededTotal = 0;

  for (let batchStart = 0; batchStart < needed; batchStart += BATCH_SIZE) {
    const currentBatchSize = Math.min(BATCH_SIZE, needed - batchStart);
    const batch = [];

    for (let i = 0; i < currentBatchSize; i++) {
      const globalIndex = existingCount + batchStart + i + 1;
      const sku = `SCALE-${String(globalIndex).padStart(5, "0")}`;
      const skuNormalized = sku.toLowerCase();

      const adj = PRODUCT_ADJECTIVES[globalIndex % PRODUCT_ADJECTIVES.length];
      const noun = PRODUCT_NOUNS[(globalIndex * 7) % PRODUCT_NOUNS.length];
      const name = `${adj} ${noun} ${globalIndex}`;
      const slug = `${adj.toLowerCase()}-${noun.toLowerCase().replace(/\s+/g, "-")}-${globalIndex}`;

      const cat = categories[globalIndex % categories.length];
      const sub = cat.subcategories.length > 0
        ? cat.subcategories[globalIndex % cat.subcategories.length].id
        : null;

      const price = Number((39.99 + (globalIndex % 180) * 8.5).toFixed(2));
      const stock = (globalIndex % 95) + 5;
      // 92% PUBLISHED, 8% DRAFT to test storefront boundary filtering at scale
      const status = globalIndex % 12 === 0 ? ProductStatus.DRAFT : ProductStatus.PUBLISHED;

      batch.push({
        merchantId,
        storeId,
        categoryId: cat.id,
        subcategoryId: sub,
        sku,
        skuNormalized,
        name,
        slug,
        description: `Premium ${adj.toLowerCase()} edition crafted from sustainable materials. Engineered for modern digital catalogue deployment at scale.`,
        price,
        stock,
        status,
      });
    }

    await prisma.product.createMany({
      data: batch,
      skipDuplicates: true,
    });

    seededTotal += currentBatchSize;
    console.log(`  Seeded batch: ${seededTotal} / ${needed} items...`);
  }

  const finalCount = await prisma.product.count({
    where: { merchantId },
  });

  const publishedCount = await prisma.product.count({
    where: { merchantId, status: ProductStatus.PUBLISHED },
  });

  console.log("=== Scale Seeding Complete ===");
  console.log(`Total Products: ${finalCount}`);
  console.log(`Published: ${publishedCount}`);
  console.log(`Drafts: ${finalCount - publishedCount}`);
}

main()
  .catch((e) => {
    console.error("Error seeding scale products:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
