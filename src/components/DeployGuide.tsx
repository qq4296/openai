import { useState } from 'react';
import { Copy, Check, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

function CodeBlock({ code, lang = 'bash' }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <div className="relative bg-slate-950 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900/50 border-b border-slate-700/30">
        <span className="text-xs text-slate-500 font-mono">{lang}</span>
        <button onClick={handleCopy} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors">
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? '已复制' : '复制'}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-slate-300 overflow-x-auto whitespace-pre">{code}</pre>
    </div>
  );
}

interface StepProps {
  num: number;
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

function Step({ num, title, children, defaultOpen = false }: StepProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-4 p-4 text-left hover:bg-slate-700/20 transition-colors"
      >
        <div className="w-7 h-7 bg-purple-600 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold text-white">
          {num}
        </div>
        <span className="flex-1 text-sm font-semibold text-white">{title}</span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-0 space-y-3 border-t border-slate-700/30">
          <div className="pt-3" />
          {children}
        </div>
      )}
    </div>
  );
}

export default function DeployGuide() {
  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Cloudflare 部署教程</h1>
        <p className="text-slate-400 text-sm mt-1">完整部署 LLM Proxy 到 Cloudflare Pages + KV 的分步教程</p>
      </div>

      {/* Architecture */}
      <div className="bg-gradient-to-r from-purple-900/20 to-indigo-900/20 border border-purple-500/20 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-white mb-3">📐 架构概览</h2>
        <div className="flex items-center justify-center gap-2 text-xs flex-wrap">
          {['客户端 / 第三方平台', '→', 'CF Pages Functions\n(官方原路径 /v1/*)', '→', 'Key 轮换', '→', 'OpenAI / Claude API'].map((item, i) => (
            <div key={i} className={`${item === '→' ? 'text-purple-400 text-base' : 'bg-slate-900/60 border border-slate-700 rounded-lg px-3 py-2 text-slate-300 whitespace-pre-line text-center'}`}>
              {item}
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-3 text-center">只改域名和 Key · KV 存储配置 · 错误自动重试</p>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        <Step num={1} title="准备工作：注册 Cloudflare 账号" defaultOpen>
          <p className="text-sm text-slate-400">访问 <a href="https://cloudflare.com" target="_blank" rel="noreferrer" className="text-purple-400 hover:underline">cloudflare.com</a> 注册免费账号（Pages 免费计划每天 100,000 次函数调用，完全够用）。</p>
          <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-300/70">
            💡 免费计划限制：100k 函数请求/天，KV 100k 读/天，1GB KV 存储。对于个人使用绰绰有余。
          </div>
        </Step>

        <Step num={2} title="创建 KV 命名空间（用于存储配置）">
          <p className="text-sm text-slate-400 mb-2">在 Cloudflare Dashboard 创建 KV 存储：</p>
          <ol className="text-sm text-slate-400 space-y-1 list-decimal list-inside">
            <li>登录 <strong className="text-white">Cloudflare Dashboard</strong> → 左侧导航 <strong className="text-white">Workers & Pages</strong></li>
            <li>点击 <strong className="text-white">KV</strong> → <strong className="text-white">Create a namespace</strong></li>
            <li>名称填写 <code className="bg-slate-700 px-1.5 rounded text-purple-300">PROXY_CONFIG</code></li>
            <li>记下 Namespace ID（绑定时需要）</li>
          </ol>
          <div className="bg-slate-700/30 rounded-xl p-3 text-xs text-slate-400">
            KV 将存储：供应商配置、API Keys、客户端密钥、使用统计。
          </div>
        </Step>

        <Step num={3} title="创建项目文件结构">
          <p className="text-sm text-slate-400 mb-2">在本地创建以下目录结构：</p>
          <CodeBlock lang="tree" code={`llm-proxy/
├── functions/
│   ├── _middleware.js          # 全局中间件（认证）
│   └── [[path]].js             # 官方原路径代理（/v1/*）
├── public/
│   └── index.html              # 管理界面（此项目构建输出）
└── wrangler.toml               # Cloudflare 配置文件`} />
        </Step>

        <Step num={4} title="编写 Functions 代理核心（[[path]].js）">
          <p className="text-sm text-slate-400 mb-2">这是最核心的文件，实现 Key 轮换和代理逻辑：</p>
          <CodeBlock lang="javascript" code={`// functions/[[path]].js
// 代理官方原始路径（如 /v1/chat/completions、/v1/messages）

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = params.path ? params.path.join('/') : '';

  // ── 1. CORS 预检处理 ──
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-key, anthropic-version',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  // ── 2. 客户端 Key 验证 ──
  const authHeader = request.headers.get('Authorization') || '';
  const clientKey = authHeader.replace('Bearer ', '').trim();
  
  if (!clientKey) {
    return jsonError('Missing Authorization header', 401);
  }

  // 从 KV 加载客户端密钥配置
  const clientConfig = await env.PROXY_CONFIG.get(
    \`client:\${clientKey}\`, { type: 'json' }
  );
  
  if (!clientConfig || !clientConfig.enabled) {
    return jsonError('Invalid or disabled client key', 403);
  }

  // ── 3. 官方同路径模式: 只改域名和key ──
  const apiPath = '/' + path; // e.g., /v1/chat/completions 或 /v1/messages
  const host = new URL(request.url).host;
  // host 映射存到 KV: meta:hostmap -> {"openai.xxx.com":"openai","claude.xxx.com":"claude"}
  const hostMap = await env.PROXY_CONFIG.get('meta:hostmap', { type: 'json' }) || {};
  const providerId = hostMap[host] || request.headers.get('x-provider') || 'openai';

  // 检查客户端是否有权访问此供应商
  if (clientConfig.allowedProviders.length > 0 && 
      !clientConfig.allowedProviders.includes(providerId)) {
    return jsonError('Access to this provider not allowed', 403);
  }

  // ── 4. 加载供应商配置 ──
  const provider = await env.PROXY_CONFIG.get(
    \`provider:\${providerId}\`, { type: 'json' }
  );

  if (!provider || !provider.enabled) {
    return jsonError('Provider not found or disabled', 404);
  }

  if (!provider.apiKeys || provider.apiKeys.length === 0) {
    return jsonError('No API keys configured for provider', 503);
  }

  // ── 5. Key 轮换 + 重试逻辑 ──
  const enabledKeys = provider.apiKeys.filter(k => k.enabled);
  if (enabledKeys.length === 0) {
    return jsonError('No enabled API keys', 503);
  }

  // 获取/更新轮询索引（存在 KV 中保持跨请求一致）
  const counterKey = \`counter:\${providerId}\`;
  const currentIndex = parseInt(
    await env.PROXY_CONFIG.get(counterKey) || '0'
  );
  const nextIndex = (currentIndex + 1) % enabledKeys.length;
  // 异步更新计数器（不阻塞响应）
  context.waitUntil(
    env.PROXY_CONFIG.put(counterKey, String(nextIndex), { expirationTtl: 86400 })
  );

  // 构建目标 URL
  const targetUrl = provider.baseUrl.replace(/\\/$/, '') + apiPath;

  // 复制请求 headers，替换认证
  const MAX_RETRIES = Math.min(3, enabledKeys.length);
  
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const keyIndex = (currentIndex + attempt) % enabledKeys.length;
    const apiKey = enabledKeys[keyIndex].key;

    const newHeaders = new Headers(request.headers);
    newHeaders.delete('Authorization');
    newHeaders.delete('x-api-key');

    // 根据供应商类型设置认证头
    if (provider.type === 'claude') {
      newHeaders.set('x-api-key', apiKey);
      newHeaders.set('anthropic-version', 
        newHeaders.get('anthropic-version') || '2023-06-01');
    } else {
      // OpenAI 兼容（包括 Azure、自定义等）
      newHeaders.set('Authorization', \`Bearer \${apiKey}\`);
    }

    newHeaders.set('Content-Type', 'application/json');

    try {
      const response = await fetch(targetUrl, {
        method: request.method,
        headers: newHeaders,
        body: ['GET', 'HEAD'].includes(request.method) ? null : request.body,
      });

      // 429（速率限制）或 5xx 时重试下一个 Key
      if ((response.status === 429 || response.status >= 500) && attempt < MAX_RETRIES - 1) {
        console.log(\`Key \${keyIndex} returned \${response.status}, trying next key...\`);
        continue;
      }

      // 成功或最终响应 — 添加 CORS 头后返回
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set('Access-Control-Allow-Origin', '*');
      responseHeaders.set('X-Proxy-Key-Index', String(keyIndex));
      responseHeaders.set('X-Proxy-Attempts', String(attempt + 1));

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    } catch (err) {
      if (attempt === MAX_RETRIES - 1) {
        return jsonError(\`Proxy error: \${err.message}\`, 502);
      }
    }
  }

  return jsonError('All API keys exhausted', 503);
}

function jsonError(message, status = 500) {
  return new Response(JSON.stringify({ error: { message, type: 'proxy_error' } }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}`} />
        </Step>

        <Step num={5} title="编写全局中间件（管理接口认证）">
          <CodeBlock lang="javascript" code={`// functions/_middleware.js
// 为管理 API 路径添加认证保护

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // 管理 API 路径需要 admin token
  if (url.pathname.startsWith('/api/admin/')) {
    const token = request.headers.get('X-Admin-Token');
    const adminToken = env.ADMIN_TOKEN; // 在环境变量中配置
    
    if (!token || token !== adminToken) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  return next();
}`} />
        </Step>

        <Step num={6} title="创建管理 API（读写 KV 配置）">
          <CodeBlock lang="javascript" code={`// functions/api/admin/providers.js
// GET: 列出所有供应商  POST: 添加供应商

export async function onRequestGet(context) {
  const { env } = context;
  const list = await env.PROXY_CONFIG.list({ prefix: 'provider:' });
  const providers = await Promise.all(
    list.keys.map(k => env.PROXY_CONFIG.get(k.name, { type: 'json' }))
  );
  return jsonResponse(providers.filter(Boolean));
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const body = await request.json();
  const id = body.id || crypto.randomUUID().slice(0, 8);
  // 注意：存入 KV 时对 API Key 值进行加密或存为 Secret
  await env.PROXY_CONFIG.put(\`provider:\${id}\`, JSON.stringify({ ...body, id }));
  return jsonResponse({ success: true, id });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}`} />
        </Step>

        <Step num={7} title="配置 wrangler.toml">
          <CodeBlock lang="toml" code={`# wrangler.toml
name = "llm-proxy"
compatibility_date = "2024-01-01"

# KV 命名空间绑定
[[kv_namespaces]]
binding = "PROXY_CONFIG"
id = "YOUR_KV_NAMESPACE_ID"   # 替换为第 2 步创建的 Namespace ID

# 环境变量（在 Dashboard 中设置为 Secret）
# ADMIN_TOKEN = "your-secret-admin-token"
# 注意：不要在此文件中写真实的 token！`} />
        </Step>

        <Step num={8} title="部署到 Cloudflare Pages">
          <p className="text-sm text-slate-400 mb-3">方式一：通过 Wrangler CLI（推荐）</p>
          <CodeBlock lang="bash" code={`# 安装 Wrangler
npm install -g wrangler

# 登录 Cloudflare
wrangler login

# 在项目根目录执行
npx wrangler pages deploy ./public --project-name=llm-proxy

# 或先本地测试
npx wrangler pages dev ./public --kv=PROXY_CONFIG`} />

          <p className="text-sm text-slate-400 mt-4 mb-3">方式二：通过 Cloudflare Dashboard（零命令行）</p>
          <ol className="text-sm text-slate-400 space-y-1.5 list-decimal list-inside">
            <li>Dashboard → <strong className="text-white">Workers & Pages</strong> → <strong className="text-white">Create application</strong></li>
            <li>选择 <strong className="text-white">Pages</strong> → <strong className="text-white">Connect to Git</strong> 或直接上传</li>
            <li>如直接上传：将整个项目打包 zip 上传</li>
            <li>Build 命令填 <code className="bg-slate-700 px-1.5 rounded text-purple-300">npm run build</code>，输出目录 <code className="bg-slate-700 px-1.5 rounded text-purple-300">dist</code></li>
          </ol>
        </Step>

        <Step num={9} title="绑定 KV 命名空间到 Pages 项目">
          <ol className="text-sm text-slate-400 space-y-1.5 list-decimal list-inside">
            <li>Pages 项目详情页 → <strong className="text-white">Settings</strong> → <strong className="text-white">Functions</strong></li>
            <li>找到 <strong className="text-white">KV namespace bindings</strong> → <strong className="text-white">Add binding</strong></li>
            <li>Variable name: <code className="bg-slate-700 px-1.5 rounded text-purple-300">PROXY_CONFIG</code></li>
            <li>选择之前创建的 KV Namespace</li>
            <li>同理添加 <strong className="text-white">Environment variables</strong>：<code className="bg-slate-700 px-1.5 rounded text-purple-300">ADMIN_TOKEN</code> = 你的管理 Token</li>
          </ol>
          <p className="text-sm text-slate-400 mt-3">为实现「只改域名和 Key」，再配置两个自定义域名指向同一个 Pages 项目：</p>
          <CodeBlock lang="bash" code={`# 推荐域名
# openai.your-domain.com  -> 用于 /v1/chat/completions 等 OpenAI 官方路径
# claude.your-domain.com  -> 用于 /v1/messages 等 Claude 官方路径

# host 映射写入 KV（函数里按 Host 自动选供应商）
wrangler kv:key put --namespace-id=YOUR_KV_ID "meta:hostmap" '{
  "openai.your-domain.com": "openai",
  "claude.your-domain.com": "claude"
}'`} />
          <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-3 text-xs text-yellow-300/70">
            ⚠️ 所有 API Key 和 Token 必须通过 Dashboard 的 <strong>Encrypt</strong> 选项加密存储，绝不要写在代码中！
          </div>
        </Step>

        <Step num={10} title="初始化 KV 数据 & 测试">
          <p className="text-sm text-slate-400 mb-2">用 wrangler 命令初始化第一个供应商和客户端 Key：</p>
          <CodeBlock lang="bash" code={`# 添加 OpenAI 供应商配置
wrangler kv:key put --namespace-id=YOUR_KV_ID "provider:openai" '{
  "id": "openai",
  "name": "OpenAI",
  "type": "openai",
  "baseUrl": "https://api.openai.com",
  "enabled": true,
  "apiKeys": [
    {"id": "k1", "key": "sk-xxx111", "label": "key1", "enabled": true, "usageCount": 0, "errorCount": 0},
    {"id": "k2", "key": "sk-xxx222", "label": "key2", "enabled": true, "usageCount": 0, "errorCount": 0}
  ]
}'

# 添加客户端密钥
wrangler kv:key put --namespace-id=YOUR_KV_ID "client:llmp-myappkey123456789" '{
  "name": "My App",
  "enabled": true,
  "allowedProviders": ["openai"],
  "rateLimit": 60
}'

# 测试代理（官方原路径）
curl https://openai.your-domain.com/v1/chat/completions \\
  -H "Authorization: Bearer llmp-myappkey123456789" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-4o-mini", "messages": [{"role": "user", "content": "Hello!"}]}'`} />
        </Step>

        <Step num={11} title="Claude 和 OpenClaw 工具配置">
          <p className="text-sm text-slate-400 mb-2">Claude API 配置（Anthropic 专属 Headers）：</p>
          <CodeBlock lang="bash" code={`# Claude 代理端点（官方原路径）
# URL: https://claude.your-domain.com/v1/messages

curl https://claude.your-domain.com/v1/messages \\
  -H "Authorization: Bearer llmp-your-client-key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Hello Claude!"}]
  }'

# 供应商配置（KV 中）
# provider:claude
# {
#   "id": "claude",
#   "type": "claude",
#   "baseUrl": "https://api.anthropic.com",
#   "apiKeys": [{"key": "sk-ant-xxxx", ...}, {"key": "sk-ant-yyyy", ...}]
# }`} />

          <p className="text-sm text-slate-400 mt-4 mb-2">OpenClaw / Claude Desktop 配置：</p>
          <CodeBlock lang="json" code={`// Claude Desktop config (~/.claude/claude_desktop_config.json)
// 或 OpenClaw 的代理设置
{
  "apiUrl": "https://claude.your-domain.com",
  "apiKey": "llmp-your-client-key"
}`} />

          <CodeBlock lang="json" code={`// 如果工具支持 OpenAI 格式访问 Claude（via 兼容层）
{
  "baseURL": "https://openai.your-domain.com/v1",
  "apiKey": "llmp-your-client-key",
  "model": "gpt-4o"
}`} />
        </Step>
      </div>

      {/* Tips */}
      <div className="bg-slate-800/30 border border-slate-700/30 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-white mb-3">🔒 安全最佳实践</h2>
        <ul className="space-y-2 text-sm text-slate-400">
          {[
            'API Keys 通过 Cloudflare Dashboard 的 Encrypt 功能加密存储，Workers 中只读取，不在响应中暴露',
            '客户端密钥使用 llmp- 前缀随机字符串，与 OpenAI Key 格式明显区分',
            '为不同用途创建不同客户端密钥，方便随时吊销',
            '定期轮换上游 API Key，在 KV 中更新即可零停机切换',
            '建议开启 Cloudflare WAF，为代理端点添加额外的速率限制保护',
          ].map((tip, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-purple-400 mt-0.5">✓</span>
              {tip}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-3">
        {[
          { label: 'Cloudflare Pages 文档', url: 'https://developers.cloudflare.com/pages/' },
          { label: 'KV 文档', url: 'https://developers.cloudflare.com/kv/' },
          { label: 'Pages Functions 文档', url: 'https://developers.cloudflare.com/pages/functions/' },
          { label: 'Wrangler CLI', url: 'https://developers.cloudflare.com/workers/wrangler/' },
        ].map(link => (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-lg transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}
