"""
路途 - 高德地图营地数据爬取脚本
使用高德地图 Web 服务 API 获取全国营地和景点数据
"""

import requests
import time
import json
import os
from typing import List, Dict, Optional
from datetime import datetime

class AmapSpotCrawler:
    """高德地图营地爬虫"""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.base_url = "https://restapi.amap.com/v3/place/text"
        self.results = []
        
    def search_spots(
        self, 
        keywords: str, 
        city: str = "", 
        page: int = 1
    ) -> Optional[Dict]:
        """
        搜索营地和景点
        
        Args:
            keywords: 搜索关键词
            city: 城市名称（可选）
            page: 页码
            
        Returns:
            API响应数据
        """
        params = {
            "key": self.api_key,
            "keywords": keywords,
            "types": "141200|060200|060300",  # 旅游景点|公园广场|风景名胜
            "offset": 20,
            "page": page,
            "extensions": "all"
        }
        
        if city:
            params["city"] = city
            
        try:
            response = requests.get(self.base_url, params=params, timeout=10)
            data = response.json()
            
            if data.get("status") == "1":
                return data
            else:
                print(f"❌ API错误: {data.get('info')}")
                return None
                
        except Exception as e:
            print(f"❌ 请求失败: {e}")
            return None
    
    def parse_spot(self, poi: Dict) -> Dict:
        """
        解析POI数据为标准格式
        
        Args:
            poi: 高德POI数据
            
        Returns:
            标准化的营地数据
        """
        # 解析经纬度
        location = poi.get("location", "").split(",")
        longitude = float(location[0]) if len(location) > 0 else None
        latitude = float(location[1]) if len(location) > 1 else None
        
        # 解析地址
        pname = poi.get("pname", "")  # 省
        cityname = poi.get("cityname", "")  # 市
        adname = poi.get("adname", "")  # 区
        address = poi.get("address", "")
        
        # 判断类型
        type_code = poi.get("type", "")
        spot_type = self._determine_type(poi.get("name", ""), type_code)
        
        # 判断是否免费（通过名称和标签推断）
        name = poi.get("name", "")
        is_free = any(keyword in name for keyword in ["免费", "野营", "公共"])
        
        # 评分（高德没有直接评分，使用推荐指数）
        rating = 0.0
        if poi.get("biz_ext"):
            rating_value = poi["biz_ext"].get("rating", 0)
            # 处理rating可能是列表的情况
            if isinstance(rating_value, list) and rating_value:
                rating_value = rating_value[0]
            try:
                rating = float(rating_value) if rating_value else 0.0
            except (ValueError, TypeError):
                rating = 0.0
        
        return {
            "name": name,
            "type": spot_type,
            "description": self._generate_description(poi),
            "latitude": latitude,
            "longitude": longitude,
            "province": pname.replace("省", "").replace("市", ""),
            "city": cityname.replace("市", ""),
            "address": f"{adname}{address}",
            "has_water": self._has_facility(poi, ["水", "供水"]),
            "has_electricity": self._has_facility(poi, ["电", "充电"]),
            "has_toilet": self._has_facility(poi, ["厕所", "卫生间", "洗手间"]),
            "has_signal": True,  # 默认有信号
            "is_free": is_free,
            "price_note": self._extract_price(poi),
            "rating": rating,
            "review_count": 0,
            "image_url": poi.get("photos", [{}])[0].get("url", "") if poi.get("photos") else "",
            "amap_id": poi.get("id", ""),
            "amap_data": json.dumps(poi, ensure_ascii=False)
        }
    
    def _determine_type(self, name: str, type_code: str) -> str:
        """判断营地类型"""
        if any(k in name for k in ["营地", "露营", "房车", "帐篷", "野营"]):
            return "campsite"
        elif any(k in name for k in ["服务区", "休息区"]):
            return "rest"
        elif any(k in name for k in ["加油", "中石油", "中石化"]):
            return "gas"
        else:
            return "scenic"
    
    def _generate_description(self, poi: Dict) -> str:
        """生成描述"""
        desc_parts = []
        
        # 基础信息
        if poi.get("type"):
            desc_parts.append(poi["type"])
            
        # 标签
        if poi.get("tag"):
            desc_parts.append(poi["tag"])
            
        # 地址特色
        if poi.get("address"):
            desc_parts.append(poi["address"])
            
        return "，".join(desc_parts[:3]) if desc_parts else "暂无描述"
    
    def _has_facility(self, poi: Dict, keywords: List[str]) -> bool:
        """判断是否有某设施"""
        text = json.dumps(poi, ensure_ascii=False).lower()
        return any(keyword in text for keyword in keywords)
    
    def _extract_price(self, poi: Dict) -> str:
        """提取价格信息"""
        # 从扩展信息中提取
        if poi.get("biz_ext"):
            cost = poi["biz_ext"].get("cost", "")
            if cost:
                return f"¥{cost}"
        
        # 从名称中推断
        name = poi.get("name", "")
        if "免费" in name:
            return "免费"
        
        return ""
    
    def crawl_by_keywords(
        self, 
        keywords_list: List[str], 
        cities: List[str] = None,
        max_pages: int = 3
    ) -> List[Dict]:
        """
        按关键词批量爬取
        
        Args:
            keywords_list: 关键词列表
            cities: 城市列表（None表示全国）
            max_pages: 每个关键词最多爬取页数
            
        Returns:
            营地数据列表
        """
        all_spots = []
        
        # 如果没有指定城市，使用全国搜索
        search_cities = cities if cities else [""]
        
        for city in search_cities:
            city_name = city if city else "全国"
            print(f"\n🔍 正在搜索: {city_name}")
            
            for keyword in keywords_list:
                print(f"  关键词: {keyword}")
                
                for page in range(1, max_pages + 1):
                    data = self.search_spots(keyword, city, page)
                    
                    if not data:
                        break
                    
                    pois = data.get("pois", [])
                    if not pois:
                        break
                    
                    print(f"    第{page}页: 找到 {len(pois)} 个结果")
                    
                    for poi in pois:
                        spot = self.parse_spot(poi)
                        all_spots.append(spot)
                    
                    # 控制请求频率（增加延迟避免限流）
                    time.sleep(1.0)
                
                # 关键词之间间隔
                time.sleep(1.5)
        
        return all_spots
    
    def remove_duplicates(self, spots: List[Dict]) -> List[Dict]:
        """
        去重（基于高德ID和地理位置）
        
        Args:
            spots: 营地列表
            
        Returns:
            去重后的列表
        """
        seen_ids = set()
        seen_locations = set()
        unique_spots = []
        
        for spot in spots:
            # 按高德ID去重
            amap_id = spot.get("amap_id")
            if amap_id and amap_id in seen_ids:
                continue
            
            # 按位置去重（精度到小数点后3位，约100米）
            lat = spot.get("latitude")
            lng = spot.get("longitude")
            if lat and lng:
                location_key = f"{round(lat, 3)},{round(lng, 3)}"
                if location_key in seen_locations:
                    continue
                seen_locations.add(location_key)
            
            if amap_id:
                seen_ids.add(amap_id)
            
            unique_spots.append(spot)
        
        return unique_spots
    
    def save_to_json(self, spots: List[Dict], filename: str):
        """保存为JSON文件"""
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(spots, f, ensure_ascii=False, indent=2)
        print(f"\n✅ 已保存 {len(spots)} 条数据到 {filename}")


