"""
路途 - 营地数据导入脚本
将爬取的JSON数据导入到PostgreSQL数据库
"""

import json
import sys
from pathlib import Path
from datetime import datetime
from decimal import Decimal

# 添加项目路径
sys.path.append(str(Path(__file__).parent.parent / "web"))

import asyncio
from prisma import Prisma


async def import_spots(json_file: str):
    """
    导入营地数据到数据库
    
    Args:
        json_file: JSON文件路径
    """
    # 读取JSON数据
    print(f"📖 读取文件: {json_file}")
    with open(json_file, "r", encoding="utf-8") as f:
        spots_data = json.load(f)
    
    print(f"📊 共 {len(spots_data)} 条数据")
    
    # 连接数据库
    print("🔌 连接数据库...")
    prisma = Prisma()
    await prisma.connect()
    
    try:
        # 统计
        imported = 0
        skipped = 0
        errors = 0
        
        for i, spot_data in enumerate(spots_data, 1):
            try:
                # 检查是否已存在（通过高德ID）
                amap_id = spot_data.get("amap_id")
                if amap_id:
                    existing = await prisma.spot.find_first(
                        where={"imageUrl": {"contains": amap_id}}
                    )
                    if existing:
                        skipped += 1
                        continue
                
                # 准备数据
                data = {
                    "name": spot_data["name"],
                    "type": spot_data["type"],
                    "description": spot_data["description"][:500],  # 限制长度
                    "latitude": Decimal(str(spot_data["latitude"])) if spot_data["latitude"] else None,
                    "longitude": Decimal(str(spot_data["longitude"])) if spot_data["longitude"] else None,
                    "province": spot_data["province"],
                    "city": spot_data["city"],
                    "address": spot_data["address"],
                    "hasWater": spot_data["has_water"],
                    "hasElectricity": spot_data["has_electricity"],
                    "hasToilet": spot_data["has_toilet"],
                    "hasSignal": spot_data["has_signal"],
                    "isFree": spot_data["is_free"],
                    "priceNote": spot_data["price_note"],
                    "rating": Decimal(str(spot_data["rating"])),
                    "reviewCount": spot_data["review_count"],
                    "imageUrl": spot_data.get("image_url", ""),
                }
                
                # 插入数据库
                await prisma.spot.create(data=data)
                imported += 1
                
                # 进度显示
                if i % 10 == 0:
                    print(f"  进度: {i}/{len(spots_data)} (导入: {imported}, 跳过: {skipped})")
                
            except Exception as e:
                errors += 1
                print(f"  ❌ 错误 [{spot_data.get('name', 'Unknown')}]: {e}")
        
        # 最终统计
        print("\n" + "=" * 60)
        print("📊 导入完成")
        print("=" * 60)
        print(f"✅ 成功导入: {imported} 条")
        print(f"⏭️  跳过重复: {skipped} 条")
        print(f"❌ 错误: {errors} 条")
        print("=" * 60)
        
        # 数据库统计
        total = await prisma.spot.count()
        by_type = await prisma.spot.group_by(
            by=["type"],
            count={"_all": True}
        )
        
        print("\n📈 数据库统计")
        print("=" * 60)
        print(f"总计: {total} 个营地/景点")
        for item in by_type:
            type_name = {
                "campsite": "营地",
                "scenic": "景点",
                "rest": "服务区",
                "gas": "加油站"
            }.get(item["type"], item["type"])
            print(f"  {type_name}: {item['_count']['_all']} 个")
        print("=" * 60)
        
    finally:
        await prisma.disconnect()
        print("\n✅ 数据库连接已关闭")


def main():
    """主函数"""
    if len(sys.argv) < 2:
        print("用法: python import_spots.py <json_file>")
        print("示例: python import_spots.py spots_amap_20260426_120000.json")
        sys.exit(1)
    
    json_file = sys.argv[1]
    
    if not Path(json_file).exists():
        print(f"❌ 文件不存在: {json_file}")
        sys.exit(1)
    
    print("=" * 60)
    print("🚗 路途 - 营地数据导入")
    print("=" * 60)
    
    asyncio.run(import_spots(json_file))


if __name__ == "__main__":
    main()
