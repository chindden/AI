// VLESS + Trojan Protocol Handler with Auto-Detection
// Supports both protocols with SHA224 authentication for Trojan

import crypto from 'crypto';

// Configuration
const passWordSha224 = 'your-sha224-password-here';
const allowedVLESSUsers = ['user1', 'user2']; // Add authorized VLESS users

/**
 * Main entry point for handling requests
 */
export default {
  async fetch(request, env, ctx) {
    try {
      // Parse request
      const method = request.method;
      const url = new URL(request.url);
      const headers = request.headers;
      
      // Get request body if POST
      let body = null;
      if (method === 'POST' || method === 'PUT') {
        body = await request.arrayBuffer();
      }

      // Detect protocol
      const protocol = detectProtocol(headers, body);

      if (protocol === 'VLESS') {
        return await handleVLESS(request, body, headers, env);
      } else if (protocol === 'TROJAN') {
        return await handleTrojan(request, body, headers, env);
      } else {
        return new Response('Protocol not detected', { status: 400 });
      }
    } catch (error) {
      console.error('Error:', error);
      return new Response('Internal Server Error', { status: 500 });
    }
  }
};

/**
 * Detect protocol from request headers and body
 * VLESS: X-Real-IP or VLESS-specific headers
 * TROJAN: Trojan handshake protocol (first bytes contain command)
 */
function detectProtocol(headers, body) {
  // Check for VLESS indicators
  if (headers.has('x-vless-user') || headers.has('x-forwarded-for')) {
    return 'VLESS';
  }

  // Check for Trojan protocol signature in body
  if (body && body.byteLength >= 16) {
    // Trojan protocol starts with command byte
    // 0x01 = CONNECT, 0x02 = UDP_ASSOCIATE, 0x03 = UDP_RELAY
    const view = new Uint8Array(body);
    const firstByte = view[0];
    
    // Trojan command bytes
    if (firstByte === 0x01 || firstByte === 0x02 || firstByte === 0x03) {
      return 'TROJAN';
    }
  }

  // Default detection based on body content
  if (body && body.byteLength > 0) {
    const view = new Uint8Array(body);
    // Trojan protocol detection
    if (view[0] === 0x01 || view[0] === 0x02 || view[0] === 0x03) {
      return 'TROJAN';
    }
  }

  // Try VLESS first as fallback
  return 'VLESS';
}

/**
 * Handle VLESS protocol requests
 */
async function handleVLESS(request, body, headers, env) {
  try {
    // Extract VLESS user from headers or query
    const vlessUser = headers.get('x-vless-user') || 
                     new URL(request.url).searchParams.get('user');

    if (!vlessUser || !isValidVLESSUser(vlessUser)) {
      return new Response('Unauthorized VLESS user', { status: 403 });
    }

    // Parse VLESS command
    const url = new URL(request.url);
    const targetHost = url.searchParams.get('host') || headers.get('x-vless-host');
    const targetPort = parseInt(url.searchParams.get('port') || headers.get('x-vless-port') || '443');
    
    if (!targetHost) {
      return new Response('Missing target host', { status: 400 });
    }

    // Fetch from target
    const targetURL = `${url.protocol === 'https:' ? 'https' : 'http'}://${targetHost}${targetPort !== 443 && targetPort !== 80 ? ':' + targetPort : ''}${url.pathname}${url.search}`;
    
    const response = await fetch(targetURL, {
      method: request.method,
      headers: stripProxyHeaders(headers),
      body: body,
    });

    return response;
  } catch (error) {
    console.error('VLESS error:', error);
    return new Response('VLESS processing error', { status: 500 });
  }
}

/**
 * Handle Trojan protocol requests with SHA224 authentication
 */
async function handleTrojan(request, body, headers, env) {
  try {
    if (!body || body.byteLength < 16) {
      return new Response('Invalid Trojan request', { status: 400 });
    }

    const view = new Uint8Array(body);
    
    // Parse Trojan protocol
    // Format: [password_sha224: 56 bytes][CRLF: 2 bytes][command: 1 byte][address_type: 1 byte][address][port: 2 bytes][payload]
    
    // Extract and verify password SHA224
    const passwordHash = Buffer.from(view.slice(0, 56)).toString('hex');
    
    if (passwordHash !== passWordSha224) {
      return new Response('Trojan authentication failed', { status: 403 });
    }

    // Check CRLF
    if (view[56] !== 0x0d || view[57] !== 0x0a) {
      return new Response('Invalid Trojan format', { status: 400 });
    }

    const command = view[58];
    const addressType = view[59];
    
    let addressLength = 0;
    let address = '';
    let offset = 60;

    // Parse address based on type
    if (addressType === 0x01) {
      // IPv4
      addressLength = 4;
      address = Array.from(view.slice(offset, offset + 4)).join('.');
      offset += 4;
    } else if (addressType === 0x03) {
      // Domain name
      addressLength = view[offset];
      offset += 1;
      address = Buffer.from(view.slice(offset, offset + addressLength)).toString('utf-8');
      offset += addressLength;
    } else if (addressType === 0x04) {
      // IPv6
      addressLength = 16;
      const ipv6Parts = [];
      for (let i = 0; i < 8; i++) {
        const part = (view[offset + i * 2] << 8) | view[offset + i * 2 + 1];
        ipv6Parts.push(part.toString(16));
      }
      address = ipv6Parts.join(':');
      offset += 16;
    } else {
      return new Response('Unsupported address type', { status: 400 });
    }

    // Parse port
    const port = (view[offset] << 8) | view[offset + 1];
    offset += 2;

    // Get payload
    const payload = body.slice(offset);

    // Handle based on command
    if (command === 0x01) {
      // CONNECT
      const targetURL = `http${port === 443 ? 's' : ''}://${address}:${port}`;
      
      const response = await fetch(targetURL, {
        method: request.method,
        headers: stripProxyHeaders(headers),
        body: payload.byteLength > 0 ? payload : undefined,
      });

      return response;
    } else if (command === 0x02) {
      // UDP_ASSOCIATE
      return new Response('UDP not supported', { status: 501 });
    } else {
      return new Response('Unknown command', { status: 400 });
    }
  } catch (error) {
    console.error('Trojan error:', error);
    return new Response('Trojan processing error', { status: 500 });
  }
}

/**
 * Validate VLESS user
 */
function isValidVLESSUser(user) {
  return allowedVLESSUsers.includes(user);
}

/**
 * Strip proxy-related headers for upstream request
 */
function stripProxyHeaders(headers) {
  const stripHeaders = [
    'x-vless-user',
    'x-vless-host',
    'x-vless-port',
    'x-forwarded-by',
    'cf-connecting-ip',
  ];

  const newHeaders = new Headers(headers);
  stripHeaders.forEach(header => {
    newHeaders.delete(header);
  });

  return newHeaders;
}
