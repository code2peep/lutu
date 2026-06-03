# 路途 Android APK 构建指南

## 准备工作
✅ EAS CLI 已安装
✅ 项目配置已完成
✅ API地址已设置为生产环境

## 构建步骤

### 1. 打开终端并进入项目目录
```bash
cd /Users/fengrongxin/code/xinlutu/mobile
```

### 2. 登录 Expo 账号
```bash
eas login
```

按提示输入 Expo 账号。账号和密码只通过交互输入或密码管理器获取，不写入仓库。

### 3. 开始构建 APK
```bash
eas build --platform android --profile preview
```

构建过程中会提示：
1. **Generate a new Android Keystore?** 
   - 选择 `Yes` (首次构建)
   
2. **上传代码到云端**
   - 自动完成

3. **云端构建**
   - 约需 10-15 分钟
   - 可以关闭终端，构建会继续进行

### 4. 下载 APK
构建完成后会显示：
```
✔ Build finished
https://expo.dev/artifacts/eas/xxxxx.apk
```

点击链接下载 APK 文件。

## 查看构建状态

如果关闭了终端，可以通过以下方式查看：

1. 访问 https://expo.dev/accounts/code2peep/projects/xinlutu-app/builds
2. 或运行命令：
```bash
eas build:list
```

## 分享 APK

下载后的 APK 可以直接：
- 通过微信/QQ发送给朋友
- 上传到云盘分享链接
- 放到服务器提供下载

## 安装说明

Android 手机安装步骤：
1. 下载 APK 文件
2. 打开文件管理器找到 APK
3. 点击安装（可能需要允许"未知来源"）
4. 安装完成后打开应用

## 注意事项

- 首次安装需要允许"安装未知应用"权限
- APK 未签名上架应用商店，仅供内部测试使用
- 如需更新，重新构建并安装新版本即可覆盖

## 常见问题

**Q: 构建失败怎么办？**
A: 查看错误信息，通常是配置问题。可以运行 `eas build:list` 查看详细日志。

**Q: 如何更新应用？**
A: 修改代码后重新运行 `eas build` 命令，版本号会自动递增。

**Q: 免费账号有限制吗？**
A: Expo 免费账号每月有构建次数限制，通常足够个人使用。
