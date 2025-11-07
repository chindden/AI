# 快速开始指南

## 5 分钟快速部署到 Cloudflare Workers

### 第1步：准备工作 (1分钟)

```bash
# 安装 Wrangler
npm install -g wrangler

# 登录 Cloudflare
wrangler login
```

### 第2步：创建项目 (1分钟)

```bash
wrangler init vless-trojan-worker
cd vless-trojan-worker
```

### 第3步：复制代码 (1分钟)

将 `snippet.js` 的内容复制到 `src/index.js`

### 第4步：配置 (1分钟)

编辑 `src/index.js` 的前 12 行：

```javascript
// 获取 SHA224
// Linux/Mac: echo -n "mypassword" | sha224sum
// 结果: abc123def456...

const PASSWORD_SHA224 = 'abc123def456...'; // 替换为你的 SHA224
const VLESS_USERS = ['default-user'];
```

### 第5步：部署 (1分钟)

```bash
wrangler publish
```

✅ 完成！URL 类似：`https://vless-trojan-worker.your-account.workers.dev`

---

## 测试

```bash
# 测试 VLESS
curl -H "User-Agent: VLESS" \
  "https://vless-trojan-worker.your-account.workers.dev/?host=example.com&port=443"
```

---

## 常用命令

```bash
# 查看日志
wrangler tail

# 本地测试
wrangler dev

# 重新部署
wrangler publish

# 查看账户信息
wrangler whoami
```

---

## 获取 SHA224 密钥

### 方法 1: Linux/Mac (推荐)

```bash
echo -n "your_password" | sha224sum
```

### 方法 2: Node.js

```bash
node -e "console.log(require('crypto').createHash('sha224').update('your_password').digest('hex'))"
```

### 方法 3: 在线工具

访问 https://emn178.github.io/online-tools/sha224.html

### 方法 4: Python

```bash
python3 -c "import hashlib; print(hashlib.sha224(b'your_password').hexdigest())"
```

---

## 生成 UUID

```bash
# Linux
uuidgen | tr '[:upper:]' '[:lower:]'

# Node.js
node -e "console.log(require('crypto').randomUUID())"

# 使用包中的命令
npm run generate-uuid
```

---

## 配置多个用户

编辑 `src/index.js`:

```javascript
const VLESS_USERS = [
  'user1-uuid',
  'user2-uuid',
  'user3-uuid'
];
```

---

## 配置 Trojan 客户端

### Trojan-Go

```json
{
  "run_type": "client",
  "local_addr": "127.0.0.1",
  "local_port": 1080,
  "remote_addr": "your-worker.workers.dev",
  "remote_port": 443,
  "password": [
    "mypassword"
  ],
  "ssl": {
    "sni": "your-worker.workers.dev",
    "verify": true
  }
}
```

---

## 故障排除

### 部署失败

```bash
# 检查账号
wrangler whoami

# 重新登录
wrangler login

# 查看错误日志
wrangler tail --format json
```

### 连接失败

```bash
# 测试 Worker 可达性
curl -v https://your-worker.workers.dev

# 测试目标主机
curl -v https://example.com
```

### 验证 SHA224

```bash
# 查看配置的 SHA224
grep -n "PASSWORD_SHA224" src/index.js

# 重新生成验证
echo -n "your_password" | sha224sum
```

---

## 下一步

- 📖 详细文档: [README.md](./README.md)
- 🚀 部署指南: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- 🔧 配置参考: [CONFIGURATION_REFERENCE.md](./CONFIGURATION_REFERENCE.md)
- 🧪 测试示例: [test-examples.md](./test-examples.md)

---

## 需要帮助？

1. 检查 [README.md](./README.md) 中的常见问题
2. 查看 [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) 中的故障排除
3. 查看日志: `wrangler tail`

---

祝你使用愉快！🚀
