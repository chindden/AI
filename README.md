# VLESS + Trojan 双协议 Snippet

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square)](https://github.com/prettier/prettier)

一个支持 **VLESS** 和 **Trojan** 双协议的完整 Snippet 实现，具有自动协议识别和 SHA224 认证功能。

[快速开始](#快速开始) • [部署指南](#部署方式) • [文档](#文档) • [测试](#测试) • [FAQ](#常见问题)

</div>

---

## ✨ 功能特性

### 核心功能

- ✅ **VLESS 协议支持** - 轻量级代理协议
- ✅ **Trojan 协议支持** - 基于 TLS 的二进制协议
- ✅ **自动协议识别** - 无需手动切换
- ✅ **SHA224 认证** - Trojan 协议认证
- ✅ **国内外网站兼容** - 支持所有网站正常访问

### 协议特性

| 特性 | VLESS | Trojan |
|------|-------|--------|
| 认证 | UUID | SHA224 |
| 传输 | HTTP/HTTPS | TCP |
| 地址类型 | IPv4/IPv6/Domain | IPv4/IPv6/Domain |
| UDP | ❌ | ❌* |
| 伪装 | ❌ | TLS |

*UDP 支持不在此实现范围内

### 部署方式

| 平台 | 难度 | 推荐 |
|------|------|------|
| Cloudflare Workers | 简单 | ✅ |
| Node.js + Express | 中等 | ✅ |
| Docker | 中等 | ✅ |
| 其他 (自托管) | 高 | ✅ |

---

## 🚀 快速开始

### 最简单的方式：Cloudflare Workers

#### 1. 准备工作

```bash
# 安装 Wrangler CLI
npm install -g wrangler

# 登录 Cloudflare
wrangler login
```

#### 2. 部署

```bash
# 创建新项目
wrangler init my-vless-trojan-worker
cd my-vless-trojan-worker

# 复制代码
cp snippet.js src/index.js
```

#### 3. 配置

编辑 `src/index.js`，修改：

```javascript
// 生成 SHA224: echo -n "password" | sha224sum
const PASSWORD_SHA224 = 'your_sha224_hash_here'; // 替换为你的
const VLESS_USERS = ['default-user'];
```

#### 4. 部署到 Cloudflare

```bash
wrangler publish
```

✅ 完成！你的 Worker URL 类似：`https://worker-name.your-domain.workers.dev`

### 快速验证

```bash
# 测试 VLESS
curl -H "User-Agent: VLESS" \
  "https://your-worker.workers.dev/?host=example.com&port=443"

# 应该返回 example.com 的内容
```

---

## 📋 文件结构

```
.
├── snippet.js                      # 完整实现 (推荐使用)
├── worker.js                       # 详细版本
├── index.js                        # Node.js 版本
├── wrangler.toml                   # Cloudflare Workers 配置
├── README.md                       # 本文件
├── README_VLESS_TROJAN.md         # 详细功能文档
├── DEPLOYMENT_GUIDE.md            # 部署指南
├── CONFIGURATION_REFERENCE.md     # 配置参考
├── test-examples.md               # 测试示例
└── .gitignore                     # Git 忽略文件
```

---

## 📖 文档

### 核心文档

| 文档 | 说明 |
|------|------|
| [README_VLESS_TROJAN.md](./README_VLESS_TROJAN.md) | 详细功能说明和使用指南 |
| [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) | 所有部署方案详细步骤 |
| [CONFIGURATION_REFERENCE.md](./CONFIGURATION_REFERENCE.md) | 完整配置参考 |
| [test-examples.md](./test-examples.md) | 测试用例和示例 |

### 快速链接

- **部署 Cloudflare Workers**: [→ 步骤](#快速开始)
- **部署 Node.js**: [→ 部署指南](./DEPLOYMENT_GUIDE.md#方案-2-nodejs--express-vps)
- **Docker 部署**: [→ 部署指南](./DEPLOYMENT_GUIDE.md#方案-3-docker-部署)
- **配置说明**: [→ 配置参考](./CONFIGURATION_REFERENCE.md)
- **故障排除**: [→ 部署指南](./DEPLOYMENT_GUIDE.md#故障排除)

---

## 🧪 测试

### 测试工具

三种协议（VLESS、Trojan）包含完整的测试脚本：

```bash
# Python 测试 VLESS
python3 test_vless.py https://your-worker.workers.dev

# Python 测试 Trojan 包生成
python3 test_trojan.py "password" "example.com" 443

# Node.js 完整测试
node test.js
```

详见 [test-examples.md](./test-examples.md)

### 快速验证

```bash
# 国内网站 (VLESS)
curl -H "User-Agent: VLESS" \
  "https://your-worker.workers.dev/?host=baidu.com&port=80"

# 国外网站 (VLESS)
curl -H "User-Agent: VLESS" \
  "https://your-worker.workers.dev/?host=example.com&port=443"
```

---

## 🔧 配置

### 基础配置

只需修改两个值（在 `snippet.js` 中）：

```javascript
// 1. Trojan 认证密钥 (SHA224)
const PASSWORD_SHA224 = 'abc123...'; // 56字符十六进制

// 2. VLESS 用户列表
const VLESS_USERS = ['user1', 'user2'];
```

### 获取 SHA224

```bash
# Linux/Mac
echo -n "your_password" | sha224sum

# 或在线
# https://emn178.github.io/online-tools/sha224.html
```

### 更多配置选项

参见 [CONFIGURATION_REFERENCE.md](./CONFIGURATION_REFERENCE.md)

---

## 📊 性能

### Cloudflare Workers

- ⚡ **延迟**: <100ms (全球加速)
- 🌍 **覆盖**: 200+ 国家
- 📈 **吞吐**: 无限制

### Node.js VPS

- ⚡ **延迟**: 10-50ms (取决于服务器位置)
- 🌍 **覆盖**: 取决于 VPS 位置
- 📈 **吞吐**: 取决于服务器配置

参见 [性能测试](./test-examples.md#性能测试)

---

## 🔐 安全

### 认证机制

- **VLESS**: UUID 认证
- **Trojan**: SHA224 密钥认证

### 最佳实践

✅ 使用强密码（20+ 字符）
✅ 定期更换凭证
✅ 启用 HTTPS/TLS
✅ 使用 Cloudflare DDoS 保护
✅ 监控异常流量

详见 [安全考虑](./README_VLESS_TROJAN.md#安全考虑)

---

## 🌐 协议说明

### VLESS 协议

轻量级代理协议，基于 HTTP。

```bash
# 请求格式
https://proxy.example.com/?host=target.com&port=443

# Headers
User-Agent: VLESS
```

**支持**:
- ✅ 国内外网站
- ✅ HTTP/HTTPS
- ✅ 所有标准端口

### Trojan 协议

基于 TLS 的二进制协议。

```
协议结构:
[SHA224_PASSWORD: 56 bytes]
[CRLF: 0x0d 0x0a]
[COMMAND: 1 byte]
[ADDRESS_TYPE: 1 byte]
[ADDRESS: variable]
[PORT: 2 bytes]
[PAYLOAD: variable]
```

**支持**:
- ✅ TCP CONNECT
- ✅ IPv4/IPv6/Domain
- ✅ 所有标准端口

详见 [协议说明](./README_VLESS_TROJAN.md#协议说明)

---

## 📋 需求

### 最低要求

- Node.js 14+ (用于开发/测试)
- npm 或 yarn
- Cloudflare 账户 (用于 Workers 部署) 或 VPS

### 推荐配置

- Node.js 16+
- 2GB RAM (Node.js 部署)
- 不限流量的 VPS

---

## 🚢 部署

### 部署方式对比

```
┌─────────────────────┬──────────┬────────┬────────┐
│ 方式                │ 难度     │ 成本   │ 速度   │
├─────────────────────┼──────────┼────────┼────────┤
│ Cloudflare Workers  │ 简单 ⭐  │ 免费   │ 极快   │
│ Node.js + Express   │ 中等 ⭐⭐│ ¥10/月 │ 快     │
│ Docker              │ 中等 ⭐⭐│ ¥10/月 │ 快     │
└─────────────────────┴──────────┴────────┴────────┘
```

**快速开始推荐**: Cloudflare Workers (无需自己的服务器)

### 一步一步部署

1. **选择部署方式** → [部署指南](./DEPLOYMENT_GUIDE.md)
2. **按步骤操作** → 完整的分步说明
3. **配置凭证** → [配置参考](./CONFIGURATION_REFERENCE.md)
4. **测试** → [测试示例](./test-examples.md)
5. **监控** → 启用日志和监控

---

## ❓ 常见问题

### Q: 支持 XHTTP 吗？

**A:** 不支持。此实现仅支持 VLESS 和 Trojan 协议。

### Q: 可以用来翻墙吗？

**A:** 这是代理协议实现。具体用途取决于部署者的合法性。请遵守当地法律。

### Q: 性能如何？

**A:** 
- Cloudflare Workers: <100ms 延迟，全球加速
- Node.js VPS: 10-50ms 延迟

### Q: 支持 UDP 吗？

**A:** 目前不支持 UDP。只支持 TCP。

### Q: 支持多个用户吗？

**A:** 支持。修改 `VLESS_USERS` 数组添加多个用户。

### Q: 如何更新密码？

**A:** 修改 `PASSWORD_SHA224`，重新部署。需要客户端也更新密码。

### Q: 国内网站可以访问吗？

**A:** 支持。VLESS 和 Trojan 都支持国内和国外网站。

更多问题参见 [FAQ](./README_VLESS_TROJAN.md#常见问题-faq)

---

## 🐛 故障排除

### 连接超时

```bash
# 检查代理可达性
curl -v https://your-worker.workers.dev

# 检查目标可达性
curl -I https://example.com
```

参见 [故障排除指南](./DEPLOYMENT_GUIDE.md#故障排除)

### 认证失败

检查：
- [ ] SHA224 密钥是否正确
- [ ] 客户端密码是否匹配
- [ ] 二进制格式是否正确

### 性能问题

- ✅ 使用最近的服务器
- ✅ 启用 TCP Fast Open
- ✅ 检查网络连接

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

### 开发流程

```bash
# 克隆仓库
git clone https://github.com/your-repo/vless-trojan.git
cd vless-trojan

# 安装依赖
npm install

# 运行测试
npm test

# 部署测试
npm run deploy:staging
```

---

## 📄 许可证

MIT License - 详见 [LICENSE](./LICENSE) 文件

---

## 📞 支持

- 📖 [完整文档](./README_VLESS_TROJAN.md)
- 🚀 [部署指南](./DEPLOYMENT_GUIDE.md)
- 🔧 [配置参考](./CONFIGURATION_REFERENCE.md)
- 🧪 [测试示例](./test-examples.md)

---

## 版本历史

### v1.0 (当前)

- ✅ VLESS 基础支持
- ✅ Trojan 基础支持
- ✅ 自动协议识别
- ✅ SHA224 认证
- ✅ 完整文档
- ✅ 部署工具

---

<div align="center">

**[⬆ 返回顶部](#vless--trojan-双协议-snippet)**

如有帮助，请给个 Star ⭐

</div>
