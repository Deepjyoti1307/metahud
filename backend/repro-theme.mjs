import "dotenv/config";
import { PrismaClient, Prisma } from "@prisma/client";
const prisma = new PrismaClient();
const cfg = { primaryColor:"#4D2F87", accentColor:"#C084FC", fontFamily:"sans", bannerText:"x", announcement:"", gridColumns:4, density:"comfortable" };
try {
  const m = await prisma.merchant.findFirst({ where:{name:"Demo Furniture"}, include:{store:true} });
  if(!m) throw new Error("no merchant");
  const storeId = m.store.id;
  const merchantId = m.id;
  const t0 = performance.now();
  await prisma.theme.upsert({
    where:{storeId},
    create:{storeId, merchantId, draftJson: cfg, publishedJson: Prisma.DbNull, version:0},
    update:{draftJson: cfg},
  });
  console.log("UPSERT OK in", Math.round(performance.now()-t0)+"ms");
  const theme = await prisma.theme.findFirst({ where:{merchantId} });
  const t1 = performance.now();
  await prisma.theme.update({ where:{id:theme.id}, data:{ publishedJson: theme.draftJson, publishedAt:new Date(), version:{increment:1} } });
  console.log("PUBLISH UPDATE OK in", Math.round(performance.now()-t1)+"ms  -> now version", theme.version, "bumped");
  // run the same publish 5x back-to-back to catch a reaped-session P20xx/P10xx
  for (let i=0;i<5;i++){
    const q0=performance.now();
    await prisma.theme.update({ where:{id:theme.id}, data:{ publishedJson: theme.draftJson, publishedAt:new Date(), version:{increment:1} } });
    console.log(`repeat ${i+1}: ${Math.round(performance.now()-q0)}ms`);
  }
} catch (e) {
  console.log("REAL ERROR code=", e.code, "name=", e.name);
  console.log("message=", e.message?.slice(0,400));
} finally {
  await prisma.$disconnect();
}
