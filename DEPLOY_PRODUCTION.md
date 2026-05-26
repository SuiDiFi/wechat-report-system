# 微信举报模拟器 - 生产环境部署指南

## 目录

1. [环境准备](#1-环境准备)
2. [项目部署](#2-项目部署)
3. [数据库配置](#3-数据库配置)
4. [安全配置](#4-安全配置)
5. [服务启动](#5-服务启动)
6. [Nginx 配置](#6-nginx-配置)
7. [运维监控](#7-运维监控)
8. [安全最佳实践](#8-安全最佳实践)
9. [故障排查](#9-故障排查)

---

## 1. 环境准备

### 1.1 系统要求

| 项目 | 要求 |
|------|------|
| 操作系统 | CentOS 7+/Ubuntu 18.04+ |
| Node.js | >= 18.0.0 |
| MySQL | >= 5.7 / MariaDB >= 10.2 |
| Nginx | >= 1.18.0 |

### 1.2 安装基础依赖

**CentOS/RHEL:**
```bash
yum update -y
yum install -y gcc-c++ make python3 openssl-devel nginx
```

**Ubuntu/Debian:**
```bash
apt update && apt upgrade -y
apt install -y build-essential python3 libssl-dev nginx
```

### 1.3 安装 Node.js

```bash
# 使用 nvm 安装（推荐）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# 验证安装
node --version
npm --version
```

---

## 2. 项目部署

### 2.1 创建项目目录

```bash
mkdir -p /www/wwwroot/wechat-report-system
cd /www/wwwroot/wechat-report-system
```

### 2.2 上传项目文件

将以下文件上传到项目目录：
- `server.js` - 主服务文件
- `db.js` - 数据库模块
- `package.json` - 依赖配置
- `.env` - 环境变量配置
- `public/` - 静态文件目录

### 2.3 安装项目依赖

```bash
npm install --production
```

---

## 3. 数据库配置

### 3.1 创建 MySQL 数据库

```bash
mysql -u root -p
```

```sql
CREATE DATABASE wechat_report 
  DEFAULT CHARACTER SET utf8mb4 
  DEFAULT COLLATE utf8mb4_unicode_ci;

CREATE USER 'wechat_user'@'localhost' 
  IDENTIFIED BY 'your-strong-password';

GRANT ALL PRIVILEGES ON wechat_report.* 
  TO 'wechat_user'@'localhost';

FLUSH PRIVILEGES;
EXIT;
```

### 3.2 配置数据库连接

编辑 `.env` 文件：

```env
# 服务器配置
PORT=3000
JWT_SECRET=your-32-character-random-secret-key-here-must-be-at-least-32-chars
ADMIN_PASSWORD=your-strong-admin-password
DEMO_CODE=DEMO-2026-TEST
DEMO_MAX_USES=50

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=wechat_user
DB_PASSWORD=your-database-password
DB_NAME=wechat_report
```

**⚠️ 安全提示：**
- `JWT_SECRET` 必须至少32位随机字符串
- `ADMIN_PASSWORD` 使用强密码（建议12位以上，包含大小写字母、数字、特殊字符）
- `DB_PASSWORD` 使用独立的强密码

---

## 4. 安全配置

### 4.1 已实现的安全功能

| 功能 | 说明 | 代码位置 |
|------|------|----------|
| **bcrypt 密码哈希** | 管理员密码使用 bcrypt 哈希存储和验证 | `server.js:157` |
| **JWT 过期时间** | 令牌有效期设为 8 小时 | `server.js:166` |
| **密码长度验证** | 登录密码至少 6 位 | `server.js:144` |
| **输入验证** | 接口参数完整性检查 | 各 API 接口 |
| **SQL 注入防护** | 使用参数化查询 | `db.js` |
| **数据库索引** | 优化查询性能和安全性 | `db.js:95-100` |

### 4.2 安全配置检查清单

```bash
# 检查 JWT_SECRET 长度（至少32位）
cat .env | grep JWT_SECRET | awk -F= '{print length($2)}'

# 检查密码复杂度
cat .env | grep ADMIN_PASSWORD | awk -F= '{print $2}'
```

---

## 5. 服务启动

### 5.1 使用 PM2 管理进程（推荐）

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start server.js --name wx-report

# 设置开机自启
pm2 save
pm2 startup

# 查看状态
pm2 status

# 查看日志
pm2 logs wx-report
```

### 5.2 手动启动（测试用）

```bash
node server.js
```

### 5.3 验证服务

```bash
# 检查服务状态
curl -I http://localhost:3000

# 测试 API
curl -X POST http://localhost:3000/api/verify-code \
  -H "Content-Type: application/json" \
  -d '{"code":"DEMO-2026-TEST"}'
```

---

## 6. Nginx 配置

### 6.1 复制 Nginx 配置文件

```bash
cp nginx.conf /etc/nginx/conf.d/wx-report.conf
```

### 6.2 修改配置

编辑 `/etc/nginx/conf.d/wx-report.conf`：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers 'ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384';
    ssl_prefer_server_ciphers on;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header X-Frame-Options DENY;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    access_log /var/log/nginx/wx-report.access.log combined;
    error_log /var/log/nginx/wx-report.error.log warn;
}
```

### 6.3 获取 SSL 证书（使用 Let's Encrypt）

```bash
# 安装 Certbot
yum install certbot python3-certbot-nginx -y  # CentOS
apt install certbot python3-certbot-nginx -y  # Ubuntu

# 获取证书
certbot --nginx -d your-domain.com

# 自动续期测试
certbot renew --dry-run
```

### 6.4 重启 Nginx

```bash
nginx -t
systemctl reload nginx
```

---

## 7. 运维监控

### 7.1 PM2 监控

```bash
# 实时监控
pm2 monit

# 查看详细信息
pm2 show wx-report

# 日志轮转
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### 7.2 日志管理

```bash
# 应用日志
tail -f ~/.pm2/logs/wx-report-out.log

# Nginx 访问日志
tail -f /var/log/nginx/wx-report.access.log

# Nginx 错误日志
tail -f /var/log/nginx/wx-report.error.log
```

### 7.3 健康检查

```bash
# 创建健康检查脚本
cat > /usr/local/bin/check-wx-report.sh << 'EOF'
#!/bin/bash
STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000)
if [ $STATUS -ne 200 ]; then
    pm2 restart wx-report
    echo "$(date): 服务异常，已重启" >> /var/log/wx-report-health.log
fi
EOF

chmod +x /usr/local/bin/check-wx-report.sh

# 添加定时任务（每5分钟检查一次）
echo "*/5 * * * * /usr/local/bin/check-wx-report.sh" | crontab -
```

---

## 8. 安全最佳实践

### 8.1 服务器安全

```bash
# 禁用 root 远程登录
sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl restart sshd

# 配置防火墙
firewall-cmd --add-service=http --permanent
firewall-cmd --add-service=https --permanent
firewall-cmd --remove-service=ssh --permanent
firewall-cmd --add-port=2222/tcp --permanent  # 使用非标准 SSH 端口
firewall-cmd --reload

# 限制 Nginx 用户权限
chown -R nginx:nginx /www/wwwroot/wechat-report-system
chmod -R 750 /www/wwwroot/wechat-report-system
```

### 8.2 数据库安全

```bash
# 限制数据库访问
mysql -u root -p -e "REVOKE ALL PRIVILEGES ON *.* FROM 'wechat_user'@'%'; FLUSH PRIVILEGES;"

# 定期备份数据库
mysqldump -u wechat_user -p wechat_report > /backup/wx-report-$(date +%Y%m%d).sql
```

### 8.3 定期更新

```bash
# 每周更新系统
echo "0 2 * * 0 yum update -y && systemctl restart nginx" | crontab -

# 每月更新依赖
cd /www/wwwroot/wechat-report-system
npm update --production
pm2 restart wx-report
```

---

## 9. 故障排查

### 9.1 常见问题

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| **服务启动失败** | 端口被占用 | 修改 `.env` 中的 `PORT` |
| **数据库连接失败** | 配置错误 | 检查 `.env` 数据库参数 |
| **激活码验证失败** | 数据库未初始化 | 确保服务启动时自动创建表 |
| **Nginx 502 错误** | Node 服务未启动 | 使用 `pm2 status` 检查 |
| **SSL 证书过期** | 证书未续期 | 运行 `certbot renew` |

### 9.2 日志排查流程

```bash
# 1. 检查 PM2 日志
pm2 logs wx-report

# 2. 检查 Nginx 错误日志
tail -20 /var/log/nginx/wx-report.error.log

# 3. 检查数据库连接
mysql -u wechat_user -p -e "SELECT 1"

# 4. 检查端口状态
netstat -tlnp | grep 3000
```

---

## 附录：常用命令

```bash
# 启动服务
pm2 start wx-report

# 停止服务
pm2 stop wx-report

# 重启服务
pm2 restart wx-report

# 查看服务状态
pm2 status

# 查看日志
pm2 logs wx-report

# 重新加载配置（零停机）
pm2 reload wx-report

# 查看系统资源
pm2 monit

# 备份数据库
mysqldump -u wechat_user -p wechat_report > backup.sql

# 恢复数据库
mysql -u wechat_user -p wechat_report < backup.sql
```

---

**部署完成后：**

| 地址 | 说明 |
|------|------|
| `https://your-domain.com/` | 前台页面 |
| `https://your-domain.com/admin` | 管理后台 |
| 初始管理员密码 | `.env` 中的 `ADMIN_PASSWORD` |
| 演示激活码 | `DEMO-2026-TEST` |

---

**安全检查清单：**

- [ ] ✅ 修改默认密码
- [ ] ✅ 配置 HTTPS
- [ ] ✅ 禁用 root SSH 登录
- [ ] ✅ 配置防火墙
- [ ] ✅ 定期备份数据库
- [ ] ✅ 启用日志轮转
- [ ] ✅ 设置健康检查