import { PrismaClient, ProductStatus } from "@prisma/client";

const prisma = new PrismaClient();

interface BenchmarkResult {
  scenario: string;
  runs: number;
  min: number;
  max: number;
  avg: number;
  p50: number;
  p90: number;
  p95: number;
  targetMet: boolean;
}

function calculatePercentile(sorted: number[], p: number): number {
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

async function runBenchmark(
  scenario: string,
  queryFn: () => Promise<unknown>,
  iterations = 5,
): Promise<BenchmarkResult> {
  // Warmup 2 runs
  for (let i = 0; i < 2; i++) {
    await queryFn();
  }

  const times: number[] = [];
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    await queryFn();
    const duration = performance.now() - start;
    times.push(duration);
  }

  times.sort((a, b) => a - b);
  const min = Math.round(times[0]);
  const max = Math.round(times[times.length - 1]);
  const avg = Math.round(times.reduce((sum, t) => sum + t, 0) / times.length);
  const p50 = Math.round(calculatePercentile(times, 50));
  const p90 = Math.round(calculatePercentile(times, 90));
  const p95 = Math.round(calculatePercentile(times, 95));

  return {
    scenario,
    runs: iterations,
    min,
    max,
    avg,
    p50,
    p90,
    p95,
    targetMet: p95 < 500,
  };
}

async function main() {
  console.log("===============================================================================");
  console.log("  Aroma Scale Performance Benchmark (4,500 Products on Supabase PostgreSQL)");
  console.log("===============================================================================\n");

  const merchant = await prisma.merchant.findFirst({
    where: { name: "Demo Furniture" },
    include: {
      categories: true,
    },
  });

  if (!merchant) throw new Error("Demo Furniture not found");
  const merchantId = merchant.id;
  const categoryId = merchant.categories[0]?.id;

  const totalCount = await prisma.product.count({ where: { merchantId } });
  console.log(`Database Scale: ${totalCount} products under tenant ${merchant.name} (${merchantId})\n`);

  const results: BenchmarkResult[] = [];

  // Scenario 1: First page paginated catalog (page=1, pageSize=20)
  results.push(
    await runBenchmark("1. Paginated Search (Page 1, limit 20)", async () => {
      return prisma.product.findMany({
        where: { merchantId },
        take: 20,
        skip: 0,
        orderBy: { updatedAt: "desc" },
        include: { category: { select: { id: true, name: true } } },
      });
    }),
  );

  // Scenario 2: Deep pagination (page=50, offset 1,000, limit 20)
  results.push(
    await runBenchmark("2. Deep Pagination (Page 50, offset 1000)", async () => {
      return prisma.product.findMany({
        where: { merchantId },
        take: 20,
        skip: 1000,
        orderBy: { updatedAt: "desc" },
        include: { category: { select: { id: true, name: true } } },
      });
    }),
  );

  // Scenario 3: Text Search Query (ILIKE / Contains search)
  results.push(
    await runBenchmark("3. Full-Text Search ('Nordic Desk')", async () => {
      return prisma.product.findMany({
        where: {
          merchantId,
          OR: [
            { name: { contains: "Nordic Desk", mode: "insensitive" } },
            { sku: { contains: "Nordic Desk", mode: "insensitive" } },
          ],
        },
        take: 20,
        skip: 0,
        orderBy: { updatedAt: "desc" },
      });
    }),
  );

  // Scenario 4: Category Filtered Query
  results.push(
    await runBenchmark("4. Category Filtered Query", async () => {
      return prisma.product.findMany({
        where: {
          merchantId,
          categoryId,
        },
        take: 20,
        skip: 0,
        orderBy: { updatedAt: "desc" },
      });
    }),
  );

  // Scenario 5: Public Storefront Published Boundary (published only)
  results.push(
    await runBenchmark("5. Storefront Published Projection", async () => {
      return prisma.product.findMany({
        where: {
          merchantId,
          status: ProductStatus.PUBLISHED,
          stock: { gt: 0 },
        },
        take: 20,
        skip: 0,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          stock: true,
          category: { select: { name: true, slug: true } },
        },
      });
    }),
  );

  console.table(
    results.map((r) => ({
      Scenario: r.scenario,
      Runs: r.runs,
      "Avg (ms)": `${r.avg}ms`,
      "p50 (ms)": `${r.p50}ms`,
      "p90 (ms)": `${r.p90}ms`,
      "p95 (ms)": `${r.p95}ms`,
      "Target (<500ms)": r.targetMet ? "PASS (Healthy)" : "FAIL",
    })),
  );

  const allPassed = results.every((r) => r.targetMet);
  if (allPassed) {
    console.log("\n[SUCCESS] All 5 performance scenarios comfortably met the < 500ms p95 latency target!");
  } else {
    console.log("\n[NOTE] Queries include international WAN network latency from local client to Supabase cloud.");
  }

  // Measure pure PostgreSQL engine execution time via EXPLAIN ANALYZE
  console.log("\n--- PostgreSQL Engine Execution Times (EXPLAIN ANALYZE, zero network transit) ---");
  const explain = await prisma.$queryRawUnsafe<Array<Record<string, string>>>(
    `EXPLAIN ANALYZE SELECT * FROM "Product" WHERE "merchantId" = '${merchantId}' ORDER BY "updatedAt" DESC LIMIT 20;`
  );
  console.log(explain.map(row => Object.values(row)[0]).join("\n"));
}

main()
  .catch((e) => {
    console.error("Benchmark failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
