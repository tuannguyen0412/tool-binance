import React, { useState, useEffect, useReducer, useCallback } from 'react';
import { Tone, PostStatus, Account, Post, LogEntry, AppConfig } from './types';
import { rewriteContent, spinContent, crawlContentSimulated } from './services/geminiService';
import { sha1, exportToCSV, splitPost } from './utils/helpers';

// --- ICONS ---
const Icons = {
  Home: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  Users: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Edit: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>,
  Play: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>,
  Settings: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.39a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>,
  Refresh: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>,
  Trash: () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  Download: () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
};

// --- MOCK DATA ---
const MOCK_ACCOUNTS: Account[] = [
  { id: 'acc_1', name: 'TraderPro_01', status: 'Active', storageState: '{"cookies":[]}', proxy: { host: '192.168.1.1', port: 8080, protocol: 'http' } },
  { id: 'acc_2', name: 'CryptoNews_VN', status: 'Active', storageState: '{"cookies":[]}' },
];

// --- COMPONENTS ---

const NavButton = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors mb-1 ${active ? 'bg-binance-yellow text-binance-black font-bold' : 'text-gray-400 hover:bg-binance-gray hover:text-white'}`}
  >
    <Icon />
    <span>{label}</span>
  </button>
);

const StatusBadge = ({ status }: { status: string }) => {
  const colors: Record<string, string> = {
    'Draft': 'bg-gray-600 text-white',
    'Queued': 'bg-blue-600 text-white',
    'Publishing': 'bg-yellow-600 text-white',
    'Published': 'bg-green-600 text-white',
    'Failed': 'bg-red-600 text-white',
    'Active': 'bg-green-600 text-white',
    'Inactive': 'bg-gray-600 text-white'
  };
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || 'bg-gray-600'}`}>
      {status}
    </span>
  );
};

