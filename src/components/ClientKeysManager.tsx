import { useState } from 'react';
import { Plus, KeyRound, Trash2, Copy, Eye, EyeOff, ToggleLeft, ToggleRight, Check } from 'lucide-react';
import { ClientKey, Provider } from '../types';
import { createClientKey } from '../store';

interface ClientKeysManagerProps {
  clientKeys: ClientKey[];
  providers: Provider[];
  onChange: (keys: ClientKey[]) => void;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button onClick={handleCopy} className="p-1 text-slate-500 hover:text-white transition-colors">
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

interface AddKeyFormProps {
  providers: Provider[];
  onAdd: (data: Pick<ClientKey, 'name' | 'allowedProviders' | 'rateLimit'>) => void;
  onCancel: () => void;
}

function AddKeyForm({ providers, onAdd, onCancel }: AddKeyFormProps) {
  const [name, setName] = useState('');
  const [rateLimit, setRateLimit] = useState(60);
  const [allowedProviders, setAllowedProviders] = useState<string[]>(providers.map(p => p.id));

  const toggleProvider = (id: string) => {
    setAllowedProviders(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  return (
    <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-5 space-y-4">
      <h3 className="text-base font-semibold text-white">创建客户端密钥</h3>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">名称 / 备注</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="如: 我的应用, 测试用..."
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 placeholder-slate-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">速率限制 (请求/分钟)</label>
          <input
            type="number"
            value={rateLimit}
            onChange={e => setRateLimit(Number(e.target.value))}
            min={1}
            max={10000}
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {providers.length > 0 && (
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-2">允许访问的供应商</label>
          <div className="flex flex-wrap gap-2">
            {providers.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleProvider(p.id)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  allowedProviders.includes(p.id)
                    ? 'bg-purple-600/20 border-purple-500/50 text-purple-300'
                    : 'bg-slate-800 border-slate-600 text-slate-400'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <button
          onClick={() => { if (name) onAdd({ name, allowedProviders, rateLimit }); }}
          disabled={!name}
          className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-4 py-2 rounded-lg transition-colors font-medium"
        >
          生成密钥
        </button>
        <button onClick={onCancel} className="text-slate-400 hover:text-white text-sm px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors">
          取消
        </button>
      </div>
    </div>
  );
}

function ClientKeyCard({ ck, providers, onToggle, onDelete }: {
  ck: ClientKey;
  providers: Provider[];
  onToggle: () => void;
  onDelete: () => void;
}) {
  const [visible, setVisible] = useState(false);

  const allowedNames = ck.allowedProviders
    .map(id => providers.find(p => p.id === id)?.name)
    .filter(Boolean);

  return (
    <div className={`bg-slate-800/50 border rounded-2xl p-4 transition-colors ${ck.enabled ? 'border-slate-700/50 hover:border-slate-600' : 'border-slate-700/30 opacity-60'}`}>
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${ck.enabled ? 'bg-emerald-400' : 'bg-slate-600'}`} />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-white">{ck.name}</span>
              <span className="text-xs text-slate-500 ml-2">
                创建于 {new Date(ck.createdAt).toLocaleDateString('zh-CN')}
              </span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button onClick={onToggle} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors">
                {ck.enabled ? <ToggleRight className="w-4 h-4 text-emerald-400" /> : <ToggleLeft className="w-4 h-4" />}
              </button>
              <button onClick={onDelete} className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Key Display */}
          <div className="bg-slate-900/60 rounded-xl px-3 py-2 flex items-center gap-2">
            <KeyRound className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
            <code className="text-xs font-mono text-purple-300 flex-1 truncate">
              {visible ? ck.key : ck.key.slice(0, 5) + '••••••••••••••••••••••••' + ck.key.slice(-4)}
            </code>
            <button onClick={() => setVisible(!visible)} className="p-1 text-slate-500 hover:text-white transition-colors flex-shrink-0">
              {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
            <CopyButton text={ck.key} />
          </div>

          {/* Stats Row */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-400">
              速率限制: <span className="text-white">{ck.rateLimit} rpm</span>
            </span>
            <span className="text-slate-400">
              总请求: <span className="text-white">{ck.totalRequests.toLocaleString()}</span>
            </span>
            {ck.lastUsed && (
              <span className="text-slate-400">
                最近使用: <span className="text-white">{new Date(ck.lastUsed).toLocaleString('zh-CN')}</span>
              </span>
            )}
          </div>

          {/* Allowed providers */}
          {allowedNames.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <span className="text-xs text-slate-500">可访问:</span>
              {allowedNames.map(n => (
                <span key={n} className="text-xs bg-slate-700/60 text-slate-300 px-2 py-0.5 rounded-md">
                  {n}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ClientKeysManager({ clientKeys, providers, onChange }: ClientKeysManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [newKeyHighlight, setNewKeyHighlight] = useState<string | null>(null);

  const handleAdd = (data: Pick<ClientKey, 'name' | 'allowedProviders' | 'rateLimit'>) => {
    const newKey = createClientKey(data);
    onChange([...clientKeys, newKey]);
    setShowForm(false);
    setNewKeyHighlight(newKey.id);
    setTimeout(() => setNewKeyHighlight(null), 3000);
  };

  const handleToggle = (id: string) => {
    onChange(clientKeys.map(k => k.id === id ? { ...k, enabled: !k.enabled } : k));
  };

  const handleDelete = (id: string) => {
    if (confirm('确认删除此客户端密钥？删除后该密钥立即失效。')) {
      onChange(clientKeys.filter(k => k.id !== id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">客户端密钥</h1>
          <p className="text-slate-400 text-sm mt-1">管理有权访问代理服务的客户端密钥</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-sm px-4 py-2 rounded-xl transition-colors font-medium shadow-lg shadow-purple-500/20"
        >
          <Plus className="w-4 h-4" />
          创建密钥
        </button>
      </div>

      {/* Usage Example */}
      <div className="bg-slate-800/30 border border-slate-700/30 rounded-2xl p-4">
        <div className="text-xs font-medium text-slate-400 mb-2">客户端调用示例</div>
        <pre className="text-xs text-emerald-300 font-mono overflow-x-auto">{`curl https://openai.your-domain.com/v1/chat/completions \\
  -H "Authorization: Bearer llmp-your-client-key" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"gpt-4","messages":[{"role":"user","content":"Hello"}]}'`}</pre>
      </div>

      {showForm && (
        <AddKeyForm
          providers={providers}
          onAdd={handleAdd}
          onCancel={() => setShowForm(false)}
        />
      )}

      {clientKeys.length === 0 && !showForm ? (
        <div className="bg-slate-800/30 border border-dashed border-slate-700 rounded-2xl p-12 text-center">
          <KeyRound className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-slate-400 font-medium mb-1">还没有客户端密钥</h3>
          <p className="text-slate-500 text-sm mb-4">创建密钥后分发给需要访问代理的应用或用户</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-purple-600 hover:bg-purple-500 text-white text-sm px-5 py-2 rounded-xl transition-colors"
          >
            创建第一个密钥
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {clientKeys.map(ck => (
            <div key={ck.id} className={newKeyHighlight === ck.id ? 'ring-2 ring-purple-500 ring-offset-2 ring-offset-slate-900 rounded-2xl' : ''}>
              <ClientKeyCard
                ck={ck}
                providers={providers}
                onToggle={() => handleToggle(ck.id)}
                onDelete={() => handleDelete(ck.id)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
