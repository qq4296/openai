import { useState } from 'react';
import { Plus, Server, Trash2, Edit2, Eye, EyeOff, ToggleLeft, ToggleRight, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { Provider, ProviderKey } from '../types';
import { generateId } from '../store';

interface ProvidersManagerProps {
  providers: Provider[];
  onChange: (providers: Provider[]) => void;
}

const PRESET_PROVIDERS = [
  { name: 'OpenAI', type: 'openai' as const, baseUrl: 'https://api.openai.com' },
  { name: 'Anthropic Claude', type: 'claude' as const, baseUrl: 'https://api.anthropic.com' },
  { name: 'Azure OpenAI', type: 'openai' as const, baseUrl: 'https://{your-resource}.openai.azure.com' },
  { name: '自定义供应商', type: 'custom' as const, baseUrl: 'https://api.example.com' },
];

function maskKey(key: string): string {
  if (key.length <= 8) return '••••••••';
  return key.slice(0, 4) + '••••••••••••' + key.slice(-4);
}

interface ProviderFormProps {
  initial?: Partial<Provider>;
  onSave: (data: Omit<Provider, 'id' | 'apiKeys' | 'createdAt'>) => void;
  onCancel: () => void;
}

function ProviderForm({ initial, onSave, onCancel }: ProviderFormProps) {
  const [name, setName] = useState(initial?.name || '');
  const [type, setType] = useState<Provider['type']>(initial?.type || 'openai');
  const [baseUrl, setBaseUrl] = useState(initial?.baseUrl || '');
  const [enabled, setEnabled] = useState(initial?.enabled ?? true);

  const handlePreset = (preset: typeof PRESET_PROVIDERS[0]) => {
    setName(preset.name);
    setType(preset.type);
    setBaseUrl(preset.baseUrl);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-5 space-y-4">
      <h3 className="text-base font-semibold text-white">{initial ? '编辑供应商' : '添加供应商'}</h3>

      {!initial && (
        <div>
          <div className="text-xs text-slate-400 mb-2">快速选择预设</div>
          <div className="flex flex-wrap gap-2">
            {PRESET_PROVIDERS.map(p => (
              <button
                key={p.name}
                onClick={() => handlePreset(p)}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-600 hover:border-purple-500 transition-colors"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">供应商名称</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="如: OpenAI, Claude..."
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 placeholder-slate-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">类型</label>
          <select
            value={type}
            onChange={e => setType(e.target.value as Provider['type'])}
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
          >
            <option value="openai">OpenAI 兼容</option>
            <option value="claude">Claude (Anthropic)</option>
            <option value="custom">自定义</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">Base URL</label>
        <input
          value={baseUrl}
          onChange={e => setBaseUrl(e.target.value)}
          placeholder="https://api.openai.com"
          className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 placeholder-slate-500 font-mono"
        />
        <p className="text-xs text-slate-500 mt-1">不包含路径，代理会自动拼接 /v1/chat/completions 等</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setEnabled(!enabled)}
          className={`flex items-center gap-2 text-sm transition-colors ${enabled ? 'text-emerald-400' : 'text-slate-500'}`}
        >
          {enabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
          {enabled ? '已启用' : '已禁用'}
        </button>
      </div>

      <div className="flex gap-3 pt-1">
        <button
          onClick={() => { if (name && baseUrl) onSave({ name, type, baseUrl, enabled }); }}
          disabled={!name || !baseUrl}
          className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-4 py-2 rounded-lg transition-colors font-medium"
        >
          保存
        </button>
        <button onClick={onCancel} className="text-slate-400 hover:text-white text-sm px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors">
          取消
        </button>
      </div>
    </div>
  );
}

interface ApiKeyItemProps {
  pk: ProviderKey;
  onToggle: () => void;
  onDelete: () => void;
}

function ApiKeyItem({ pk, onToggle, onDelete }: ApiKeyItemProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex items-center gap-2 bg-slate-900/50 rounded-lg px-3 py-2">
      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${pk.enabled ? 'bg-green-400' : 'bg-slate-600'}`} />
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-slate-300 truncate">{pk.label}</div>
        <div className="font-mono text-xs text-slate-500 mt-0.5 truncate">
          {visible ? pk.key : maskKey(pk.key)}
        </div>
      </div>
      <div className="text-right flex-shrink-0 mr-2">
        <div className="text-xs text-slate-500">使用 {pk.usageCount} 次</div>
        {pk.errorCount > 0 && <div className="text-xs text-red-400">{pk.errorCount} 错误</div>}
      </div>
      <button onClick={() => setVisible(!visible)} className="text-slate-500 hover:text-white transition-colors p-1">
        {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
      <button onClick={onToggle} className="text-slate-500 hover:text-yellow-400 transition-colors p-1">
        {pk.enabled ? <ToggleRight className="w-4 h-4 text-emerald-400" /> : <ToggleLeft className="w-4 h-4" />}
      </button>
      <button onClick={onDelete} className="text-slate-500 hover:text-red-400 transition-colors p-1">
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface AddKeyFormProps {
  onAdd: (label: string, key: string) => void;
  onCancel: () => void;
}

function AddKeyForm({ onAdd, onCancel }: AddKeyFormProps) {
  const [label, setLabel] = useState('');
  const [key, setKey] = useState('');
  return (
    <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <input
          value={label}
          onChange={e => setLabel(e.target.value)}
          placeholder="备注（如: key1）"
          className="bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500 placeholder-slate-500"
        />
        <input
          value={key}
          onChange={e => setKey(e.target.value)}
          placeholder="sk-xxxxxxxxxxxxxxxx"
          type="password"
          className="bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500 placeholder-slate-500 font-mono"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => { if (label && key) { onAdd(label, key); } }}
          disabled={!label || !key}
          className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-xs px-3 py-1.5 rounded-lg transition-colors"
        >
          添加 Key
        </button>
        <button onClick={onCancel} className="text-slate-400 hover:text-white text-xs px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors">
          取消
        </button>
      </div>
    </div>
  );
}

function ProviderCard({ provider, onUpdate, onDelete }: {
  provider: Provider;
  onUpdate: (p: Provider) => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [addingKey, setAddingKey] = useState(false);

  const typeColors: Record<string, string> = {
    openai: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    claude: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    custom: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  };

  const handleAddKey = (label: string, key: string) => {
    const newKey: ProviderKey = {
      id: generateId(),
      key,
      label,
      enabled: true,
      usageCount: 0,
      errorCount: 0,
    };
    onUpdate({ ...provider, apiKeys: [...provider.apiKeys, newKey] });
    setAddingKey(false);
  };

  const handleToggleKey = (keyId: string) => {
    onUpdate({
      ...provider,
      apiKeys: provider.apiKeys.map(k => k.id === keyId ? { ...k, enabled: !k.enabled } : k),
    });
  };

  const handleDeleteKey = (keyId: string) => {
    onUpdate({ ...provider, apiKeys: provider.apiKeys.filter(k => k.id !== keyId) });
  };

  if (editing) {
    return (
      <ProviderForm
        initial={provider}
        onSave={(data) => { onUpdate({ ...provider, ...data }); setEditing(false); }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden hover:border-slate-600 transition-colors">
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${provider.enabled ? 'bg-green-400' : 'bg-slate-600'}`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">{provider.name}</span>
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${typeColors[provider.type]}`}>
                {provider.type === 'openai' ? 'OpenAI兼容' : provider.type === 'claude' ? 'Claude' : '自定义'}
              </span>
            </div>
            <div className="text-xs text-slate-500 font-mono mt-0.5 truncate">{provider.baseUrl}</div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="text-xs text-slate-400">{provider.apiKeys.filter(k => k.enabled).length}/{provider.apiKeys.length} keys</span>
            <button onClick={() => setEditing(true)} className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-700 rounded-lg transition-colors ml-1">
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={onDelete} className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => setExpanded(!expanded)} className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-700 rounded-lg transition-colors">
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-700/50 p-4 space-y-2">
          {provider.apiKeys.length === 0 && !addingKey && (
            <div className="text-center py-4">
              <AlertCircle className="w-8 h-8 text-yellow-500 mx-auto mb-2 opacity-50" />
              <p className="text-xs text-slate-500">尚未添加 API Key，供应商将无法正常代理</p>
            </div>
          )}
          {provider.apiKeys.map(pk => (
            <ApiKeyItem
              key={pk.id}
              pk={pk}
              onToggle={() => handleToggleKey(pk.id)}
              onDelete={() => handleDeleteKey(pk.id)}
            />
          ))}
          {addingKey ? (
            <AddKeyForm onAdd={handleAddKey} onCancel={() => setAddingKey(false)} />
          ) : (
            <button
              onClick={() => setAddingKey(true)}
              className="w-full text-xs text-purple-400 hover:text-purple-300 border border-dashed border-slate-600 hover:border-purple-500 rounded-lg py-2 transition-colors flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              添加 API Key
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProvidersManager({ providers, onChange }: ProvidersManagerProps) {
  const [showForm, setShowForm] = useState(false);

  const handleAdd = (data: Omit<Provider, 'id' | 'apiKeys' | 'createdAt'>) => {
    const newProvider: Provider = {
      ...data,
      id: generateId(),
      apiKeys: [],
      createdAt: Date.now(),
    };
    onChange([...providers, newProvider]);
    setShowForm(false);
  };

  const handleUpdate = (updated: Provider) => {
    onChange(providers.map(p => p.id === updated.id ? updated : p));
  };

  const handleDelete = (id: string) => {
    if (confirm('确认删除此供应商？')) {
      onChange(providers.filter(p => p.id !== id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">供应商管理</h1>
          <p className="text-slate-400 text-sm mt-1">管理 LLM API 供应商和上游 Key 池</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-sm px-4 py-2 rounded-xl transition-colors font-medium shadow-lg shadow-purple-500/20"
        >
          <Plus className="w-4 h-4" />
          添加供应商
        </button>
      </div>

      {showForm && (
        <ProviderForm onSave={handleAdd} onCancel={() => setShowForm(false)} />
      )}

      {providers.length === 0 && !showForm ? (
        <div className="bg-slate-800/30 border border-dashed border-slate-700 rounded-2xl p-12 text-center">
          <Server className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-slate-400 font-medium mb-1">还没有供应商</h3>
          <p className="text-slate-500 text-sm mb-4">添加 OpenAI、Claude 或自定义供应商，并配置多个 API Key 实现自动轮换</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-purple-600 hover:bg-purple-500 text-white text-sm px-5 py-2 rounded-xl transition-colors"
          >
            添加第一个供应商
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {providers.map(p => (
            <ProviderCard
              key={p.id}
              provider={p}
              onUpdate={handleUpdate}
              onDelete={() => handleDelete(p.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
