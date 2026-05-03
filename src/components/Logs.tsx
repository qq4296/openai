import { RefreshCw, CheckCircle, XCircle, Clock, Zap } from 'lucide-react';

const MOCK_LOGS = [
  { id: '1', time: Date.now() - 30000, client: 'llmp-app1••••', provider: 'OpenAI', model: 'gpt-4o', status: 200, latency: 843, key: 'key1', tokens: 1024 },
  { id: '2', time: Date.now() - 45000, client: 'llmp-test••••', provider: 'Claude', model: 'claude-3-5-sonnet', status: 200, latency: 1230, key: 'key1', tokens: 2048 },
  { id: '3', time: Date.now() - 60000, client: 'llmp-app1••••', provider: 'OpenAI', model: 'gpt-4o', status: 429, latency: 120, key: 'key2', tokens: 0, retried: true },
  { id: '4', time: Date.now() - 60000, client: 'llmp-app1••••', provider: 'OpenAI', model: 'gpt-4o', status: 200, latency: 956, key: 'key3', tokens: 1024, retried: true, note: '429后轮换key3成功' },
  { id: '5', time: Date.now() - 120000, client: 'llmp-user2••••', provider: 'Claude', model: 'claude-3-haiku', status: 200, latency: 620, key: 'key2', tokens: 512 },
  { id: '6', time: Date.now() - 180000, client: 'llmp-app1••••', provider: 'OpenAI', model: 'gpt-3.5-turbo', status: 401, latency: 89, key: 'key1', tokens: 0 },
];

function timeAgo(ts: number): string {
  const d = Math.floor((Date.now() - ts) / 1000);
  if (d < 60) return `${d}秒前`;
  if (d < 3600) return `${Math.floor(d / 60)}分钟前`;
  return `${Math.floor(d / 3600)}小时前`;
}

const statusColor: Record<number, string> = {
  200: 'text-emerald-400',
  429: 'text-yellow-400',
  401: 'text-red-400',
  500: 'text-red-400',
};

export default function Logs() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">请求日志</h1>
          <p className="text-slate-400 text-sm mt-1">代理请求记录与错误追踪（示例数据）</p>
        </div>
        <button className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm px-4 py-2 rounded-xl transition-colors">
          <RefreshCw className="w-4 h-4" />
          刷新
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { icon: CheckCircle, label: '成功', value: '4', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { icon: XCircle, label: '失败', value: '2', color: 'text-red-400', bg: 'bg-red-500/10' },
          { icon: Zap, label: 'Key 切换', value: '1', color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
          { icon: Clock, label: '平均延迟', value: '812ms', color: 'text-blue-400', bg: 'bg-blue-500/10' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`${s.bg} border border-slate-700/30 rounded-xl p-3 flex items-center gap-3`}>
              <Icon className={`w-5 h-5 ${s.color}`} />
              <div>
                <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-slate-400">{s.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Log Table */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">时间</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">客户端</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">供应商</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">模型</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">使用Key</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">状态</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">延迟</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3">Tokens</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {MOCK_LOGS.map(log => (
                <tr key={log.id} className="hover:bg-slate-700/20 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{timeAgo(log.time)}</td>
                  <td className="px-4 py-3">
                    <code className="text-xs text-purple-300">{log.client}</code>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-white">{log.provider}</span>
                  </td>
                  <td className="px-4 py-3">
                    <code className="text-xs text-slate-300">{log.model}</code>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-slate-400">{log.key}</span>
                    {log.retried && log.note && (
                      <span className="ml-1.5 text-[10px] bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-1.5 py-0.5 rounded">
                        轮换
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold ${statusColor[log.status] || 'text-slate-400'}`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">{log.latency}ms</td>
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {log.tokens > 0 ? log.tokens.toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4 text-xs text-blue-300/70">
        <p><span className="text-blue-300 font-medium">📝 生产环境说明：</span>在真实 Cloudflare 部署中，请求日志通过 Cloudflare Analytics 或 D1 数据库存储，可实时查看每次 Key 轮换详情、错误原因和 Token 消耗。以上为演示数据。</p>
      </div>
    </div>
  );
}
