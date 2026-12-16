import "dotenv/config";
import {
  seedBuilderData,
  seedCatalogIfEmpty,
  seedSiteContent,
} from "../src/db/seed";
import { pool } from "../src/db";

async function main() {
  const insertedContent = await seedSiteContent();
  await seedBuilderData();
  await seedCatalogIfEmpty();
  console.log(
    `Готово. Добавлено новых записей site_content: ${insertedContent}. Каталог и конструктор проверены.`
  );
}

main()
  .catch((err) => {
    console.error("Ошибка наполнения БД:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
