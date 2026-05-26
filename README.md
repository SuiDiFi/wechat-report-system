# 微信举报模拟器

> 微信举报模拟器 - 用于演示和学习目的的仿真系统

## 📋 项目简介

本项目是一个微信举报模拟器，用于演示举报流程的仿真系统。所有数据均为随机生成，不会发起任何真实举报请求。

## ✨ 功能特性

- 🎯 **目标标识输入** - 支持微信号、手机号等目标标识
- 📊 **多种举报类型** - 诈骗欺诈、骚扰辱骂、虚假信息、侵权违规
- 👥 **模拟账号数量配置** - 支持 6-24 个模拟账号
- 🔐 **激活码验证** - 支持批量生成和管理激活码
- 📈 **实时任务监控** - 查看任务执行进度和结果
- 🔧 **管理后台** - 完整的管理功能

## 🛠️ 技术栈

| 模块 | 技术 | 版本 |
|------|------|------|
| 前端 | HTML5 + CSS3 + JavaScript | - |
| 后端 | Node.js + Express | ^4.21 |
| 数据库 | MySQL / SQLite | - |
| 认证 | JWT | ^9.0 |
| 密码加密 | bcryptjs | ^2.4 |

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- MySQL >= 5.7 或 SQLite（开发环境）

### 安装依赖

```bash
npm install
```

### 配置环境变量

复制 `.env` 文件并修改配置：

```env
PORT=3000
JWT_SECRET=your-32-character-secret-key
ADMIN_PASSWORD=your-admin-password
DEMO_CODE=DEMO-2026-TEST
DEMO_MAX_USES=50

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-db-password
DB_NAME=wechat_report
```

### 启动服务

```bash
# 开发模式
npm start

# 使用 PM2（生产环境）
npm install -g pm2
pm2 start server.js --name wx-report
```

### 访问地址

| 页面 | 地址 |
|------|------|
| 前台 | http://localhost:3000/ |
| 管理后台 | http://localhost:3000/admin |

## 📁 项目结构

```
wechat-report-system/
├── server.js          # 主服务文件
├── db.js              # 数据库模块
├── package.json       # 依赖配置
├── .env               # 环境变量
├── .gitignore         # Git 忽略配置
├── nginx.conf         # Nginx 配置
├── deploy.sh          # Linux 一键部署脚本
├── deploy.bat         # Windows 部署脚本
├── test-api.js        # API 测试脚本
├── test-full.js       # 完整测试脚本
├── DEPLOY.md          # 宝塔部署指南
├── DEPLOY_PRODUCTION.md # 生产环境部署指南
└── public/
    ├── index.html     # 前台页面
    └── admin.html     # 管理后台
```

## 🔌 API 接口

### 公开接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/verify-code` | POST | 验证激活码 |
| `/api/start-task` | POST | 启动举报任务 |
| `/api/update-task` | POST | 更新任务状态 |

### 管理员接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/admin/login` | POST | 管理员登录 |
| `/api/admin/stats` | GET | 获取系统统计 |
| `/api/admin/codes` | GET | 获取激活码列表 |
| `/api/admin/codes` | POST | 生成激活码 |
| `/api/admin/codes/:id` | PATCH | 更新激活码状态 |

## 🧪 运行测试

```bash
# 运行完整测试
node test-full.js

# 运行 API 测试
node test-api.js
```

## 📦 部署

### 一键部署（Linux）

```bash
chmod +x deploy.sh
bash deploy.sh --install
```

### 宝塔面板部署

参考 `DEPLOY.md` 文件

### 生产环境部署

参考 `DEPLOY_PRODUCTION.md` 文件

## 🔒 安全说明

- ✅ 使用 bcrypt 加密存储密码
- ✅ 使用 JWT 进行身份认证
- ✅ 输入参数验证和过滤
- ✅ SQL 注入防护（参数化查询）
- ✅ HTTPS 支持

## ⚠️ 免责声明

本系统仅用于**演示和学习目的**，所有数据均为随机生成，不会发起任何真实举报请求。请勿用于违法用途。

## 📄 许可证

MIT License