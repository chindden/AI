/**
 * VLESS + Trojan Dual Protocol Snippet
 * 
 * Supports both VLESS and Trojan protocols with automatic detection.
 * Trojan uses SHA224 password authentication.
 * 
 * Features:
 * - Automatic protocol detection
 * - VLESS support for accessing any website
 * - Trojan support with SHA224 authentication
 * - Works with both domestic (CN) and international websites
 */

// Configuration
const PASSWORD_SHA224 = 'your_sha224_password_hash_here';
const VLESS_UUID = 'your_uuid_here';

/**
 * Main request handler
 */
export default {
  async fetch(request, env, ctx) {
    try {
      const method = request.method;
      const url = new URL(request.url);
      
      // Clone request to read body multiple times if needed
      const clonedRequest = request.clone();
      const body = await clonedRequest.arrayBuffer();
      
      // Detect protocol
      const protocol = detectProtocol(request.headers, body);
      
      if (protocol === 'VLESS') {
        return await handleVLESS(request, body, env);
      } else if (protocol === 'TROJAN') {
        return await handleTrojan(request, body, env);
      }
      
      // Fallback for non-protocol requests (regular HTTP)
      return handleHTTP(request);
    } catch (error) {
      console.error('Error:', error);
      return new Response('Error processing request', { status: 500 });
    }
  }
};

/**
 * Protocol detection logic
 * - VLESS: Uses special headers or URL schemes
 * - Trojan: Binary protocol with specific signature
 */
function detectProtocol(headers, body) {
  const userAgent = headers.get('user-agent') || '';
  
  // Check for VLESS indicators
  if (userAgent.includes('VLESS') || headers.has('v-uuid')) {
    return 'VLESS';
  }
  
  // Check for Trojan binary protocol signature
  if (body && body.byteLength >= 58) {
    const view = new Uint8Array(body);
    
    // Trojan protocol: [password_sha224][CRLF][command][address_type]...
    // Check if bytes 56-57 are CRLF (0x0d 0x0a)
    if (view[56] === 0x0d && view[57] === 0x0a) {
      const cmd = view[58];
      const addrType = view[59];
      
      // Valid Trojan command and address type
      if ((cmd === 0x01 || cmd === 0x02 || cmd === 0x03) &&
          (addrType === 0x01 || addrType === 0x03 || addrType === 0x04)) {
        return 'TROJAN';
      }
    }
  }
  
  // Check for CONNECT method (common proxy method)
  if (method === 'CONNECT') {
    return 'VLESS'; // Treat CONNECT as VLESS
  }
  
  return 'HTTP'; // Default to regular HTTP
}

/**
 * Handle VLESS protocol
 */
async function handleVLESS(request, body, env) {
  try {
    const url = new URL(request.url);
    
    // Extract target from headers or URL
    const targetHost = url.hostname || url.searchParams.get('host');
    const targetPort = url.port || url.searchParams.get('port') || '443';
    const targetPath = url.pathname + url.search;
    
    if (!targetHost) {
      return new Response('Invalid VLESS request: missing host', { status: 400 });
    }
    
    // Determine protocol
    const protocol = targetPort === '443' || targetPort === '8443' ? 'https' : 'http';
    const targetURL = `${protocol}://${targetHost}${targetPort !== '80' && targetPort !== '443' ? ':' + targetPort : ''}${targetPath}`;
    
    // Forward request to target
    const response = await fetch(targetURL, {
      method: request.method,
      headers: filterHeaders(request.headers),
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : body,
      redirect: 'follow'
    });
    
    return response;
  } catch (error) {
    console.error('VLESS error:', error);
    return new Response('VLESS error: ' + error.message, { status: 500 });
  }
}

/**
 * Handle Trojan protocol with SHA224 authentication
 * 
 * Protocol structure:
 * [SHA224_PASSWORD: 56 bytes][CRLF: 2 bytes][COMMAND: 1 byte][ADDRESS_TYPE: 1 byte]
 * [ADDRESS: variable][PORT: 2 bytes][PAYLOAD: variable]
 */
async function handleTrojan(request, body, env) {
  try {
    if (!body || body.byteLength < 58) {
      return new Response('Invalid Trojan payload', { status: 400 });
    }
    
    const buffer = new Uint8Array(body);
    
    // Verify SHA224 password (first 56 bytes as hex)
    const passwordHash = Array.from(buffer.slice(0, 56))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    if (passwordHash !== PASSWORD_SHA224) {
      return new Response('Trojan authentication failed', { status: 403 });
    }
    
    // Verify CRLF at bytes 56-57
    if (buffer[56] !== 0x0d || buffer[57] !== 0x0a) {
      return new Response('Invalid Trojan format', { status: 400 });
    }
    
    const command = buffer[58];
    const addressType = buffer[59];
    let offset = 60;
    let address = '';
    let addressLength = 0;
    
    // Parse address
    switch (addressType) {
      case 0x01: // IPv4
        addressLength = 4;
        address = Array.from(buffer.slice(offset, offset + 4)).join('.');
        offset += 4;
        break;
        
      case 0x03: // Domain name
        addressLength = buffer[offset];
        offset += 1;
        address = new TextDecoder().decode(buffer.slice(offset, offset + addressLength));
        offset += addressLength;
        break;
        
      case 0x04: // IPv6
        addressLength = 16;
        const ipv6 = [];
        for (let i = 0; i < 8; i++) {
          const word = (buffer[offset + i * 2] << 8) | buffer[offset + i * 2 + 1];
          ipv6.push(word.toString(16));
        }
        address = ipv6.join(':');
        offset += 16;
        break;
        
      default:
        return new Response('Unsupported address type', { status: 400 });
    }
    
    // Parse port (big-endian)
    const port = (buffer[offset] << 8) | buffer[offset + 1];
    offset += 2;
    
    // Get payload
    const payload = body.slice(offset);
    
    // Execute command
    if (command === 0x01) {
      // CONNECT command
      const protocol = port === 443 ? 'https' : 'http';
      const targetURL = `${protocol}://${address}:${port}`;
      
      const response = await fetch(targetURL, {
        method: request.method,
        headers: filterHeaders(request.headers),
        body: payload.byteLength > 0 ? payload : undefined,
        redirect: 'follow'
      });
      
      return response;
    } else if (command === 0x02) {
      // UDP_ASSOCIATE - not supported
      return new Response('UDP not supported', { status: 501 });
    } else {
      return new Response('Unknown command', { status: 400 });
    }
  } catch (error) {
    console.error('Trojan error:', error);
    return new Response('Trojan error: ' + error.message, { status: 500 });
  }
}

/**
 * Handle regular HTTP requests
 */
function handleHTTP(request) {
  return new Response('OK', { status: 200 });
}

/**
 * Filter out proxy-specific headers
 */
function filterHeaders(headers) {
  const filtered = new Headers();
  const skipHeaders = [
    'host',
    'connection',
    'content-length',
    'transfer-encoding',
    'cf-connecting-ip',
    'cf-visitor',
    'x-forwarded-for',
  ];
  
  for (const [key, value] of headers) {
    if (!skipHeaders.includes(key.toLowerCase())) {
      filtered.set(key, value);
    }
  }
  
  return filtered;
}
