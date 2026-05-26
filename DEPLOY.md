# 宝塔部署指南 · 微信举报模拟器

## 项目结构

```
wechat-report-system/
├── server.js          # 主服务
├── db.js              # MySQL 数据库模块
├── test-api.js        # API 测试脚本
├── package.json
├── .env               # 环境变量
├── data/              # 数据库目录（SQLite 兼容）
└── public/
    ├── index.html     # 前台页面（需激活码）
    └── admin.html     # 管理后台
```

## 一、上传文件

1. 将整个 `wechat-report-system` 文件夹上传到服务器
2. 建议路径：`/www/wwwroot/wechat-report-system`

## 二、安装 Node.js（宝塔面板）

1. 登录宝塔面板 → **软件商店**
2. 搜索 **Node.js版本管理器** → 点击安装
3. 安装 **Node.js 18.x** 或更高版本

## 三、创建 MySQL 数据库

1. 宝塔面板 → **数据库** → **添加数据库**
2. 填写信息：
   - 数据库名：`wechat_report`（或自定义）
   - 用户名：`wechat_user`（或自定义）
   - 密码：设置强密码
3. 记录数据库信息，后续配置使用

## 四、配置环境变量

1. 在项目根目录找到 `.env` 文件，点击编辑
2. 修改以下配置：

```env
PORT=3000
JWT_SECRET=your-32-character-random-secret-key-here
ADMIN_PASSWORD=your-strong-admin-password
DEMO_CODE=DEMO-2026-TEST
DEMO_MAX_USES=50

DB_HOST=localhost
DB_PORT=3306
DB_USER=wechat_user        # 数据库用户名
DB_PASSWORD=your-db-password  # 数据库密码
DB_NAME=wechat_report      # 数据库名
```

**⚠️ 重要安全提示：**
- `JWT_SECRET` 必须至少32位随机字符串
- `ADMIN_PASSWORD` 使用强密码
- `DB_PASSWORD` 使用数据库创建时设置的密码

## 五、安装依赖

1. 宝塔面板 → **网站** → **找到项目** → **设置**
2. 进入 **SSH终端**（或使用工具 → 终端）
3. 执行命令：

```bash
cd /www/wwwroot/wechat-report-system
npm install
```

## 六、添加 Node 项目（图形界面方式）

1. 宝塔面板 → **网站** → **Node项目** → **添加 Node 项目**
2. 配置信息：
   - 项目路径：选择 `wechat-report-system` 目录
   - 启动文件：`server.js`
   - 端口：`3000`（与 .env 中 PORT 一致）
   - Node版本：选择已安装的 Node.js 18+
3. 点击 **提交** → **启动项目**

## 七、配置反向代理（推荐）

### 方法一：使用已有站点

1. 宝塔面板 → **网站** → 选择已有站点 → **设置**
2. 进入 **反向代理** → **添加反向代理**
3. 配置：
   - 代理名称：`wx-report-sim`
   - 目标 URL：`http://127.0.0.1:3000`
   - 发送域名：留空
   - 其他保持默认 → **保存**

### 方法二：新建站点

1. 宝塔面板 → **网站** → **添加站点**
2. 填写域名 → **提交**
3. 进入站点 → **反向代理** → **添加反向代理**
4. 同上配置目标 URL

## 八、防火墙设置

1. 宝塔面板 → **安全** → **防火墙**
2. 如果使用反向代理（推荐）：
   - 只需开放 **80** 和 **443** 端口
3. 如果直接访问端口：
   - 添加规则 → 放行 **3000** 端口

## 九、SSL 证书配置（推荐）

1. 宝塔面板 → **网站** → 选择站点 → **SSL**
2. 选择 **Let's Encrypt** → **申请证书**
3. 开启 **强制 HTTPS**

## 十、首次使用

### 默认账号信息

| 项目 | 默认值 | 说明 |
|------|--------|------|
| 演示激活码 | `DEMO-2026-TEST` | 可使用 50 次（见 .env） |
| 管理后台 | `/admin` | 使用 .env 中的 ADMIN_PASSWORD 登录 |

### 登录管理后台

1. 访问：`https://你的域名/admin`
2. 输入管理员密码（.env 中配置的 `ADMIN_PASSWORD`）
3. 登录后可：
   - 查看系统统计
   - 批量生成激活码
   - 管理激活码状态

### 用户使用流程

1. 用户访问：`https://你的域名/`
2. 输入目标标识（微信号/手机号）
3. 选择举报类型
4. 设置模拟账号数量（6-24个）
5. 输入激活码
6. 点击 **启动模拟任务**

## 十一、PM2 进程管理（可选）

如需使用 PM2 管理进程：

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start server.js --name wx-report

# 设置开机自启
pm2 save
pm2 startup
```

## 十二、数据库备份

1. 宝塔面板 → **数据库** → 选择数据库
2. 点击 **备份** → **设置定时备份**
3. 建议每日备份，保留最近7天

## 十三、常见问题

### npm install 报错

**问题**：`npm install` 时出现 node-gyp 编译错误

**解决**：
```bash
# 安装编译依赖（CentOS）
yum install gcc-c++ make python3 -y

# 安装编译依赖（Ubuntu）
apt install build-essential python3 -y

# 重新安装
npm install --build-from-source
```

### 激活码验证失败

**检查项**：
1. 确保通过 Node 服务访问（`https://域名/`），不要直接打开 html 文件
2. 检查 `.env` 中 `DEMO_CODE` 是否正确
3. 检查数据库是否连接正常

### 服务启动失败

**检查项**：
1. 端口是否被占用（可修改 .env 中 PORT）
2. 数据库配置是否正确
3. Node.js 版本是否 >= 18

### 管理后台无法登录

**检查项**：
1. 密码是否与 `.env` 中 `ADMIN_PASSWORD` 一致
2. 清除浏览器缓存后重试

## 十四、安全建议

1. ✅ 修改默认密码（`.env` 中的所有密码项）
2. ✅ 使用 HTTPS 协议
3. ✅ 限制数据库用户权限
4. ✅ 定期备份数据库
5. ✅ 关闭服务器 3000 端口（使用反向代理时）
6. ✅ 定期更新 Node.js 和依赖包

## 十五、测试命令

```bash
# 运行 API 测试脚本
node test-api.js

# 查看服务日志（宝塔）
# 网站 → Node项目 → 日志
```

---

**部署完成后访问地址：**
- 前台：`https://你的域名/`
- 管理后台：`https://你的域名/admin`