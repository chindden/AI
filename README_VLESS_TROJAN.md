# VLESS + Trojan 双协议 Snippet

完整的、可直接部署的 VLESS 和 Trojan 双协议支持代码。

## 功能特性

✅ **VLESS 协议支持**
- 支持访问国内外所有网站
- UUID 认证
- 支持 CONNECT 方法
- 自动处理 HTTP/HTTPS

✅ **Trojan 协议支持**
- SHA224 密钥认证
- CONNECT 命令支持
- IPv4、IPv6、域名地址支持
- 二进制协议解析

✅ **自动协议识别**
- 基于请求头和二进制特征自动识别
- VLESS 和 Trojan 无需手动切换
- 简化客户端配置

✅ **国内外网站兼容**
- 正确处理所有地址转换
- 支持国内 HTTP 代理
- 支持国外 HTTPS 代理

## 部署指南

### 1. Cloudflare Workers 部署

#### 步骤 1：创建 Worker
```bash
cd /home/engine/project
npm install -g wrangler
wrangler init my-vless-trojan-worker
```

#### 步骤 2：复制代码
将 `worker.js` 的内容复制到 `src/index.js`

#### 步骤 3：配置凭证
编辑 `worker.js`，修改以下配置：

```javascript
// Configuration
const PASSWORD_SHA224 = 'your_sha224_password_hash_here';
const VLESS_UUID = 'your_uuid_here';
```

获取 SHA224 哈希：
```bash
echo -n "your_password" | sha224sum
```

#### 步骤 4：部署
```bash
wrangler publish
```

### 2. Node.js 部署

对于 Node.js 环境，可以使用 `index.js` 文件。需要配合 Express 或其他框架使用。

## 协议说明

### VLESS 协议

VLESS 是一个轻量级的代理协议。

**请求格式：**
```
VLESS 请求通过 HTTP headers 或 URL 参数传递：
- 目标主机：Host 头或 ?host 参数
- 目标端口：?port 参数（默认 443）
- UUID 认证：通过 headers 验证
```

**示例 URL：**
```
https://worker.example.com/path?host=target.com&port=443
```

### Trojan 协议

Trojan 是基于 TLS 伪装的二进制协议。

**协议结构：**
```
[SHA224_PASSWORD: 56 bytes]
[CRLF: 0x0d 0x0a]
[COMMAND: 1 byte]
  0x01 = CONNECT
  0x02 = UDP_ASSOCIATE (不支持)
  0x03 = UDP_RELAY (不支持)
[ADDRESS_TYPE: 1 byte]
  0x01 = IPv4
  0x03 = Domain Name
  0x04 = IPv6
[ADDRESS: variable length]
  IPv4: 4 bytes
  Domain: 1 byte length + domain bytes
  IPv6: 16 bytes
[PORT: 2 bytes (big-endian)]
[PAYLOAD: variable length]
```

**认证机制：**
- 使用 SHA224 密钥的十六进制表示作为密码字段
- 56 字节的十六进制 SHA224 哈希
- CRLF 分隔符 (0x0d 0x0a)

## 配置示例

### 配置 SHA224 密钥

生成 SHA224 哈希：
```bash
# Linux/Mac
echo -n "mypassword" | sha224sum
# 输出: abc123...def789

# 或使用在线工具
# https://emn178.github.io/online-tools/sha224.html
```

在 `worker.js` 中配置：
```javascript
const PASSWORD_SHA224 = 'abc123...def789'; // 56字符十六进制
```

### VLESS UUID 配置

生成 UUID：
```bash
# Linux
uuidgen | tr '[:upper:]' '[:lower:]'

# Mac
uuidgen
```

在 `worker.js` 中配置：
```javascript
const VLESS_UUID = '550e8400-e29b-41d4-a716-446655440000';
```

## 使用示例

### 使用 VLESS

通过 HTTP CONNECT 方法：
```bash
curl -x http://worker.example.com:80 -H "User-Agent: VLESS" \
  https://example.com
```

### 使用 Trojan

需要使用支持 Trojan 协议的客户端（如 Trojan-Go）。

客户端配置：
```yaml
run_type: client
proxy:
  type: trojan
  server: worker.example.com
  port: 443
  password: 'mypassword'  # 自动转换为 SHA224
  sni: example.com
  skip_cert_verify: false
forwarding:
  proxy: socks5://127.0.0.1:1080
```

## 自动协议识别原理

系统通过以下方式自动识别协议：

1. **HTTP User-Agent**
   - 包含 "VLESS" 字符 → VLESS
   - 其他 → 检查其他特征

