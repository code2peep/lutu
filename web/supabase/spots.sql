-- 新露途 · 营地/景点模块数据库表
-- 在 Supabase SQL Editor 中执行

-- 营地/景点表
CREATE TABLE spots (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'campsite',
  description TEXT DEFAULT '',
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  province TEXT DEFAULT '',
  city TEXT DEFAULT '',
  address TEXT DEFAULT '',
  has_water BOOLEAN DEFAULT false,
  has_electricity BOOLEAN DEFAULT false,
  has_toilet BOOLEAN DEFAULT false,
  has_signal BOOLEAN DEFAULT true,
  is_free BOOLEAN DEFAULT false,
  price_note TEXT DEFAULT '',
  rating DECIMAL(2,1) DEFAULT 0,
  review_count INT DEFAULT 0,
  image_url TEXT DEFAULT '',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 类型说明: campsite(营地), scenic(景点), rest(服务区), gas(加油站)

-- 索引
CREATE INDEX idx_spots_type ON spots(type);
CREATE INDEX idx_spots_province ON spots(province);
CREATE INDEX idx_spots_location ON spots(latitude, longitude);

-- RLS - 所有人可读，登录用户可写
ALTER TABLE spots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view spots" ON spots
  FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert spots" ON spots
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Users can update own spots" ON spots
  FOR UPDATE USING (auth.uid() = created_by);

-- 插入种子数据（中国热门自驾营地）
INSERT INTO spots (name, type, description, province, city, latitude, longitude, has_water, has_electricity, has_toilet, has_signal, is_free, price_note, rating) VALUES
('青海湖二郎剑营地', 'campsite', '青海湖畔最佳露营点，湖景一流，日落绝美', '青海', '海南州', 36.6234, 100.1456, true, true, true, true, false, '¥80-150/车位', 4.8),
('318国道然乌湖营地', 'campsite', '然乌湖边免费营地，雪山倒影，川藏线必停', '西藏', '昌都', 29.4567, 96.8234, false, false, false, true, true, '免费', 4.9),
('敦煌鸣沙山露营', 'campsite', '沙漠露营体验，星空绝佳，需自备水', '甘肃', '敦煌', 40.0821, 94.6712, false, false, false, true, false, '¥50/人', 4.5),
('稻城亚丁冲古寺营地', 'campsite', '海拔3900米高原营地，三神山环绕', '四川', '甘孜', 28.5234, 100.2789, false, false, true, false, false, '¥120/帐位', 4.7),
('新疆独库公路巴音布鲁克', 'campsite', '九曲十八弯日落，天鹅湖自然保护区', '新疆', '巴音郭楞', 42.9876, 84.1567, false, false, true, true, true, '免费', 4.8),
('云南丽江虎跳峡营地', 'campsite', '金沙江边露营，听涛声入眠', '云南', '丽江', 27.1756, 100.1234, true, false, true, true, false, '¥60/帐位', 4.6),
('内蒙古额济纳胡杨林', 'scenic', '十月金秋胡杨，摄影圣地', '内蒙古', '阿拉善盟', 41.9654, 101.0678, false, false, true, true, false, '¥240/人(含区间车)', 4.4),
('川西色达天葬台观景', 'scenic', '色达佛学院附近，壮观的高原景观', '四川', '甘孜', 32.2689, 100.3321, false, false, false, false, true, '免费', 4.3),
('海南环岛公路万宁', 'campsite', '海边露营，椰风海韵，冬季自驾天堂', '海南', '万宁', 18.7543, 110.3897, true, true, true, true, false, '¥100-200/车位', 4.7),
('甘南扎尕那石城营地', 'campsite', '世外桃源般的藏寨，徒步露营首选', '甘肃', '甘南', 34.2345, 103.2156, false, false, true, true, true, '免费(村边空地)', 4.9);
