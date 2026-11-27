import fs from "fs";
import path from "path";
import ExcelJS from "exceljs";

async function generateFixtures() {
  const fixturesDir = path.resolve(__dirname, "../../fixtures");
  if (!fs.existsSync(fixturesDir)) {
    fs.mkdirSync(fixturesDir, { recursive: true });
  }

  // 1. Generate 1050-products.csv:
  // - 1,044 valid unique products
  // - 2 in-file duplicate SKUs (rows that duplicate earlier SKUs)
  // - 4 invalid rows (e.g., negative price, non-integer stock, missing SKU, missing name)
  // Total = 1,050 rows (plus header = 1,051 lines)
  console.log("Generating 1050-products.csv...");
  const csvLines: string[] = ["sku,name,category,subcategory,price,stock"];

  const categories = ["Furniture", "Lighting", "Decor", "Bedroom", "Office", "Dining"];
  const subcategories: Record<string, string[]> = {
    Furniture: ["Sofas", "Chairs", "Tables", "Beds"],
    Lighting: ["Pendant", "Table Lamps", "Floor Lamps"],
    Decor: ["Vases", "Mirrors", "Rugs"],
    Bedroom: ["Mattresses", "Nightstands", "Wardrobes"],
    Office: ["Desks", "Office Chairs", "Bookcases"],
    Dining: ["Dining Tables", "Dining Chairs", "Sideboards"],
  };

  // Generate 1,044 valid unique items
  for (let i = 1; i <= 1044; i++) {
    const sku = `PROD-${String(i).padStart(5, "0")}`;
    const cat = categories[i % categories.length];
    const subList = subcategories[cat];
    const sub = subList[i % subList.length];
    const name = `${cat} Item ${i}`;
    const price = (19.99 + (i % 200) * 2.5).toFixed(2);
    const stock = (i % 50) + 1;

    csvLines.push(`${sku},"${name}","${cat}","${sub}",${price},${stock}`);
  }

  // Add 2 duplicate SKUs
  // Row 1046 duplicates PROD-00001
  csvLines.push(`PROD-00001,"Duplicate Sofa 1","Furniture","Sofas",499.00,10`);
  // Row 1047 duplicates PROD-00002
  csvLines.push(`PROD-00002,"Duplicate Chair 2","Furniture","Chairs",149.00,5`);

  // Add 4 invalid rows
  // 1. Negative price
  csvLines.push(`PROD-BAD-01,"Invalid Negative Price","Decor","Vases",-25.00,10`);
  // 2. Fractional/non-integer stock
  csvLines.push(`PROD-BAD-02,"Invalid Fractional Stock","Lighting","Pendant",89.00,4.5`);
  // 3. Missing SKU
  csvLines.push(`,"Missing SKU Item","Office","Desks",199.00,5`);
  // 4. Missing Name
  csvLines.push(`PROD-BAD-04,"","Dining","Dining Chairs",75.00,8`);

  const csvContent = csvLines.join("\n");
  fs.writeFileSync(path.join(fixturesDir, "1050-products.csv"), csvContent, "utf-8");
  console.log(`Saved fixtures/1050-products.csv (${csvLines.length - 1} data rows)`);

  // 2. Generate 2-row-update.xlsx:
  // - Row 1: Existing SKU PROD-00001 with updated price (e.g. 999.00) and stock (e.g. 42) -> UPDATED
  // - Row 2: Brand new SKU PROD-NEW-999 -> CREATED
  console.log("Generating 2-row-update.xlsx...");
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Products");

  worksheet.columns = [
    { header: "sku", key: "sku", width: 15 },
    { header: "name", key: "name", width: 25 },
    { header: "category", key: "category", width: 15 },
    { header: "subcategory", key: "subcategory", width: 15 },
    { header: "price", key: "price", width: 10 },
    { header: "stock", key: "stock", width: 10 },
  ];

  worksheet.addRow({
    sku: "PROD-00001",
    name: "Furniture Item 1 Updated",
    category: "Furniture",
    subcategory: "Sofas",
    price: "999.00",
    stock: "42",
  });

  worksheet.addRow({
    sku: "PROD-NEW-999",
    name: "Brand New Excel Product",
    category: "Office",
    subcategory: "Desks",
    price: "349.50",
    stock: "15",
  });

  const xlsxPath = path.join(fixturesDir, "2-row-update.xlsx");
  await workbook.xlsx.writeFile(xlsxPath);
  console.log("Saved fixtures/2-row-update.xlsx (2 data rows)");
}

generateFixtures()
  .then(() => console.log("Fixtures generated successfully!"))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
