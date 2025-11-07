# 部署指南 - VLESS + Trojan 双协议 Snippet

## 快速开始

### 前置要求

- Node.js 14+
- npm 或 yarn
- Cloudflare 账户（用于 Workers 部署）
- Git

### 方案选择

| 部署方案 | 难度 | 费用 | 速度 | 推荐场景 |
|---------|------|------|------|---------|
| Cloudflare Workers | 简单 | ¥0-5/月 | 极快 | 全球加速 |
| Node.js (VPS) | 中等 | ¥10-30/月 | 快 | 完全控制 |
| Docker | 中等 | ¥10-30/月 | 快 | 容器部署 |

---

## 方案 1: Cloudflare Workers（推荐）

### 步骤 1：安装 Wrangler CLI

```bash
npm install -g wrangler
```

### 步骤 2：克隆或复制代码

```bash
cd /home/engine/project
# 或者创建新目录
wrangler init vless-trojan-worker
```

### 步骤 3：复制核心代码

将 `snippet.js` 的内容复制到项目的 `src/index.js`:

```bash
cp snippet.js src/index.js
```

### 步骤 4：配置凭证

编辑 `src/index.js`，设置你的配置：

```javascript
// 生成 SHA224 哈希
// macOS/Linux:
// echo -n "your_password" | sha224sum

const PASSWORD_SHA224 = 'abc123def456...'; // 粘贴你的 SHA224
const VLESS_USERS = ['user1', 'user2'];
```

**获取 SHA224 的方法：**

```bash
# Linux / macOS
echo -n "mypassword123" | sha224sum
# 输出: abc123... (56字符)

# 或在线工具
# https://emn178.github.io/online-tools/sha224.html
```

### 步骤 5：配置 wrangler.toml

编辑 `wrangler.toml`:

```toml
name = "vless-trojan-worker"
type = "javascript"
account_id = "your_cloudflare_account_id"
workers_dev = true
```

获取 account_id:
1. 登录 Cloudflare 仪表盘
2. 进入 Workers 和 Pages
3. 右下角查看 Account ID

### 步骤 6：认证

```bash
wrangler login
```

按照提示完成登录。

### 步骤 7：部署

```bash
wrangler publish
```

部署成功后会显示 URL，例如：
```
https://vless-trojan-worker.your-account.workers.dev
```

### 步骤 8：验证部署

```bash
# 测试 VLESS
curl -H "User-Agent: VLESS" \
  "https://vless-trojan-worker.your-account.workers.dev/?host=example.com&port=443"

# 应该返回 example.com 的内容
```

---

## 方案 2: Node.js + Express (VPS)

### 步骤 1：初始化项目

```bash
mkdir vless-trojan-server
cd vless-trojan-server
npm init -y
npm install express body-parser cross-fetch
```

### 步骤 2：创建服务器

创建 `server.js`:

```javascript
const express = require('express');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.raw({ type: '*/*', limit: '100mb' }));

// 导入处理函数
const handler = require('./snippet.js');

app.all('*', async (req, res) => {
  try {
    const request = new Request(req.url, {
      method: req.method,
      headers: req.headers,
      body: req.body,
    });
    
    const response = await handler.fetch(request);
    res.status(response.status);
    response.headers.forEach((value, name) => {
      res.set(name, value);
    });
    res.send(await response.text());
  } catch (error) {
    res.status(500).send(error.message);
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### 步骤 3：修改 snippet.js

为了在 Node.js 中使用，需要简单修改导出:

```javascript
// 文件末尾添加
module.exports = handler;
```

### 步骤 4：启动服务

```bash
# 本地测试
node server.js

# 生产环境（使用 pm2）
npm install -g pm2
pm2 start server.js --name "vless-trojan"
pm2 save
pm2 startup
```

### 步骤 5：反向代理配置（Nginx）

```nginx
server {
    listen 443 ssl http2;
    server_name proxy.example.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 增加超时
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
    }
}
```

---

## 方案 3: Docker 部署

### 步骤 1：创建 Dockerfile

创建 `Dockerfile`:

```dockerfile
FROM node:16-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install

COPY . .

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["node", "server.js"]
```

### 步骤 2：构建镜像

```bash
docker build -t vless-trojan:latest .
```

### 步骤 3：运行容器

```bash
docker run -d \
  --name vless-trojan \
  -p 8080:8080 \
  -e PASSWORD_SHA224="your_sha224_hash" \
  vless-trojan:latest
```

### 步骤 4：Docker Compose（可选）

创建 `docker-compose.yml`:

```yaml
version: '3.8'

