const http = require('http');

const PORT = process.env.PORT || 8080;
const NVIDIA_API_KEY = (process.env.NVIDIA_API_KEY || '').trim();

const ALLOWED_MODELS = new Set([
  'nvidia/nemotron-3.5-lightning-30b-a3b',
  'z-ai/glm-5.3-flash',
  'qwen/qwen4-35b-a3b',
  'thinkingmachines/inkling-2-mini',
]);

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res, status, obj) {
  setCors(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && (req.url === '/' || req.url === '/health')) {
    return sendJson(res, 200, { ok: true, service: 'kickwise-ai-proxy' });
  }

  if (req.method === 'POST' && req.url === '/api/produce') {
    if (!NVIDIA_API_KEY) {
      return sendJson(res, 500, { error: 'NVIDIA_API_KEY not configured on server' });
    }

    let rawBody = '';
    req.on('data', (chunk) => {
      rawBody += chunk;
      if (rawBody.length > 100_000) req.destroy();
    });

    req.on('end', async () => {
      try {
        const body = JSON.parse(rawBody || '{}');
        const model = ALLOWED_MODELS.has(body.model)
          ? body.model
          : 'nvidia/nemotron-3.5-lightning-30b-a3b';
        const messages = Array.isArray(body.messages) ? body.messages : [];

        const upstream = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${NVIDIA_API_KEY}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.65,
            max_tokens: 1500,
            chat_template_kwargs: { enable_thinking: false },
            messages,
          }),
        });

        const data = await upstream.json();
        return sendJson(res, upstream.status, data);
      } catch (err) {
        return sendJson(res, 502, { error: 'Upstream AI request failed' });
      }
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Kickwise AI Proxy listening on port ${PORT}`);
});
