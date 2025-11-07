# 配置参考手册

## 核心配置参数

### PASSWORD_SHA224

**用途**: Trojan 协议认证密钥

**格式**: 56 字符十六进制字符串

**获取方法**:

```bash
# Linux/Mac
echo -n "your_password" | sha224sum

# 或使用在线工具
# https://emn178.github.io/online-tools/sha224.html

# Python 方法
python3 -c "import hashlib; print(hashlib.sha224(b'password').hexdigest())"

# Node.js 方法
node -e "console.log(require('crypto').createHash('sha224').update('password').digest('hex'))"
```

**示例**:
```javascript
// ✓ 正确
const PASSWORD_SHA224 = 'abc123def456abc123def456abc123def456abc123def456abc123def456';

// ✗ 错误：长度不对
const PASSWORD_SHA224 = 'abc123def456'; // 太短

// ✗ 错误：不是十六进制
const PASSWORD_SHA224 = 'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz';
```

### VLESS_USERS

**用途**: 允许的 VLESS 用户列表 (UUID)

**格式**: 字符串数组

**生成方法**:

```bash
# Linux
uuidgen | tr '[:upper:]' '[:lower:]'

# Mac
uuidgen

# Node.js
node -e "console.log(require('crypto').randomUUID())"

# Python
python3 -c "import uuid; print(str(uuid.uuid4()))"
```

**示例**:
```javascript
// ✓ 正确
const VLESS_USERS = [
  '550e8400-e29b-41d4-a716-446655440000',
  '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
  '6ba7b811-9dad-11d1-80b4-00c04fd430c8'
];

// 单个用户
const VLESS_USERS = ['default-user'];

// 从环境变量
const VLESS_USERS = (process.env.VLESS_USERS || 'default').split(',');
```

---

## 环境变量配置

### 通过环境变量配置（推荐生产环境）

```bash
# Cloudflare Workers
wrangler publish --env production

# Node.js
export PASSWORD_SHA224='your_sha224_hash'
export VLESS_USERS='user1,user2,user3'
export DEBUG='true'
node server.js

# Docker
docker run -e PASSWORD_SHA224='...' \
           -e VLESS_USERS='user1,user2' \
           vless-trojan:latest
```

### 环境变量列表

| 变量名 | 说明 | 默认值 | 示例 |
|--------|------|--------|------|
| PASSWORD_SHA224 | Trojan 认证密钥 | 必需 | abc123... |
| VLESS_USERS | 允许的用户列表 | default-user | user1,user2 |
| DEBUG | 调试模式 | false | true/false |
| LOG_LEVEL | 日志级别 | info | debug/info/warn/error |
| PORT | 监听端口 | 8080 | 3000-65535 |
| TLS_CERT | TLS 证书路径 | 无 | /etc/ssl/cert.pem |
| TLS_KEY | TLS 密钥路径 | 无 | /etc/ssl/key.pem |

---

## URL 参数配置

### VLESS URL 参数

访问代理服务时使用以下参数：

```
https://proxy.example.com/?host=target.com&port=443&path=/api/v1
```

| 参数 | 说明 | 必需 | 示例 |
|------|------|------|------|
| host | 目标主机名或 IP | ✓ | example.com |
| port | 目标端口 | ✓ | 443 |
| path | 目标路径 | ✗ | /api/test |
| auth | 认证信息 | ✗ | user:pass |

**完整示例**:
```
# 基本 HTTPS
https://proxy.example.com/?host=api.example.com&port=443

# 带路径
https://proxy.example.com/?host=api.example.com&port=443&path=/v1/users

# HTTP (端口 80)
https://proxy.example.com/?host=example.com&port=80
```

---

## HTTP Headers 配置

### VLESS Headers

| Header | 说明 | 值 |
|--------|------|-----|
| User-Agent | VLESS 标识 | VLESS 或包含 VLESS |
| x-vless-user | VLESS 用户 | UUID |
| x-vless-host | 目标主机 | hostname |
| x-vless-port | 目标端口 | 1-65535 |
| X-Forwarded-For | 客户端 IP | IP 地址 |

**示例**:
```bash
curl -H "User-Agent: VLESS" \
     -H "x-vless-host: example.com" \
     -H "x-vless-port: 443" \
     https://proxy.example.com/

# 或使用 URL 参数
curl -H "User-Agent: VLESS" \
     https://proxy.example.com/?host=example.com&port=443
```

---

## Trojan 协议配置

### 客户端配置示例

#### Trojan-Go

```json
{
  "run_type": "client",
  "local_addr": "127.0.0.1",
  "local_port": 1080,
  "remote_addr": "proxy.example.com",
  "remote_port": 443,
  "password": [
    "your_password_here"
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
  },
  "udp": true
}
```

#### Trojan-Rust

```json
{
  "local_addr": "127.0.0.1",
  "local_port": 1080,
  "server": {
    "addr": "proxy.example.com",
    "port": 443
  },
  "password": "your_password_here",
  "ssl": {
    "sni": "proxy.example.com",
    "verify": true
  }
}
```

#### V2Ray Core (Trojan 支持)

