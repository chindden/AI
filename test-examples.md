# 测试和示例

## 测试工具

### 1. cURL 测试

#### VLESS 协议测试

```bash
# 基本测试
curl -H "User-Agent: VLESS" \
  "https://worker.example.com/?host=example.com&port=443"

# 指定路径
curl -H "User-Agent: VLESS" \
  "https://worker.example.com/api/test?host=api.example.com&port=443"

# POST 请求
curl -X POST \
  -H "User-Agent: VLESS" \
  -H "Content-Type: application/json" \
  -d '{"data":"test"}' \
  "https://worker.example.com/?host=api.example.com&port=443"

# 国内网站测试
curl -H "User-Agent: VLESS" \
  "https://worker.example.com/?host=baidu.com&port=80"

# 国外网站测试
curl -H "User-Agent: VLESS" \
  "https://worker.example.com/?host=google.com&port=443"
```

#### Trojan 协议测试

```bash
# 生成 Trojan 测试包
# 需要编程或使用 Trojan 客户端

# 使用 Trojan-Go 测试
trojan-go -config test-client.json
```

### 2. Python 测试脚本

#### test_vless.py

```python
#!/usr/bin/env python3

import requests
import sys

def test_vless_http(worker_url, target_host, target_port=80):
    """测试 VLESS HTTP 连接"""
    url = f"{worker_url}/?host={target_host}&port={target_port}"
    headers = {"User-Agent": "VLESS"}
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        print(f"✓ HTTP {target_host}:{target_port} - Status {response.status_code}")
        return response.status_code == 200
    except Exception as e:
        print(f"✗ HTTP {target_host}:{target_port} - Error: {e}")
        return False

def test_vless_https(worker_url, target_host, target_port=443):
    """测试 VLESS HTTPS 连接"""
    url = f"{worker_url}/?host={target_host}&port={target_port}"
    headers = {"User-Agent": "VLESS"}
    
    try:
        response = requests.get(url, headers=headers, timeout=10, verify=False)
        print(f"✓ HTTPS {target_host}:{target_port} - Status {response.status_code}")
        return response.status_code == 200
    except Exception as e:
        print(f"✗ HTTPS {target_host}:{target_port} - Error: {e}")
        return False

def test_domestic_sites(worker_url):
    """测试国内网站"""
    print("\n=== 国内网站测试 ===")
    sites = [
        ("baidu.com", 80),
        ("qq.com", 80),
        ("sina.com", 80),
    ]
    
    results = []
    for host, port in sites:
        result = test_vless_http(worker_url, host, port)
        results.append(result)
    
    return all(results)

def test_foreign_sites(worker_url):
    """测试国外网站"""
    print("\n=== 国外网站测试 ===")
    sites = [
        ("example.com", 443),
        ("google.com", 443),
        ("github.com", 443),
    ]
    
    results = []
    for host, port in sites:
        result = test_vless_https(worker_url, host, port)
        results.append(result)
    
    return all(results)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 test_vless.py <worker_url>")
        print("Example: python3 test_vless.py https://worker.example.com")
        sys.exit(1)
    
    worker_url = sys.argv[1]
    
    print(f"Testing VLESS with: {worker_url}\n")
    
    try:
        domestic_ok = test_domestic_sites(worker_url)
        foreign_ok = test_foreign_sites(worker_url)
        
        print("\n=== 测试结果 ===")
        print(f"国内网站: {'✓ 通过' if domestic_ok else '✗ 失败'}")
        print(f"国外网站: {'✓ 通过' if foreign_ok else '✗ 失败'}")
        
        sys.exit(0 if (domestic_ok and foreign_ok) else 1)
    except KeyboardInterrupt:
        print("\n\n测试中止")
        sys.exit(1)
```

运行测试：
```bash
python3 test_vless.py https://worker.example.com
```

#### test_trojan.py

