import "dotenv/config";
import { defineConfig } from "prisma/config";
import { resolve } from "node:path";

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL!,
  },
  schema: resolve(process.cwd(), "prisma", "schema.prisma"),
});
