# 路途 · 自驾游AI助手

自驾游记账 + 营地发现 + AI 路线规划助手

## 仓库信息

- **GitHub**: https://github.com/code2peep/lutu
- **安全边界**: 密码、token、API key、数据库连接串只放在本地 `.env`、服务器环境变量或密码管理器，不写入仓库和文档

## 项目结构

```
lutu/
├── web/                    # Web 端 (Next.js 16)
└── mobile/                 # 移动端 (React Native + Expo)
```

## 技术栈

### Web 端
- **框架**: Next.js 16 (App Router)
- **数据库**: PostgreSQL 16 + Prisma ORM
- **认证**: JWT (bcrypt + jsonwebtoken)
- **AI**: DeepSeek API
- **UI**: Tailwind CSS + shadcn/ui
- **部署**: 腾讯云轻量服务器 + Nginx + PM2

### 移动端
- **框架**: React Native + Expo
- **导航**: React Navigation
- **状态**: Context API
- **存储**: AsyncStorage
- **API**: fetch + Bearer token

## 快速开始

### Web 端开发

```bash
cd web
npm install
cp .env.example .env      # 配置环境变量
npm run db:push           # 推送数据库 schema
npm run db:seed           # 导入种子数据
npm run dev               # 启动开发服务器 (http://localhost:3000)
```

### 移动端开发

```bash
cd mobile
npm install
npx expo start            # 启动 Expo
# 用 Expo Go app 扫码运行
```

## 功能特性

- ✅ 用户注册登录（JWT 认证）
- ✅ 自驾游开销记账
- ✅ 营地信息发现（10+ 中国营地数据）
- ✅ AI 路线规划助手（DeepSeek）
- ✅ 个人统计分析
- ✅ Web + 移动端双端支持

## License

MIT