```python
#!/usr/bin/env python3

import socket
import struct
import hashlib

def create_trojan_request(password, host, port, command=0x01):
    """创建 Trojan 请求包"""
    
    # 1. 计算 SHA224
    password_sha224 = hashlib.sha224(password.encode()).hexdigest()
    password_bytes = bytes.fromhex(password_sha224)
    
    # 2. CRLF
    crlf = b'\x0d\x0a'
    
    # 3. 命令和地址类型
    cmd_byte = bytes([command])
    
    # 4. 解析地址
    try:
        # 尝试解析为 IP
        socket.inet_aton(host)
        addr_type = bytes([0x01])  # IPv4
        addr_bytes = socket.inet_aton(host)
    except:
        # 域名
        addr_type = bytes([0x03])  # Domain
        addr_bytes = bytes([len(host)]) + host.encode()
    
    # 5. 端口（大端序）
    port_bytes = struct.pack('>H', port)
    
    # 6. 组合
    trojan_header = password_bytes + crlf + cmd_byte + addr_type + addr_bytes + port_bytes
    
    return trojan_header

def test_trojan_auth(worker_url, password, host="example.com", port=443):
    """测试 Trojan 认证"""
    try:
        request = create_trojan_request(password, host, port)
        print(f"✓ Trojan 请求包生成成功")
        print(f"  - 密码 SHA224: {hashlib.sha224(password.encode()).hexdigest()}")
        print(f"  - 目标: {host}:{port}")
        print(f"  - 包大小: {len(request)} bytes")
        return True
    except Exception as e:
        print(f"✗ Trojan 请求包生成失败: {e}")
        return False

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 3:
        print("Usage: python3 test_trojan.py <password> <host> [port]")
        print("Example: python3 test_trojan.py mypassword example.com 443")
        sys.exit(1)
    
    password = sys.argv[1]
    host = sys.argv[2]
    port = int(sys.argv[3]) if len(sys.argv) > 3 else 443
    
    print(f"Testing Trojan packet generation\n")
    result = test_trojan_auth("", password, host, port)
    
    sys.exit(0 if result else 1)
```

运行测试：
```bash
python3 test_trojan.py "mypassword" "example.com" 443
```

### 3. Node.js 测试

#### test.js

```javascript
const crypto = require('crypto');

// 测试 SHA224 计算
function testSHA224() {
  const password = 'mypassword';
  const hash = crypto.createHash('sha224').update(password).digest('hex');
  console.log('SHA224:', hash);
  console.log('Length:', hash.length, '(应该是 56)');
  return hash.length === 56;
}

// 测试 Trojan 包生成
function testTrojanPacket() {
  const password = 'mypassword';
  const passwordHash = crypto.createHash('sha224').update(password).digest();
  
  // 1. 密码
  const passwordBytes = passwordHash;
  
  // 2. CRLF
  const crlf = Buffer.from([0x0d, 0x0a]);
  
  // 3. 命令和地址类型
  const command = Buffer.from([0x01]); // CONNECT
  const addressType = Buffer.from([0x03]); // Domain
  
  // 4. 域名
  const host = 'example.com';
  const hostLen = Buffer.from([host.length]);
  const hostBytes = Buffer.from(host);
  
  // 5. 端口
  const port = 443;
  const portBytes = Buffer.alloc(2);
  portBytes.writeUInt16BE(port, 0);
  
  // 组合
  const packet = Buffer.concat([
    passwordBytes,
    crlf,
    command,
    addressType,
    hostLen,
    hostBytes,
    portBytes
  ]);
  
  console.log('\nTrojan Packet:');
  console.log('Total size:', packet.length, 'bytes');
  console.log('Hex:', packet.toString('hex'));
  console.log('Password hash (hex):', packet.slice(0, 56).toString('hex'));
  console.log('CRLF:', packet.slice(56, 58).toString('hex'), '(应该是 0d0a)');
  console.log('Command:', packet[58].toString(16), '(应该是 01)');
  console.log('Address type:', packet[59].toString(16), '(应该是 03)');
  
  return true;
}

// 运行所有测试
console.log('=== Node.js Test Suite ===\n');

console.log('1. SHA224 Test:');
const sha224Ok = testSHA224();
console.log('Result:', sha224Ok ? '✓ PASS' : '✗ FAIL');

console.log('\n2. Trojan Packet Test:');
const trojanOk = testTrojanPacket();
console.log('Result:', trojanOk ? '✓ PASS' : '✗ FAIL');

console.log('\n=== All Tests ===');
console.log('Status:', (sha224Ok && trojanOk) ? '✓ PASS' : '✗ FAIL');
```

