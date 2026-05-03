import { Server, KeyRound, Activity, TrendingUp, Zap, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Provider, ClientKey } from '../types';

interface DashboardProps {
  providers: Provider[];
  clientKeys: ClientKey[];
}

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}) {
  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 hover:border-slate-600 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-slate-400">{label}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}

export default function Dashboard({ providers, clientKeys }: DashboardProps) {
  const totalKeys = providers.reduce((acc, p) => acc + p.apiKeys.length, 0);
  const enabledProviders = providers.filter(p => p.enabled).length;
  const enabledClientKeys = clientKeys.filter(k => k.enabled).length;
  const totalClientRequests = clientKeys.reduce((acc, k) => acc + k.totalRequests, 0);

  const providerTypeColors: Record<string, string> = {
    openai: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    claude: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    custom: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">控制台总览</h1>
        <p className="text-slate-400 text-sm mt-1">LLM Proxy 运行状态与统计</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Server} label="已配置供应商" value={enabledProviders} sub={`共 ${providers.length} 个`} color="bg-purple-600" />
        <StatCard icon={KeyRound} label="上游 API Keys" value={totalKeys} sub="自动轮换中" color="bg-indigo-600" />
        <StatCard icon={Activity} label="客户端密钥" value={enabledClientKeys} sub={`共 ${clientKeys.length} 个`} color="bg-blue-600" />
        <StatCard icon={TrendingUp} label="总请求量" value={totalClientRequests.toLocaleString()} sub="累计代理" color="bg-emerald-600" />
      </div>

      {/* Provider Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <Server className="w-4 h-4 text-purple-400" />
            供应商状态
          </h2>
          {providers.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Server className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">暂无供应商，前往「供应商管理」添加</p>
            </div>
          ) : (
            <div className="space-y-3">
              {providers.map(p => (
                <div key={p.id} className="flex items-center gap-3 bg-slate-900/50 rounded-xl p-3">
                  <div className={`flex-shrink-0 w-2 h-2 rounded-full ${p.enabled ? 'bg-green-400' : 'bg-slate-600'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white truncate">{p.name}</span>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${providerTypeColors[p.type]}`}>
                        {p.type === 'openai' ? 'OpenAI' : p.type === 'claude' ? 'Claude' : '自定义'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">{p.baseUrl}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-sm font-semibold text-white">{p.apiKeys.length}</div>
                    <div className="text-xs text-slate-500">keys</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* How It Works */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-yellow-400" />
            工作原理
          </h2>
          <div className="space-y-3">
            {[
              {
                icon: CheckCircle,
                color: 'text-emerald-400',
                title: '客户端认证',
                desc: '客户端携带您分配的密钥请求代理端点',
              },
              {
                icon: Activity,
                color: 'text-purple-400',
                title: 'Key 轮换',
                desc: '代理自动从供应商 Key 池轮询，防止单 Key 速率超限',
              },
              {
                icon: AlertTriangle,
                color: 'text-yellow-400',
                title: '错误重试',
                desc: '遇到 429/5xx 自动切换下一个 Key 重试',
              },
              {
                icon: Clock,
                color: 'text-blue-400',
                title: '流式透传',
                desc: '完整支持 SSE 流式响应，Claude/OpenAI 均兼容',
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="flex items-start gap-3">
                  <Icon className={`w-4 h-4 ${item.color} mt-0.5 flex-shrink-0`} />
                  <div>
                    <div className="text-sm font-medium text-white">{item.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* API Endpoint Info */}
      <div className="bg-gradient-to-r from-purple-900/20 to-indigo-900/20 border border-purple-500/20 rounded-2xl p-5">
        <h2 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
          <Activity className="w-4 h-4 text-purple-400" />
          代理端点说明
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              label: 'OpenAI 兼容',
              endpoint: '/v1/chat/completions',
              color: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300',
            },
            {
              label: 'Claude 兼容',
              endpoint: '/v1/messages',
              color: 'bg-orange-500/10 border-orange-500/20 text-orange-300',
            },
            {
              label: '第三方 OpenAI 平台',
              endpoint: '/v1/* 原样透传',
              color: 'bg-blue-500/10 border-blue-500/20 text-blue-300',
            },
          ].map(ep => (
            <div key={ep.label} className={`border rounded-xl p-3 ${ep.color}`}>
              <div className="text-xs font-semibold mb-1 opacity-70">{ep.label}</div>
              <div className="font-mono text-xs break-all">{ep.endpoint}</div>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-3">
          客户端只需改 Base URL 和 Key。请求时在 Header 中携带 <code className="bg-slate-800 px-1.5 py-0.5 rounded text-purple-300">Authorization: Bearer llmp-xxxxx</code>
        </p>
      </div>
    </div>
  );
}