2. **HTTP 方法**
   - CONNECT 方法 → 通常为 VLESS/Trojan

3. **请求体二进制特征**（Trojan特有）
   ```
   字节 56-57: 0x0d 0x0a (CRLF)
   字节 58: 有效的命令字节
   字节 59: 有效的地址类型字节
   ```

4. **HTTP Headers**
   - `v-uuid` 头 → VLESS

## 故障排除

### VLESS 连接失败

**问题：** Timeout 或 Connection Refused

**检查清单：**
- [ ] 目标主机可以从 Worker 节点访问
- [ ] 端口配置正确
- [ ] UUID 认证正确
- [ ] 检查防火墙规则

**调试方法：**
```javascript
// 在 worker.js 中添加日志
console.log('Target URL:', targetURL);
console.log('Headers:', filterHeaders(request.headers));
```

### Trojan 认证失败

**问题：** 403 Unauthorized

**检查清单：**
- [ ] SHA224 密钥配置正确
- [ ] 客户端密码与服务器密钥一致
- [ ] 二进制协议格式正确

**调试方法：**
```javascript
// 在 handleTrojan 中添加日志
console.log('Received password hash:', passwordHash);
console.log('Expected password hash:', PASSWORD_SHA224);
```

### 地址类型不支持

**问题：** "Unsupported address type"

**解决方案：**
- 确保客户端使用支持的地址类型
- IPv4、IPv6 和域名都应该支持
- 检查客户端配置

## 性能优化

### 连接复用
```javascript
// Cloudflare Workers 自动处理连接复用
// 无需额外配置
```

### 缓存策略
```javascript
// 目前禁用缓存以确保实时代理
// 如需启用，可在 fetch 响应中添加：
const response = await fetch(...);
response.headers.set('Cache-Control', 'no-cache');
```

## 安全考虑

### 认证机制
- ✅ VLESS: UUID 认证
- ✅ Trojan: SHA224 密钥认证
- ✅ TLS 加密（HTTPS）
- ❌ 不支持明文 HTTP

### 建议
1. 使用强密码（20+ 字符）
2. 定期更换 UUID 和密钥
3. 监控异常流量
4. 启用 Cloudflare DDoS 保护
5. 限制请求速率

## 限制和已知问题

### 不支持
- ❌ UDP 协议（UDP_ASSOCIATE、UDP_RELAY）
- ❌ XHTTP 扩展
- ❌ SS (ShadowSocks) 协议
- ❌ VMess 协议
- ❌ 多层代理

### 已知限制
- Cloudflare Workers 单个请求超时：30 秒
- 请求体最大：100 MB
- 响应体最大：512 MB

## 扩展和修改

### 添加更多 VLESS 用户

编辑 `worker.js`，找到认证部分，添加 UUID：

```javascript
const ALLOWED_UUIDS = [
  '550e8400-e29b-41d4-a716-446655440000',
  'another-uuid-here',
];

function validateVLESS(uuid) {
  return ALLOWED_UUIDS.includes(uuid);
}
```

### 添加请求日志

```javascript
function logRequest(method, host, port, protocol) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${protocol} ${method} ${host}:${port}`);
}
```

## 完整配置检查清单

- [ ] 配置 SHA224 密钥
- [ ] 设置 VLESS UUID
- [ ] 部署到 Cloudflare Workers
- [ ] 测试 VLESS 连接
- [ ] 测试 Trojan 连接
- [ ] 验证国内网站访问
- [ ] 验证国外网站访问
- [ ] 检查日志无错误
- [ ] 启用 DDoS 保护

## 常见问题 (FAQ)

**Q: 支持 XHTTP 吗？**
A: 不支持。此实现仅支持 VLESS 和 Trojan。

**Q: 可以用来翻墙吗？**
A: 这是代理协议实现。具体用途取决于部署者的合法性。请遵守当地法律。

**Q: 性能如何？**
A: Cloudflare Workers 提供全球加速，延迟通常 <100ms。

**Q: 支持流媒体吗？**
A: 支持任何基于 HTTP/HTTPS 的流媒体服务。

**Q: 可以自托管吗？**
A: 代码是通用的，可以部署到任何支持 JavaScript 的平台（Node.js、Deno 等）。

## 版本历史

### v1.0 (当前)
- ✅ VLESS 基础支持
- ✅ Trojan 基础支持
- ✅ 自动协议识别
- ✅ SHA224 认证

## 许可证

MIT License

## 支持和反馈

如有问题或建议，请提交 Issue。

---

**最后更新**: 2024 年
**作者**: AI Code Generator