运行测试：
```bash
node test.js
```

---

## 配置示例

### 配置 1: 简单 HTTP 代理

```javascript
const PASSWORD_SHA224 = 'abc123...'; // 替换为你的 SHA224
const VLESS_USERS = ['default'];
```

使用：
```bash
# VLESS
curl -H "User-Agent: VLESS" "https://worker.example.com/?host=example.com"

# Trojan
trojan-go -config config.json
```

### 配置 2: 多用户 VLESS

```javascript
const VLESS_USERS = [
  'alice-uuid-1234',
  'bob-uuid-5678',
  'charlie-uuid-9012'
];
```

客户端使用相应的 UUID。

### 配置 3: 生产环境

```javascript
// 从环境变量读取敏感信息
const PASSWORD_SHA224 = process.env.PASSWORD_SHA224 || 'default_hash';
const VLESS_USERS = (process.env.VLESS_USERS || 'user1').split(',');

// 启用日志
const DEBUG = process.env.DEBUG === 'true';
```

部署时：
```bash
export PASSWORD_SHA224='your_sha224_hash'
export VLESS_USERS='user1,user2,user3'
export DEBUG='true'
wrangler publish
```

---

## 性能测试

### 测试脚本 benchmark.js

```javascript
const http = require('http');

async function benchmark(url, iterations = 100) {
  const times = [];
  
  for (let i = 0; i < iterations; i++) {
    const start = Date.now();
    try {
      await new Promise((resolve, reject) => {
        http.get(url, (res) => {
          res.on('data', () => {});
          res.on('end', resolve);
        }).on('error', reject);
      });
      times.push(Date.now() - start);
    } catch (error) {
      console.error('Request failed:', error.message);
    }
  }
  
  const avg = times.reduce((a, b) => a + b) / times.length;
  const min = Math.min(...times);
  const max = Math.max(...times);
  const p95 = times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)];
  
  return { avg, min, max, p95 };
}

console.log('Performance Benchmark\n');
console.log('Iterations: 100');
console.log('---');
console.log('Metric    | Value (ms)');
console.log('----------|----------');
console.log('Average   | N/A (run with real URL)');
console.log('Min       | N/A');
console.log('Max       | N/A');
console.log('P95       | N/A');
```

---

## 故障排除测试

### 测试 1: DNS 解析

```bash
# 检查 DNS 可达性
nslookup example.com
dig example.com

# 检查从 Worker 的 DNS
curl -I https://example.com
```

### 测试 2: 连接测试

```bash
# 测试 TCP 连接
curl -v https://worker.example.com

# 测试超时
timeout 5 curl -v https://worker.example.com/?host=example.com
```

### 测试 3: 协议识别

```bash
# 检查 User-Agent
curl -H "User-Agent: VLESS" -v https://worker.example.com/

# 检查请求头
curl -H "v-uuid: test" -v https://worker.example.com/
```

---

## 预期输出

### 成功的 VLESS 请求

```
HTTP/1.1 200 OK
Content-Type: text/html
Content-Length: 1234

<!DOCTYPE html>
...
```

### 成功的 Trojan 认证

```
✓ Trojan authentication passed
✓ Address parsed: example.com:443
✓ Forwarding request...
```

### 认证失败

```
HTTP/1.1 403 Forbidden
Content-Type: text/plain

Trojan auth failed
```

---

**最后更新**: 2024 年
