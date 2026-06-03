# 路途数据爬取脚本

这个目录包含用于爬取和导入营地数据的脚本。

## 文件说明

- `crawl_amap_spots.py` - 高德地图营地数据爬取脚本
- `import_spots.py` - 数据导入脚本

## 使用方法

### 1. 安装依赖

```bash
pip install requests prisma
```

### 2. 爬取数据

```bash
cd xinlutu/scripts
export AMAP_API_KEY="your-amap-api-key"
python crawl_amap_spots.py
```

这将：
- 搜索全国主要城市的营地和景点
- 自动去重
- 保存为 JSON 文件（如 `spots_amap_20260426_120000.json`）

### 3. 导入数据库

```bash
python import_spots.py spots_amap_20260426_120000.json
```

这将：
- 读取 JSON 文件
- 检查重复数据
- 导入到 PostgreSQL 数据库
- 显示导入统计

## 数据源

- **高德地图 Web 服务 API**
  - API Key: 通过 `AMAP_API_KEY` 环境变量配置，不写入代码或文档
  - 免费额度: 5000次/日
  - 文档: https://lbs.amap.com/api/webservice/guide/api/search

## 注意事项

1. **请求频率**: 脚本已设置合理的延迟（0.3-0.5秒），避免触发限流
2. **数据质量**: 爬取的数据会自动去重，但仍需人工审核
3. **API配额**: 注意每日5000次的限制，合理安排爬取计划
4. **数据更新**: 建议每周运行一次，保持数据新鲜度

## 预期结果

- **第一次运行**: 预计获取 500-1000 条营地数据
- **覆盖范围**: 全国主要自驾游热门城市
- **数据质量**: 
  - 坐标准确率 > 95%
  - 基础信息完整度 > 80%

## 后续优化

- [ ] 添加大众点评爬虫
- [ ] 添加小红书爬虫
- [ ] 实现增量更新
- [ ] 添加数据质量评分
- [ ] 实现自动化定时任务