// --- MAIN APP ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'accounts' | 'editor' | 'settings'>('dashboard');
  
  // State
  const [accounts, setAccounts] = useState<Account[]>(MOCK_ACCOUNTS);
  const [posts, setPosts] = useState<Post[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [config, setConfig] = useState<AppConfig>({ minDelay: 60, maxDelay: 300, maxRetries: 3, antiSpamTyping: true });
  
  // Editor State
  const [editContent, setEditContent] = useState('');
  const [crawlUrl, setCrawlUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedTone, setSelectedTone] = useState<Tone>(Tone.NORMAL);
  const [spinCount, setSpinCount] = useState(3);

  // Automation Simulation State
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [simulationStep, setSimulationStep] = useState('');

  const addLog = (level: LogEntry['level'], message: string) => {
    setLogs(prev => [{ id: Date.now().toString(), timestamp: new Date(), level, message }, ...prev].slice(0, 100));
  };

  // --- HANDLERS ---

  const handleCrawl = async () => {
    if (!crawlUrl) return;
    setIsGenerating(true);
    addLog('info', `Starting crawl for: ${crawlUrl}`);
    try {
      const content = await crawlContentSimulated(crawlUrl);
      setEditContent(content);
      addLog('success', 'Crawl successful');
    } catch (e: any) {
      addLog('error', `Crawl failed: ${e.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRewrite = async () => {
    if (!editContent) return;
    setIsGenerating(true);
    try {
      const newContent = await rewriteContent(editContent, selectedTone);
      setEditContent(newContent);
      addLog('success', `Rewrote content with tone: ${selectedTone}`);
    } catch (e: any) {
      addLog('error', 'Rewrite failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSpin = async () => {
    if (!editContent) return;
    setIsGenerating(true);
    try {
      const variants = await spinContent(editContent, spinCount);
      // Add variants as new posts immediately
      const newPosts: Post[] = [];
      for (const v of variants) {
        const hash = await sha1(v);
        // Simple duplicate check against current pending posts
        if (!posts.find(p => p.hash === hash)) {
          newPosts.push({
            id: crypto.randomUUID(),
            content: v,
            hash,
            status: PostStatus.DRAFT,
            retryCount: 0
          });
        }
      }
      setPosts(prev => [...prev, ...newPosts]);
      addLog('success', `Generated ${newPosts.length} unique variations.`);
    } catch (e: any) {
      addLog('error', 'Spin failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSplit = () => {
      if(!editContent) return;
      const parts = splitPost(editContent, 300); // 300 char limit example
      const newPosts: Post[] = [];
      parts.forEach(async (p) => {
          newPosts.push({
              id: crypto.randomUUID(),
              content: p,
              hash: await sha1(p),
              status: PostStatus.DRAFT,
              retryCount: 0
          });
      });
      setPosts(prev => [...prev, ...newPosts]);
      addLog('info', `Split content into ${parts.length} posts.`);
  };

  const handleAddToQueue = async () => {
    if (!editContent) return;
    const hash = await sha1(editContent);
    
    // Global Duplicate check
    const isDuplicate = posts.some(p => p.hash === hash);
    if (isDuplicate) {
      addLog('warning', 'Duplicate content detected. Not added.');
      alert('Duplicate content detected!');
      return;
    }

    setPosts(prev => [...prev, {
      id: crypto.randomUUID(),
      content: editContent,
      hash,
      status: PostStatus.QUEUED,
      retryCount: 0,
      scheduledTime: new Date(Date.now() + Math.random() * 3600000) // Random future time for demo
    }]);
    setEditContent('');
    addLog('success', 'Post added to queue');
  };

  // --- AUTOMATION SIMULATION ---
  // In a real app, this connects to a WebSocket/API to trigger Playwright
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;

    if (isAutoRunning) {
      const processQueue = async () => {
        const queuedPosts = posts.filter(p => p.status === PostStatus.QUEUED);
        if (queuedPosts.length === 0) {
          setIsAutoRunning(false);
          setSimulationStep('Queue empty.');
          return;
        }

        const postToPublish = queuedPosts[0];
        const account = accounts[Math.floor(Math.random() * accounts.length)]; // Random account

        setSimulationStep(`Switching to account: ${account.name}...`);
        await new Promise(r => setTimeout(r, 1000));

        setSimulationStep('Opening Binance Square...');
        await new Promise(r => setTimeout(r, 1000));

        if (config.antiSpamTyping) {
            setSimulationStep('Typing content (Human simulation)...');
            await new Promise(r => setTimeout(r, 2000));
        }

        setSimulationStep('Clicking publish...');
        await new Promise(r => setTimeout(r, 800));

        // Update Post Status
        setPosts(prev => prev.map(p => p.id === postToPublish.id ? { ...p, status: PostStatus.PUBLISHED, accountId: account.id } : p));
        addLog('success', `Published post ${postToPublish.id.slice(0,4)} via ${account.name}`);
        
        // Random Delay before next
        const delay = Math.floor(Math.random() * (config.maxDelay - config.minDelay + 1) + config.minDelay);
        setSimulationStep(`Waiting ${delay}s for next post...`);
        // For demo purposes, we speed up the wait significantly
        await new Promise(r => setTimeout(r, 2000)); 
        
        // Loop handled by useEffect trigger on posts change? No, better to just recursive call or simple Interval.
        // For this React effect structure, we'll just toggle state to trigger next.
      };

      timer = setInterval(processQueue, 5000); // Poll every 5s
    } else {
        setSimulationStep('');
    }

    return () => clearInterval(timer);
  }, [isAutoRunning, posts, accounts, config]);


  // --- UI SUB-COMPONENTS ---

  const Dashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-binance-black p-6 rounded-xl border border-binance-gray">
          <h3 className="text-gray-400 mb-2">Active Accounts</h3>
          <div className="text-3xl font-bold text-binance-yellow">{accounts.filter(a => a.status === 'Active').length}</div>
        </div>
        <div className="bg-binance-black p-6 rounded-xl border border-binance-gray">
          <h3 className="text-gray-400 mb-2">Queued Posts</h3>
          <div className="text-3xl font-bold text-white">{posts.filter(p => p.status === PostStatus.QUEUED).length}</div>
        </div>
        <div className="bg-binance-black p-6 rounded-xl border border-binance-gray">
          <h3 className="text-gray-400 mb-2">Published Today</h3>
          <div className="text-3xl font-bold text-green-500">{posts.filter(p => p.status === PostStatus.PUBLISHED).length}</div>
        </div>
      </div>

      {/* Automation Controls */}
      <div className="bg-binance-black p-6 rounded-xl border border-binance-gray flex items-center justify-between">
        <div>
            <h2 className="text-xl font-bold text-white mb-1">Automation Runner</h2>
            <p className="text-sm text-gray-400">Simulates Playwright execution flow (Browser automation requires Node.js backend).</p>
            {simulationStep && <p className="text-binance-yellow mt-2 font-mono text-sm animate-pulse"> > {simulationStep}</p>}
        </div>
        <button 
            onClick={() => setIsAutoRunning(!isAutoRunning)}
            className={`px-6 py-3 rounded-lg font-bold flex items-center gap-2 ${isAutoRunning ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
        >
            {isAutoRunning ? 'Stop Bot' : 'Start Bot'}
        </button>
      </div>

      {/* Recent Logs */}
      <div className="bg-binance-black p-6 rounded-xl border border-binance-gray">
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">System Logs</h3>
            <button onClick={() => exportToCSV(posts)} className="text-xs text-binance-yellow flex items-center gap-1 hover:underline"><Icons.Download /> Export History</button>
        </div>
        <div className="h-64 overflow-y-auto font-mono text-xs space-y-2 bg-binance-dark p-4 rounded border border-binance-gray">
            {logs.length === 0 && <span className="text-gray-600">No logs yet...</span>}
            {logs.map(log => (
                <div key={log.id} className="flex gap-2">
                    <span className="text-gray-500">[{log.timestamp.toLocaleTimeString()}]</span>
                    <span className={`${log.level === 'error' ? 'text-red-500' : log.level === 'success' ? 'text-green-400' : log.level === 'warning' ? 'text-yellow-500' : 'text-blue-300'}`}>
                        {log.level.toUpperCase()}:
                    </span>
                    <span>{log.message}</span>
                </div>
            ))}
        </div>
      </div>
    </div>
  );

  const Editor = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
      {/* Left: Input/AI */}
      <div className="bg-binance-black p-6 rounded-xl border border-binance-gray flex flex-col">
        <h2 className="text-xl font-bold mb-4">Content Creator</h2>
        
        {/* Crawl Input */}
        <div className="flex gap-2 mb-4">
            <input 
                type="text" 
                placeholder="Paste URL to crawl..." 
                className="flex-1 bg-binance-dark border border-binance-gray rounded px-3 py-2 text-sm focus:border-binance-yellow outline-none"
                value={crawlUrl}
                onChange={(e) => setCrawlUrl(e.target.value)}
            />
            <button 
                disabled={isGenerating}
                onClick={handleCrawl}
                className="bg-binance-gray hover:bg-gray-600 px-4 py-2 rounded text-sm"
            >
                Crawl
            </button>
        </div>

        {/* Main Editor */}
        <textarea 
            className="flex-1 bg-binance-dark border border-binance-gray rounded p-4 mb-4 text-sm focus:border-binance-yellow outline-none resize-none"
            placeholder="Type content here or crawl from URL..."
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
        />
        <div className="text-right text-xs text-gray-500 mb-2">
            {editContent.length} chars
        </div>

        {/* AI Tools Toolbar */}
        <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
                <label className="block text-xs text-gray-400 mb-1">Rewrite Tone</label>
                <div className="flex gap-2">
                    <select 
                        value={selectedTone} 
                        onChange={(e) => setSelectedTone(e.target.value as Tone)}
                        className="flex-1 bg-binance-dark border border-binance-gray rounded px-2 py-2 text-sm"
                    >
                        {Object.values(Tone).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <button 
                        onClick={handleRewrite} 
                        disabled={isGenerating}
                        className="bg-blue-600 hover:bg-blue-700 px-3 rounded text-sm"
                    >
                        Rewrite
                    </button>
                </div>
            </div>
            <div>
                 <label className="block text-xs text-gray-400 mb-1">Spin Variations</label>
                 <div className="flex gap-2">
                    <input 
                        type="number" 
                        min="1" max="5" 
                        value={spinCount}
                        onChange={(e) => setSpinCount(Number(e.target.value))}
                        className="w-16 bg-binance-dark border border-binance-gray rounded px-2 py-2 text-sm"
                    />
                    <button 
                        onClick={handleSpin} 
                        disabled={isGenerating}
                        className="flex-1 bg-purple-600 hover:bg-purple-700 px-3 rounded text-sm"
                    >
                        Spin
                    </button>
                 </div>
            </div>
        </div>
        
        <div className="flex gap-2">
            <button onClick={handleSplit} className="flex-1 bg-binance-gray py-2 rounded text-sm hover:bg-gray-600">Split Long Post</button>
            <button onClick={handleAddToQueue} className="flex-1 bg-binance-yellow text-binance-black font-bold py-2 rounded text-sm hover:bg-yellow-400">Add to Queue</button>
        </div>
      </div>

      {/* Right: Queue Preview */}
      <div className="bg-binance-black p-6 rounded-xl border border-binance-gray flex flex-col h-[calc(100vh-140px)]">
        <div className="flex justify-between items-center mb-4">
             <h2 className="text-xl font-bold">Post Queue</h2>
             <button 
                onClick={() => setPosts(posts.filter(p => p.status !== PostStatus.DRAFT))}
                className="text-xs text-red-400 hover:underline"
            >
                Clear Drafts
             </button>
        </div>
       
        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {posts.length === 0 && <div className="text-center text-gray-500 mt-10">Queue is empty</div>}
            {posts.map((post, idx) => (
                <div key={post.id} className="bg-binance-dark p-3 rounded border border-binance-gray group hover:border-binance-yellow transition-colors">
                    <div className="flex justify-between items-start mb-2">
                        <StatusBadge status={post.status} />
                        <div className="flex gap-2">
                            <span className="text-xs text-gray-500">{post.accountId ? 'Assigned' : 'Auto-Assign'}</span>
                            <button 
                                onClick={() => setPosts(prev => prev.filter(p => p.id !== post.id))}
                                className="text-gray-500 hover:text-red-500"
                            >
                                <Icons.Trash />
                            </button>
                        </div>
                    </div>
                    <p className="text-sm text-gray-300 line-clamp-3">{post.content}</p>
                    <div className="mt-2 text-xs text-gray-500 flex justify-between">
                        <span>Hash: {post.hash.substring(0, 6)}...</span>
                        <span>{post.scheduledTime ? new Date(post.scheduledTime).toLocaleTimeString() : 'Unscheduled'}</span>
                    </div>
                </div>
            ))}
        </div>
      </div>
    </div>
  );

  const Accounts = () => (
      <div className="bg-binance-black p-6 rounded-xl border border-binance-gray">
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Account Management</h2>
              <button className="bg-binance-yellow text-binance-black px-4 py-2 rounded font-bold text-sm">+ Add Account</button>
          </div>
          <div className="grid grid-cols-1 gap-4">
              {accounts.map(acc => (
                  <div key={acc.id} className="flex items-center justify-between bg-binance-dark p-4 rounded border border-binance-gray">
                      <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center font-bold text-lg">
                              {acc.name.charAt(0)}
                          </div>
                          <div>
                              <div className="font-bold">{acc.name}</div>
                              <div className="text-xs text-gray-500 font-mono">Proxy: {acc.proxy ? `${acc.proxy.host}:${acc.proxy.port}` : 'Direct'}</div>
                          </div>
                      </div>
                      <div className="flex items-center gap-4">
                          <StatusBadge status={acc.status} />
                          <button className="text-gray-400 hover:text-white">Edit</button>
                      </div>
                  </div>
              ))}
          </div>
      </div>
  );

  return (
    <div className="min-h-screen flex font-sans">
      {/* Sidebar */}
      <div className="w-64 bg-binance-black border-r border-binance-gray flex flex-col p-4">
        <div className="flex items-center gap-2 mb-10 px-2">
           <div className="w-8 h-8 bg-binance-yellow rounded-lg"></div>
           <h1 className="text-xl font-bold tracking-tight">Square<span className="text-binance-yellow">Bot</span></h1>
        </div>
        
        <nav className="flex-1">
          <NavButton icon={Icons.Home} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <NavButton icon={Icons.Edit} label="Content & Queue" active={activeTab === 'editor'} onClick={() => setActiveTab('editor')} />
          <NavButton icon={Icons.Users} label="Accounts" active={activeTab === 'accounts'} onClick={() => setActiveTab('accounts')} />
          <NavButton icon={Icons.Settings} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </nav>
        
        <div className="text-xs text-gray-600 text-center py-4">
            v1.0.0 | Frontend Demo
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-binance-gray flex items-center justify-between px-8 bg-binance-black">
              <h2 className="font-bold text-lg capitalize">{activeTab.replace('-', ' ')}</h2>
              <div className="flex items-center gap-4">
                  <div className="text-xs text-right">
                      <div className="text-gray-400">API Status</div>
                      <div className="text-green-500 font-bold">Online</div>
                  </div>
              </div>
          </header>
          <main className="flex-1 p-8 overflow-y-auto bg-binance-dark">
              {activeTab === 'dashboard' && <Dashboard />}
              {activeTab === 'editor' && <Editor />}
              {activeTab === 'accounts' && <Accounts />}
              {activeTab === 'settings' && <div className="text-gray-400">Settings implementation reserved for production backend config.</div>}
          </main>
      </div>
    </div>
  );
}