services:
  vless-trojan:
    build: .
    ports:
      - "8080:8080"
    environment:
      - PASSWORD_SHA224=your_sha224_hash
      - VLESS_USERS=user1,user2
      - NODE_ENV=production
    restart: unless-stopped
    networks:
      - proxy

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - vless-trojan
    networks:
      - proxy

networks:
  proxy:
    driver: bridge
```

启动：
```bash
docker-compose up -d
```

---

## 客户端配置

### VLESS 客户端

#### V2Ray-Core / Xray-Core

创建 `config.json`:

```json
{
  "inbounds": [
    {
      "port": 1080,
      "protocol": "socks",
      "settings": {
        "auth": "noauth",
        "udp": false
      }
    }
  ],
  "outbounds": [
    {
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "proxy.example.com",
            "port": 443,
            "users": [
              {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "encryption": "none"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "ws",
        "wsSettings": {
          "path": "/vless"
        },
        "security": "tls",
        "tlsSettings": {
          "serverName": "proxy.example.com"
        }
      }
    }
  ]
}
```

### Trojan 客户端

#### Trojan-Go

创建 `config.json`:

```json
{
  "run_type": "client",
  "local_addr": "127.0.0.1",
  "local_port": 1080,
  "remote_addr": "proxy.example.com",
  "remote_port": 443,
  "password": [
    "mypassword123"
  ],
  "ssl": {
    "sni": "proxy.example.com",
    "verify": true,
    "verify_hostname": true,
    "cert": ""
  },
  "tcp": {
    "no_delay": true,
    "keep_alive": true,
    "keep_alive_interval": 15
  }
}
```

运行：
```bash
./trojan-go -config config.json
```

---

## 性能调优

### Cloudflare Workers

1. **启用 Cache**
   ```javascript
   response.headers.set('Cache-Control', 'max-age=3600');
   ```

2. **启用 Gzip**
   自动启用，无需配置

3. **地理位置路由**
   在 wrangler.toml 中配置多个区域

### Node.js VPS

1. **使用 PM2 集群**
   ```bash
   pm2 start server.js -i max
   ```

2. **启用 HTTP/2**
   在 Nginx 中配置 http2

3. **调整系统参数**
   ```bash
   # /etc/security/limits.conf
   * soft nofile 65535
   * hard nofile 65535
   ```

---

## 监控和日志

### Cloudflare Workers 日志

```bash
wrangler tail
```

### Node.js 日志

```bash
# PM2 日志
pm2 logs vless-trojan

# 实时日志
tail -f ~/.pm2/logs/vless-trojan-out.log
```

### 性能监控

使用 Grafana + Prometheus:

```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'vless-trojan'
    static_configs:
      - targets: ['localhost:9090']
```

---

## 故障排除

### 连接超时

**检查清单：**
- 防火墙规则是否允许出站连接
- 目标服务器是否在线
- DNS 解析是否正常

```bash
# 测试连接
curl -v https://proxy.example.com

# 测试 DNS
nslookup proxy.example.com
```

### 认证失败

**检查清单：**
- SHA224 哈希是否正确
- 客户端密码是否匹配
- 二进制协议格式是否正确

```bash
# 验证 SHA224
echo -n "password" | sha224sum
```

### 高延迟

**解决方案：**
1. 使用离目标最近的服务器
2. 启用 TCP Fast Open
3. 调整 MTU 大小

```bash
# 查看延迟
ping -c 5 proxy.example.com
```

---

## 安全加固

### 启用 Firewall 规则

```bash
# UFW (Ubuntu)
sudo ufw allow 443
sudo ufw allow 80
sudo ufw default deny incoming
```

### SSL 证书

```bash
# Certbot + Let's Encrypt
certbot certonly --standalone -d proxy.example.com
```

### 限流保护

在 Nginx 中添加：

```nginx
limit_req_zone $binary_remote_addr zone=general:10m rate=10r/s;
limit_req zone=general burst=20;
```

---

## 迁移指南

### 从 Cloudflare Workers 迁移到 VPS

1. 下载当前配置
   ```bash
   wrangler publish --dry-run
   ```

2. 转换到 Node.js 格式
3. 使用相同的 PASSWORD_SHA224
4. 配置新的 DNS

### 备份和恢复

```bash
# 备份配置
tar -czf backup-$(date +%s).tar.gz src/

# 恢复
tar -xzf backup-*.tar.gz
```

---

## 后续支持

遇到问题？

1. 查看日志
2. 检查配置
3. 尝试最新版本
4. 提交 Issue

---

**最后更新**: 2024 年
**支持的部署方式**: Cloudflare Workers, Node.js/Express, Docker
