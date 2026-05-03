import { useState } from 'react';
import { Settings as SettingsIcon, Lock, Eye, EyeOff, Save, Check, RefreshCw } from 'lucide-react';

interface SettingsProps {
  onPasswordChange: (currentPassword: string, newPassword: string) => Promise<boolean>;
}

export default function Settings({ onPasswordChange }: SettingsProps) {
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setError('');
    if (newPwd.length < 6) {
      setError('新密码至少需要 6 位');
      return;
    }
    if (newPwd !== confirmPwd) {
      setError('两次输入的新密码不一致');
      return;
    }

    setSaving(true);
    const ok = await onPasswordChange(currentPwd, newPwd);
    setSaving(false);

    if (!ok) {
      setError('当前密码不正确或保存失败');
      return;
    }

    setSaved(true);
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">系统设置</h1>
        <p className="text-slate-400 text-sm mt-1">管理员账户与代理配置</p>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Lock className="w-4 h-4 text-purple-400" />
          修改管理员密码
        </h2>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">当前密码</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPwd}
                onChange={e => setCurrentPwd(e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:border-purple-500"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">新密码（至少 6 位）</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPwd}
                onChange={e => setNewPwd(e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:border-purple-500"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">确认新密码</label>
            <input
              type="password"
              value={confirmPwd}
              onChange={e => setConfirmPwd(e.target.value)}
              className="w-full bg-slate-900 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={!currentPwd || !newPwd || !confirmPwd || saving}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-4 py-2 rounded-xl transition-colors font-medium"
          >
            {saved ? <><Check className="w-4 h-4" /> 已保存</> : <><Save className="w-4 h-4" /> {saving ? '保存中...' : '保存密码'}</>}
          </button>
        </div>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-purple-400" />
          代理行为说明
        </h2>
        <div className="space-y-3">
          {[
            { label: 'Key 轮换策略', value: '轮询 + 429/5xx 自动切换', desc: '上游速率限制时自动切下一把 key 继续请求' },
            { label: '接口兼容', value: '官方同路径 /v1/*', desc: '客户端通常只改 Base URL 和 API Key' },
            { label: '存储位置', value: 'Cloudflare KV: PROXY_CONFIG', desc: '供应商、客户端密钥、会话等都写入 KV' },
          ].map(item => (
            <div key={item.label} className="grid grid-cols-3 gap-3 py-2 border-b border-slate-700/30 last:border-0">
              <div className="text-sm text-slate-400">{item.label}</div>
              <div className="text-sm font-medium text-white">{item.value}</div>
              <div className="text-xs text-slate-500">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5">
        <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
          <SettingsIcon className="w-4 h-4 text-purple-400" />
          数据说明
        </h2>
        <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 text-sm text-emerald-300/80">
          <p className="font-medium mb-1">当前版本已接入服务端存储</p>
          <p className="text-xs leading-relaxed text-emerald-300/70">
            管理界面的供应商与客户端密钥通过 /api/admin/* 接口写入 Cloudflare KV（绑定名 PROXY_CONFIG），
            不再保存在浏览器 localStorage。请确认 Pages 项目已正确绑定 KV，否则保存会失败。
          </p>
        </div>
      </div>
    </div>
  );
}