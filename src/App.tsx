import { useEffect, useState } from 'react';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ProvidersManager from './components/ProvidersManager';
import ClientKeysManager from './components/ClientKeysManager';
import Logs from './components/Logs';
import Settings from './components/Settings';
import DeployGuide from './components/DeployGuide';
import { Tab, Provider, ClientKey } from './types';
import { adminLogin, changeAdminPassword, getAdminState, saveAdminState } from './api';

const TOKEN_KEY = 'llmproxy_admin_token';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [providers, setProviders] = useState<Provider[]>([]);
  const [clientKeys, setClientKeys] = useState<ClientKey[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [booting, setBooting] = useState(true);
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    const existingToken = sessionStorage.getItem(TOKEN_KEY);
    if (!existingToken) {
      setBooting(false);
      return;
    }

    void (async () => {
      try {
        const state = await getAdminState(existingToken);
        setToken(existingToken);
        setProviders(state.providers);
        setClientKeys(state.clientKeys);
        setIsAuthenticated(true);
      } catch {
        sessionStorage.removeItem(TOKEN_KEY);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  const handleLogin = async (password: string): Promise<boolean> => {
    try {
      const nextToken = await adminLogin(password);
      const state = await getAdminState(nextToken);
      setToken(nextToken);
      setProviders(state.providers);
      setClientKeys(state.clientKeys);
      setIsAuthenticated(true);
      setSyncError('');
      sessionStorage.setItem(TOKEN_KEY, nextToken);
      return true;
    } catch {
      return false;
    }
  };

  const saveStateRemote = async (nextProviders: Provider[], nextClientKeys: ClientKey[]) => {
    if (!token) return;
    try {
      await saveAdminState(token, { providers: nextProviders, clientKeys: nextClientKeys });
      setSyncError('');
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : '保存到 Cloudflare KV 失败');
    }
  };

  const updateProviders = (nextProviders: Provider[]) => {
    setProviders(nextProviders);
    void saveStateRemote(nextProviders, clientKeys);
  };

  const updateClientKeys = (nextClientKeys: ClientKey[]) => {
    setClientKeys(nextClientKeys);
    void saveStateRemote(providers, nextClientKeys);
  };

  const handlePasswordChange = async (currentPassword: string, newPassword: string): Promise<boolean> => {
    if (!token) return false;
    try {
      await changeAdminPassword(token, currentPassword, newPassword);
      return true;
    } catch {
      return false;
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setToken(null);
    sessionStorage.removeItem(TOKEN_KEY);
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        正在连接 Cloudflare KV...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} onLogout={handleLogout} />

      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-5xl space-y-4">
          {syncError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-4 py-3 text-sm">
              配置未保存到 KV: {syncError}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <Dashboard providers={providers} clientKeys={clientKeys} />
          )}
          {activeTab === 'providers' && (
            <ProvidersManager providers={providers} onChange={updateProviders} />
          )}
          {activeTab === 'clientkeys' && (
            <ClientKeysManager
              clientKeys={clientKeys}
              providers={providers}
              onChange={updateClientKeys}
            />
          )}
          {activeTab === 'logs' && <Logs />}
          {activeTab === 'settings' && (
            <Settings onPasswordChange={handlePasswordChange} />
          )}
          {activeTab === 'guide' && <DeployGuide />}
        </div>
      </main>
    </div>
  );
}