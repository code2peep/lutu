import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL!;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding spots data...");

  const spotsCount = await prisma.spot.count();
  if (spotsCount > 0) {
    console.log(`Already have ${spotsCount} spots, skipping seed.`);
    return;
  }

  await prisma.spot.createMany({
    data: [
      { name: "青海湖二郎剑营地", type: "campsite", description: "青海湖畔最佳露营点，湖景一流，日落绝美", province: "青海", city: "海南州", latitude: 36.6234, longitude: 100.1456, hasWater: true, hasElectricity: true, hasToilet: true, hasSignal: true, isFree: false, priceNote: "¥80-150/车位", rating: 4.8 },
      { name: "318国道然乌湖营地", type: "campsite", description: "然乌湖边免费营地，雪山倒影，川藏线必停", province: "西藏", city: "昌都", latitude: 29.4567, longitude: 96.8234, hasWater: false, hasElectricity: false, hasToilet: false, hasSignal: true, isFree: true, priceNote: "免费", rating: 4.9 },
      { name: "敦煌鸣沙山露营", type: "campsite", description: "沙漠露营体验，星空绝佳，需自备水", province: "甘肃", city: "敦煌", latitude: 40.0821, longitude: 94.6712, hasWater: false, hasElectricity: false, hasToilet: false, hasSignal: true, isFree: false, priceNote: "¥50/人", rating: 4.5 },
      { name: "稻城亚丁冲古寺营地", type: "campsite", description: "海拔3900米高原营地，三神山环绕", province: "四川", city: "甘孜", latitude: 28.5234, longitude: 100.2789, hasWater: false, hasElectricity: false, hasToilet: true, hasSignal: false, isFree: false, priceNote: "¥120/帐位", rating: 4.7 },
      { name: "新疆独库公路巴音布鲁克", type: "campsite", description: "九曲十八弯日落，天鹅湖自然保护区", province: "新疆", city: "巴音郭楞", latitude: 42.9876, longitude: 84.1567, hasWater: false, hasElectricity: false, hasToilet: true, hasSignal: true, isFree: true, priceNote: "免费", rating: 4.8 },
      { name: "云南丽江虎跳峡营地", type: "campsite", description: "金沙江边露营，听涛声入眠", province: "云南", city: "丽江", latitude: 27.1756, longitude: 100.1234, hasWater: true, hasElectricity: false, hasToilet: true, hasSignal: true, isFree: false, priceNote: "¥60/帐位", rating: 4.6 },
      { name: "内蒙古额济纳胡杨林", type: "scenic", description: "十月金秋胡杨，摄影圣地", province: "内蒙古", city: "阿拉善盟", latitude: 41.9654, longitude: 101.0678, hasWater: false, hasElectricity: false, hasToilet: true, hasSignal: true, isFree: false, priceNote: "¥240/人(含区间车)", rating: 4.4 },
      { name: "川西色达天葬台观景", type: "scenic", description: "色达佛学院附近，壮观的高原景观", province: "四川", city: "甘孜", latitude: 32.2689, longitude: 100.3321, hasWater: false, hasElectricity: false, hasToilet: false, hasSignal: false, isFree: true, priceNote: "免费", rating: 4.3 },
      { name: "海南环岛公路万宁", type: "campsite", description: "海边露营，椰风海韵，冬季自驾天堂", province: "海南", city: "万宁", latitude: 18.7543, longitude: 110.3897, hasWater: true, hasElectricity: true, hasToilet: true, hasSignal: true, isFree: false, priceNote: "¥100-200/车位", rating: 4.7 },
      { name: "甘南扎尕那石城营地", type: "campsite", description: "世外桃源般的藏寨，徒步露营首选", province: "甘肃", city: "甘南", latitude: 34.2345, longitude: 103.2156, hasWater: false, hasElectricity: false, hasToilet: true, hasSignal: true, isFree: true, priceNote: "免费(村边空地)", rating: 4.9 },
    ],
  });

  console.log("✅ Seeded 10 spots successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