def main():
    """主函数"""
    api_key = os.environ.get("AMAP_API_KEY")
    if not api_key:
        raise RuntimeError("AMAP_API_KEY environment variable is required")
    
    # 初始化爬虫
    crawler = AmapSpotCrawler(api_key)
    
    # 搜索关键词
    keywords = [
        "露营地",
        "房车营地", 
        "自驾游营地",
        "帐篷营地",
        "野营地",
        "露营基地"
    ]
    
    # 重点城市（自驾游热门地区）- 先测试少量城市
    cities = [
        "成都", "重庆", "西安", "昆明",
        "西宁", "兰州", "大理"
    ]
    
    print("=" * 60)
    print("🚗 路途 - 高德地图营地数据爬取")
    print("=" * 60)
    print(f"📍 目标城市: {len(cities)} 个")
    print(f"🔑 关键词: {len(keywords)} 个")
    print(f"⏱️  预计耗时: {len(cities) * len(keywords) * 3 * 1.5 / 60:.1f} 分钟")
    print("⚠️  注意: 已设置较长延迟避免API限流")
    print("=" * 60)
    
    # 开始爬取
    start_time = time.time()
    
    all_spots = crawler.crawl_by_keywords(
        keywords_list=keywords,
        cities=cities,
        max_pages=3  # 每个关键词爬3页
    )
    
    # 去重
    print(f"\n🔄 去重前: {len(all_spots)} 条")
    unique_spots = crawler.remove_duplicates(all_spots)
    print(f"✨ 去重后: {len(unique_spots)} 条")
    
    # 保存结果
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"spots_amap_{timestamp}.json"
    crawler.save_to_json(unique_spots, filename)
    
    # 统计信息
    elapsed = time.time() - start_time
    print("\n" + "=" * 60)
    print("📊 爬取统计")
    print("=" * 60)
    print(f"⏱️  总耗时: {elapsed:.1f} 秒")
    print(f"📍 获取数据: {len(unique_spots)} 条")
    print(f"🏕️  营地: {sum(1 for s in unique_spots if s['type'] == 'campsite')} 个")
    print(f"🏔️  景点: {sum(1 for s in unique_spots if s['type'] == 'scenic')} 个")
    print(f"🅿️  服务区: {sum(1 for s in unique_spots if s['type'] == 'rest')} 个")
    print(f"⛽ 加油站: {sum(1 for s in unique_spots if s['type'] == 'gas')} 个")
    print("=" * 60)
    
    # 数据质量分析
    with_coords = sum(1 for s in unique_spots if s['latitude'] and s['longitude'])
    with_price = sum(1 for s in unique_spots if s['price_note'])
    free_spots = sum(1 for s in unique_spots if s['is_free'])
    
    print("\n📈 数据质量")
    print("=" * 60)
    print(f"✅ 有坐标: {with_coords}/{len(unique_spots)} ({with_coords/len(unique_spots)*100:.1f}%)")
    print(f"💰 有价格: {with_price}/{len(unique_spots)} ({with_price/len(unique_spots)*100:.1f}%)")
    print(f"🆓 免费: {free_spots}/{len(unique_spots)} ({free_spots/len(unique_spots)*100:.1f}%)")
    print("=" * 60)
    
    print(f"\n✅ 完成！数据已保存到: {filename}")
    print("📝 下一步: 运行 import_spots.py 导入数据库")


if __name__ == "__main__":
    main()
