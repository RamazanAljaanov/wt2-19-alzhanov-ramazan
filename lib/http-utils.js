export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function collectFields(params) {
  const fields = Object.create(null);
  for (const [name, value] of params) {
    if (Object.hasOwn(fields, name)) {
      if (Array.isArray(fields[name])) {
        fields[name].push(value);
      } else {
        fields[name] = [fields[name], value];
      }
    } else {
      fields[name] = value;
    }
  }
  return fields;
}

export function parseRequestUrl(requestUrl) {
  try {
    return new URL(requestUrl, 'http://localhost');
  } catch {
    throw new HttpError(400, 'Invalid request target.');
  }
}

export function parseQuery(requestUrl) {
  const url = parseRequestUrl(requestUrl);
  return collectFields(url.searchParams);
}

export async function readBody(request, maxBytes) {
  const contentType = request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
  if (contentType !== 'application/x-www-form-urlencoded') {
    throw new HttpError(415, 'Use an application/x-www-form-urlencoded request body.');
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > maxBytes) {
      request.resume();
      throw new HttpError(413, `Request body must not exceed ${maxBytes} bytes.`);
    }
    chunks.push(chunk);
  }

  return collectFields(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sendHtml(response, statusCode, html) {
  response.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(html);
}

export function sendJson(response, statusCode, value) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(value));
}
