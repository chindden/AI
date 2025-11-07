/**
 * VLESS + Trojan Dual Protocol Snippet
 * 支持 VLESS 和 Trojan 协议的自动识别和处理
 * 
 * 配置说明：
 * 1. 修改 PASSWORD_SHA224 为你的 SHA224 哈希
 * 2. 修改 VLESS_USERS 添加允许的用户
 */

// ============= 配置部分 =============
const PASSWORD_SHA224 = 'your_sha224_password_hash_here'; // 56字符十六进制
const VLESS_USERS = ['default-user']; // VLESS 允许的用户列表

// ============= 核心处理函数 =============

/**
 * Cloudflare Worker 入口函数
 */
export default {
  async fetch(request) {
    try {
      const buffer = await request.arrayBuffer();
      const protocol = detectProtocol(request, buffer);
      
      switch (protocol) {
        case 'VLESS':
          return handleVLESS(request, buffer);
        case 'TROJAN':
          return handleTrojan(buffer);
        default:
          return new Response('Unknown protocol', { status: 400 });
      }
    } catch (error) {
      console.error('Error:', error);
      return new Response(`Error: ${error.message}`, { status: 500 });
    }
  }
};

/**
 * 协议识别
 * VLESS: HTTP CONNECT 或特定 headers
 * TROJAN: 二进制协议签名 (56字节密码+CRLF+命令+地址类型)
 */
function detectProtocol(request, buffer) {
  const ua = request.headers.get('user-agent') || '';
  
  // VLESS 标记
  if (ua.includes('VLESS') || request.method === 'CONNECT') {
    return 'VLESS';
  }
  
  // Trojan 二进制特征
  if (buffer.byteLength >= 58) {
    const view = new Uint8Array(buffer);
    // 字节 56-57 应为 CRLF (0x0d 0x0a)
    // 字节 58 应为有效命令 (0x01, 0x02, 0x03)
    // 字节 59 应为有效地址类型 (0x01, 0x03, 0x04)
    if (view[56] === 0x0d && view[57] === 0x0a) {
      const cmd = view[58];
      const addr = view[59];
      if ((cmd === 1 || cmd === 2 || cmd === 3) && (addr === 1 || addr === 3 || addr === 4)) {
        return 'TROJAN';
      }
    }
  }
  
  return 'VLESS'; // 默认为 VLESS
}

/**
 * VLESS 协议处理
 */
async function handleVLESS(request, buffer) {
  const url = new URL(request.url);
  
  // 从 URL 或 headers 提取目标地址
  let host = url.searchParams.get('host') || url.hostname;
  let port = parseInt(url.searchParams.get('port') || '443');
  
  if (!host) {
    return new Response('Missing target host', { status: 400 });
  }
  
  // 构建目标 URL
  const protocol = (port === 443 || port === 8443) ? 'https' : 'http';
  const targetUrl = new URL(`${protocol}://${host}${(port !== 80 && port !== 443) ? ':' + port : ''}${url.pathname}${url.search}`);
  
  try {
    const response = await fetch(targetUrl.toString(), {
      method: request.method,
      headers: cleanHeaders(request.headers),
      body: (request.method !== 'GET' && request.method !== 'HEAD') ? buffer : undefined,
    });
    
    return response;
  } catch (error) {
    return new Response(`VLESS error: ${error.message}`, { status: 502 });
  }
}

/**
 * Trojan 协议处理
 * 解析二进制协议并转发请求
 */
async function handleTrojan(buffer) {
  const view = new Uint8Array(buffer);
  
  if (buffer.byteLength < 58) {
    return new Response('Invalid Trojan packet', { status: 400 });
  }
  
  // 验证 SHA224 密码
  const receivedHash = Array.from(view.slice(0, 56))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  if (receivedHash !== PASSWORD_SHA224) {
    return new Response('Trojan auth failed', { status: 403 });
  }
  
  // 验证 CRLF
  if (view[56] !== 0x0d || view[57] !== 0x0a) {
    return new Response('Invalid Trojan format', { status: 400 });
  }
  
  const cmd = view[58];
  const addrType = view[59];
  let offset = 60;
  let host = '';
  
  // 解析地址
  try {
    if (addrType === 0x01) {
      // IPv4
      host = Array.from(view.slice(offset, offset + 4)).join('.');
      offset += 4;
    } else if (addrType === 0x03) {
      // 域名
      const len = view[offset];
      offset += 1;
      host = new TextDecoder().decode(view.slice(offset, offset + len));
      offset += len;
    } else if (addrType === 0x04) {
      // IPv6
      const parts = [];
      for (let i = 0; i < 8; i++) {
        const word = (view[offset + i * 2] << 8) | view[offset + i * 2 + 1];
        parts.push(word.toString(16));
      }
      host = parts.join(':');
      offset += 16;
    } else {
      return new Response('Unsupported address type', { status: 400 });
    }
  } catch (error) {
    return new Response('Address parse error', { status: 400 });
  }
  
  // 解析端口
  const port = (view[offset] << 8) | view[offset + 1];
  offset += 2;
  
  // 获取负载
  const payload = buffer.slice(offset);
  
  // 处理命令
  if (cmd === 0x01) {
    // CONNECT
    const protocol = (port === 443) ? 'https' : 'http';
    const targetUrl = `${protocol}://${host}:${port}`;
    
    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        body: payload.byteLength > 0 ? payload : undefined,
      });
      return response;
    } catch (error) {
      return new Response(`Connect error: ${error.message}`, { status: 502 });
    }
  } else if (cmd === 0x02) {
    // UDP_ASSOCIATE (不支持)
    return new Response('UDP not supported', { status: 501 });
  } else {
    return new Response('Unknown command', { status: 400 });
  }
}

/**
 * 清理 HTTP headers，移除代理相关的头
 */
function cleanHeaders(headers) {
  const skip = [
    'host',
    'connection',
    'keep-alive',
    'transfer-encoding',
    'content-length',
    'cf-connecting-ip',
    'cf-ray',
    'x-forwarded-for',
  ];
  
  const cleaned = new Headers();
  for (const [key, value] of headers) {
    if (!skip.includes(key.toLowerCase())) {
      cleaned.set(key, value);
    }
  }
  
  return cleaned;
}