```json
{
  "outbounds": [
    {
      "protocol": "trojan",
      "settings": {
        "servers": [
          {
            "address": "proxy.example.com",
            "port": 443,
            "password": "your_password_here"
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "tls",
        "tlsSettings": {
          "serverName": "proxy.example.com"
        }
      }
    }
  ]
}
```

---

## 高级配置

### 启用请求日志

编辑 `snippet.js`，在 `fetch` 函数中添加：

```javascript
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const method = request.method;
    const timestamp = new Date().toISOString();
    
    console.log(`[${timestamp}] ${method} ${url.hostname}`);
    
    // ... 其余代码
  }
};
```

### 启用速率限制

```javascript
// 添加速率限制器
const rateLimiter = new Map();

function checkRateLimit(clientIP, limit = 100, windowMs = 60000) {
  const now = Date.now();
  const key = clientIP;
  
  if (!rateLimiter.has(key)) {
    rateLimiter.set(key, []);
  }
  
  const requests = rateLimiter.get(key);
  const recentRequests = requests.filter(t => now - t < windowMs);
  
  if (recentRequests.length >= limit) {
    return false;
  }
  
  recentRequests.push(now);
  rateLimiter.set(key, recentRequests);
  return true;
}
```

### 启用 CORS

```javascript
function addCORSHeaders(response) {
  const newResponse = new Response(response.body, response);
  newResponse.headers.set('Access-Control-Allow-Origin', '*');
  newResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  newResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return newResponse;
}
```

---

## 安全配置

### TLS 证书配置（Node.js）

```javascript
const fs = require('fs');
const https = require('https');

const options = {
  key: fs.readFileSync('/path/to/key.pem'),
  cert: fs.readFileSync('/path/to/cert.pem')
};

https.createServer(options, app).listen(443);
```

### IP 白名单

```javascript
const ALLOWED_IPS = [
  '192.168.1.1',
  '10.0.0.0/8',
];

function isIPAllowed(clientIP) {
  return ALLOWED_IPS.some(ip => clientIP.startsWith(ip));
}
```

### 请求签名验证

```javascript
const crypto = require('crypto');

function verifySignature(data, signature, secret) {
  const hash = crypto.createHmac('sha256', secret)
    .update(data)
    .digest('hex');
  return hash === signature;
}
```

---

## 性能调优配置

### Cloudflare Workers

在 `wrangler.toml` 中：

```toml
[env.production]
route = "example.com/api/*"
zone_id = "your_zone_id"

[build]
command = "npm install && npm run build"

[build.upload]
format = "service-worker"
```

### Node.js 集群模式

```javascript
const cluster = require('cluster');
const os = require('os');

if (cluster.isMaster) {
  const numCPUs = os.cpus().length;
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
} else {
  // 工作进程启动服务器
  server.listen(3000);
}
```

### 连接池配置

```javascript
const http = require('http');

const agent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 50,
  maxFreeSockets: 10,
  timeout: 60000,
  freeSocketTimeout: 30000,
});
```

---

## 故障排除配置

### 启用详细日志

```javascript
const DEBUG = process.env.DEBUG === 'true';

function log(...args) {
  if (DEBUG) {
    console.log('[DEBUG]', ...args);
  }
}

// 在关键位置使用
log('Protocol detected:', protocol);
log('Target:', host, port);
log('Request headers:', headers);
```

### 添加性能计时

```javascript
function measureTime(name, fn) {
  const start = Date.now();
  const result = fn();
  const duration = Date.now() - start;
  console.log(`[${name}] ${duration}ms`);
  return result;
}

// 使用
const result = measureTime('VLESS request', () => {
  return fetch(targetURL);
});
```

---

## 配置检查清单

- [ ] PASSWORD_SHA224 设置正确（56字符）
- [ ] VLESS_USERS 列表非空
- [ ] 环境变量已加载
- [ ] TLS 证书路径正确（如适用）
- [ ] 防火墙规则允许入站流量
- [ ] DNS 解析正常
- [ ] 日志级别适合环境（生产: info, 开发: debug）
- [ ] 速率限制配置（如需要）
- [ ] CORS 头配置（如需要）
- [ ] 监控告警配置（如需要）

---

## 环境特定配置

### 开发环境

```javascript
const config = {
  DEBUG: true,
  LOG_LEVEL: 'debug',
  RATE_LIMIT: false,
  CORS_ENABLED: true,
};
```

### 测试环境

```javascript
const config = {
  DEBUG: false,
  LOG_LEVEL: 'info',
  RATE_LIMIT: true,
  RATE_LIMIT_WINDOW: 60000,
  RATE_LIMIT_MAX: 1000,
};
```

### 生产环境

```javascript
const config = {
  DEBUG: false,
  LOG_LEVEL: 'warn',
  RATE_LIMIT: true,
  RATE_LIMIT_WINDOW: 60000,
  RATE_LIMIT_MAX: 10000,
  CORS_ENABLED: false,
  TLS_REQUIRED: true,
};
```

---

**最后更新**: 2024 年
**版本**: 1.0
