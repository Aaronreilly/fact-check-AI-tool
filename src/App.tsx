import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  Clock,
  Database,
  RefreshCw,
  Globe,
  LayoutDashboard,
  Radio,
  FileSearch,
  Flag,
  BarChart3,
  MessageSquare,
  Settings,
  TrendingUp,
  Bell,
  User,
  Plus,
  Edit,
  Trash2,
  Filter,
  Pause,
  Play,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Send,
  Paperclip,
  Mic,
  RotateCcw,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Image as ImageIcon,
  FileText,
  Brain,
  History,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signInWithRedirect
} from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  query, 
  where,
  orderBy, 
  limit, 
  addDoc, 
  setDoc,
  serverTimestamp,
  doc,
  getDocFromServer,
  Timestamp
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { optimizePost, verifyClaims, chatWithAI } from './services/geminiService';
import { VERIFIED_FACTS, MOCK_REPORTS } from './services/mockData';
import { detectDuplicatePost, clearHashes, optimizePipe } from './services/processingService';
import { verifyClaim } from './services/factCheckService';
import { NewsPost, VerificationResult, PipelineStats, PageType, Fact, UserReport, ManualHistoryItem } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Firebase Error Handling ---

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Components ---

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Try popup first, fallback to redirect if popup is blocked
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.log('Popup failed, trying redirect:', err.message);
      // If popup fails (e.g., blocked), try redirect
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/popup-closed-by-user') {
        try {
          const provider = new GoogleAuthProvider();
          await signInWithRedirect(auth, provider);
        } catch (redirectErr: any) {
          setError('Google login failed: ' + redirectErr.message);
          setIsLoading(false);
        }
      } else {
        setError(err.message || 'Google login failed');
        setIsLoading(false);
      }
    }
  };



  return (
    <div className="min-h-screen flex items-center justify-center sunset-gradient p-6 relative overflow-hidden">
      {/* Shooting Stars Animation */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ x: '100%', y: '-10%', opacity: 0 }}
            animate={{ 
              x: '-100%', 
              y: '110%', 
              opacity: [0, 1, 0] 
            }}
            transition={{ 
              duration: 2 + Math.random() * 2, 
              repeat: Infinity, 
              delay: Math.random() * 5,
              ease: "linear" 
            }}
            className="absolute w-1 h-1 bg-white rounded-full shadow-[0_0_10px_#fff]"
            style={{ 
              top: `${Math.random() * 80}%`, 
              left: `${Math.random() * 100}%`,
              filter: `blur(${Math.random() * 2}px)`
            }}
          />
        ))}
        {/* Floating Particles */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={`p-${i}`}
            initial={{ 
              x: Math.random() * 100 + '%', 
              y: Math.random() * 100 + '%',
              opacity: 0 
            }}
            animate={{ 
              y: [null, '-=100'],
              opacity: [0, 0.3, 0]
            }}
            transition={{ 
              duration: 10 + Math.random() * 10, 
              repeat: Infinity, 
              ease: "linear" 
            }}
            className="absolute w-1 h-1 bg-orange-400/30 rounded-full"
          />
        ))}
      </div>

      {/* Atmospheric Glows */}
      <motion.div 
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/20 rounded-full blur-[120px] pointer-events-none"
      />
      <motion.div 
        animate={{ 
          scale: [1, 1.3, 1],
          opacity: [0.2, 0.4, 0.2]
        }}
        transition={{ duration: 15, repeat: Infinity }}
        className="absolute bottom-1/4 right-1/4 w-[30rem] h-[30rem] bg-purple-600/20 rounded-full blur-[150px] pointer-events-none"
      />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-md w-full glass-dark rounded-[2.5rem] p-10 text-center space-y-6 relative z-10 shadow-2xl"
      >
        <div className="space-y-2">
          <motion.h2 
            layout
            className="text-4xl font-display font-bold text-white tracking-tight"
          >
            {isLogin ? 'Login' : 'Register'}
          </motion.h2>
          <p className="text-slate-400 text-sm font-medium">
            {isLogin ? 'Welcome back to VernacularAI' : 'Start your journey with us'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-left pt-4">
          <AnimatePresence mode="wait">
            {!isLogin && (
              <motion.div
                key="name"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-1.5"
              >
                <div className="relative group">
                  <User className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-orange-400 transition-colors" />
                  <input 
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full pl-8 pr-4 py-3 bg-transparent border-b border-slate-700 text-white text-sm focus:border-orange-500 outline-none transition-all placeholder:text-slate-600"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-1.5">
            <div className="relative group">
              <Mail className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-orange-400 transition-colors" />
              <input 
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full pl-8 pr-4 py-3 bg-transparent border-b border-slate-700 text-white text-sm focus:border-orange-500 outline-none transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="relative group">
              <Lock className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-orange-400 transition-colors" />
              <input 
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-8 pr-12 py-3 bg-transparent border-b border-slate-700 text-white text-sm focus:border-orange-500 outline-none transition-all placeholder:text-slate-600"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <label className="flex items-center gap-2 cursor-pointer hover:text-slate-300 transition-colors">
              <input type="checkbox" className="rounded border-slate-700 bg-slate-800 text-orange-500 focus:ring-orange-500/20" />
              Remember Me
            </label>
            <button type="button" className="hover:text-orange-400 transition-colors">Forget Password</button>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center"
            >
              {error}
            </motion.div>
          )}

          <button 
            type="submit"
            disabled={isLoading || !email || !password}
            className="w-full py-3.5 bg-orange-500 text-white rounded-full font-bold hover:bg-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4 shadow-lg shadow-orange-500/30 active:scale-95"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              isLogin ? 'Log in' : 'Create Account'
            )}
          </button>
        </form>

        <div className="pt-2">
          <p className="text-xs text-slate-400">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="ml-1.5 font-bold text-white hover:text-orange-400 transition-colors"
            >
              {isLogin ? 'Register' : 'Login'}
            </button>
          </p>
        </div>

        <div className="pt-4">
          <button 
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full py-3 bg-slate-800/50 border border-slate-700/50 text-white rounded-xl font-medium hover:bg-slate-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            <Globe className="w-4 h-4 text-orange-400" />
            Continue with Google
          </button>
        </div>
      </motion.div>

      {/* Background Mountains (SVG) */}
      <div className="absolute bottom-0 left-0 w-full h-32 pointer-events-none opacity-40">
        <svg viewBox="0 0 1440 320" className="w-full h-full preserve-3d">
          <path fill="#020617" d="M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,224C672,245,768,267,864,250.7C960,235,1056,181,1152,165.3C1248,149,1344,171,1392,181.3L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </div>
    </div>
  );
};

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  state = { hasError: false, error: null };

  constructor(props: { children: React.ReactNode }) {
    super(props);
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "An unexpected error occurred.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error) errorMessage = `Firestore Error: ${parsed.error}`;
      } catch (e) {
        errorMessage = this.state.error?.message || "Unknown error";
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
          <div className="max-w-md w-full bg-slate-900/50 border border-white/10 rounded-3xl shadow-2xl p-8 text-center space-y-6 backdrop-blur-xl">
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto border border-red-500/20">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Something went wrong</h2>
            <p className="text-slate-400 text-sm leading-relaxed">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-all active:scale-95 shadow-lg shadow-orange-500/20"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

const DiscussionDrawer = ({ post, onClose }: { post: NewsPost, onClose: () => void }) => {
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string, sources?: {title: string, url: string}[]}[]>(() => {
    const saved = localStorage.getItem(`chat_history_${post.id}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [{ role: 'ai', content: `Hello! I'm your AI Fact-Checking assistant. I've analyzed this post from ${post.source}. How can I help you verify its truthness?` }];
      }
    }
    return [
      { role: 'ai', content: `Hello! I'm your AI Fact-Checking assistant. I've analyzed this post from ${post.source}. How can I help you verify its truthness?` }
    ];
  });

  useEffect(() => {
    // Keep only last 20 messages (sliding window)
    const windowedMessages = messages.slice(-20);
    localStorage.setItem(`chat_history_${post.id}`, JSON.stringify(windowedMessages));
  }, [messages, post.id]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg = { role: 'user' as const, content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // Convert history to AI service format
      const history = messages.map(msg => ({
        role: msg.role === 'user' ? 'user' as const : 'model' as const,
        parts: [{ text: msg.content }]
      }));

      const response = await chatWithAI(input, history, post);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: response.text,
        sources: response.sources
      }]);
    } catch (error) {
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: "I'm sorry, I encountered an error while processing your request." 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-y-0 right-0 w-full md:w-[450px] bg-slate-900 shadow-2xl z-[100] flex flex-col border-l border-white/10 backdrop-blur-2xl"
    >
      <div className="p-6 border-b border-white/5 flex justify-between items-center bg-slate-900/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-500/10 rounded-xl">
            <MessageSquare className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h3 className="font-bold text-white">Truth Discussion</h3>
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mt-1">AI Fact-Check Assistant</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors text-slate-400 hover:text-white">
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar" ref={chatContainerRef}>
        <div className="p-4 bg-orange-500/10 rounded-2xl border border-orange-500/20 mb-6">
          <div className="mb-2">
            <p className="text-xs font-bold text-orange-500 uppercase">Discussing Post:</p>
          </div>
          <p className="text-xs text-orange-200 italic leading-relaxed mb-3">"{post.content}"</p>
        </div>

        {messages.map((msg, i) => (
          <div key={i} className={cn(
            "flex flex-col",
            msg.role === 'user' ? "items-end" : "items-start"
          )}>
            <div className={cn(
              "max-w-[90%] p-4 rounded-2xl text-sm shadow-sm",
              msg.role === 'user' 
                ? "bg-orange-500 text-white rounded-tr-none" 
                : "bg-slate-800 text-slate-200 rounded-tl-none border border-white/5"
            )}>
              <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Sources Found:</p>
                  <div className="flex flex-wrap gap-2">
                    {msg.sources.map((source, idx) => (
                      <a 
                        key={idx} 
                        href={source.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-[10px] bg-white/5 px-2 py-1.5 rounded-lg border border-white/10 text-orange-400 hover:text-orange-300 transition-colors flex items-center gap-1"
                      >
                        <Globe className="w-3 h-3" />
                        {source.title.length > 25 ? source.title.substring(0, 25) + '...' : source.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {msg.role === 'ai' && msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10 text-[10px] text-slate-400">
                  Status: <span className={cn(
                    'font-bold px-1.5 py-0.5 rounded',
                    post.status === 'TRUE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                  )}>
                    {post.status}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex gap-1 p-2">
            <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" />
            <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:0.2s]" />
            <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:0.4s]" />
          </div>
        )}
      </div>

      <div className="p-6 border-t border-white/5 bg-slate-900/50 backdrop-blur-xl">
        <div className="relative">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about truthness or context..."
            className="w-full bg-white/5 border border-white/10 rounded-2xl pl-4 pr-12 py-3 text-sm outline-none focus:border-orange-500/50 transition-all text-white placeholder:text-slate-600"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-all active:scale-95 shadow-lg shadow-orange-500/20 disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: PageType, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium",
      active 
        ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20" 
        : "text-slate-500 hover:bg-white/5 hover:text-white"
    )}
  >
    <Icon className="w-5 h-5" />
    <span>{label}</span>
  </button>
);

// --- Main App ---

// --- Manual History Modal ---

interface ManualHistoryModalProps {
  history: ManualHistoryItem[];
  onClose: () => void;
  onSelect: (item: ManualHistoryItem) => void;
}

const ManualHistoryModal: React.FC<ManualHistoryModalProps> = ({ history, onClose, onSelect }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-2xl bg-slate-900 border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="p-8 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500/10 rounded-xl">
              <History className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Fact-Check History</h3>
              <p className="text-xs text-slate-500">Your previous manual verifications</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-4">
          {history.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto">
                <Clock className="w-8 h-8 text-slate-700" />
              </div>
              <p className="text-slate-500 italic">No history yet. Start by verifying a claim!</p>
            </div>
          ) : (
            history.map((item) => (
              <button 
                key={item.id}
                onClick={() => onSelect(item)}
                className="w-full text-left p-4 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all group"
              >
                <div className="flex justify-between items-start gap-4 mb-2">
                  <p className="text-sm text-white font-medium line-clamp-2 flex-1">{item.claim}</p>
                  <span className={cn(
                    "text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider",
                    item.result.isMisinformation ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400"
                  )}>
                    {item.result.isMisinformation ? "Misinformation" : "Authentic"}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    {Math.round(item.result.confidence * 100)}% Confidence
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [activePage, setActivePage] = useState<PageType>('Live Post Feed');
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [factChecks, setFactChecks] = useState<NewsPost[]>([]);
  const [misinformation, setMisinformation] = useState<any[]>([]);
  const [isRunning, setIsRunning] = useState(true);
  const isRunningRef = useRef(isRunning);
  
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);
  const [stats, setStats] = useState<PipelineStats>({
    processedToday: 0,
    misinformationDetected: 0,
    avgProcessingTime: 0,
  });

  // Manual Fact Check State
  const [manualClaim, setManualClaim] = useState('');
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(true);
  const [filterLang, setFilterLang] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isFactCheckRefreshing, setIsFactCheckRefreshing] = useState(false);
  const [manualHistory, setManualHistory] = useState<ManualHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (!user) {
      setManualHistory([]);
      return;
    }

    const q = query(
      collection(db, 'manual_checks'),
      where('userId', '==', user.uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const history: ManualHistoryItem[] = snapshot.docs.map(doc => ({
        id: doc.id,
        claim: doc.data().claim,
        timestamp: doc.data().timestamp?.toDate() || new Date(),
        result: doc.data().result
      }));

      history.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setManualHistory(history);
    }, (error) => {
      console.error("Error fetching manual history:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const fetchFactChecksData = async () => {
    setIsFactCheckRefreshing(true);
    try {
      const response = await fetch('/api/fact-checks');
      const data = await response.json();
      setFactChecks(data);
    } catch (err) {
      console.error("Failed to fetch fact-checks:", err);
    } finally {
      setIsFactCheckRefreshing(false);
    }
  };

  // --- Fact-Check Fetcher ---
  useEffect(() => {
    fetchFactChecksData();
  }, []);

  // --- Firebase Auth ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('Auth state changed:', user ? `User: ${user.email}` : 'No user');
      setUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  // --- Firestore Listeners ---
  useEffect(() => {
    if (!isAuthReady || !user || !isRunning) return;

    // Test connection
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    // Listen for posts
    let unsubscribePosts = () => {};
    if (user) {
      const postsQuery = query(collection(db, 'posts'), orderBy('timestamp', 'desc'), limit(50));
      unsubscribePosts = onSnapshot(postsQuery, (snapshot) => {
        if (snapshot.empty) return;
        const newPosts = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp ? (data.timestamp as Timestamp).toDate() : new Date()
          };
        }) as NewsPost[];
        setPosts(newPosts);
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'posts'));
    }

    // Listen for misinformation
    let unsubscribeMisinfo = () => {};
    if (user) {
      const misinfoQuery = query(collection(db, 'misinformation'), orderBy('timestamp', 'desc'), limit(50));
      unsubscribeMisinfo = onSnapshot(misinfoQuery, (snapshot) => {
        if (snapshot.empty) return;
        const newMisinfo = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp ? (doc.data().timestamp as Timestamp).toDate() : new Date()
        }));
        setMisinformation(newMisinfo);
        setStats(prev => ({
          ...prev,
          misinformationDetected: snapshot.size,
          processedToday: snapshot.size * 5 // Mocking total processed for now
        }));
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'misinformation'));
    }

    return () => {
      unsubscribePosts();
      unsubscribeMisinfo();
    };
  }, [isAuthReady, user, isRunning]);

  const autoAnalyzePost = async (post: NewsPost) => {
    try {
      const response = await chatWithAI(`Analyze this news post for misinformation: "${post.content}"`, []);
      if (response.result) {
        setPosts(prev => prev.map(p => p.id === post.id ? {
          ...p,
          status: response.result?.isMisinformation ? 'FALSE' : 'TRUE',
          verdict: response.result?.isMisinformation ? 'Misinformation' : 'Verified True',
          credibility_score: Math.round(response.result?.confidence * 100)
        } : p));

        // If it's misinformation, also add to the misinformation collection
        if (response.result.isMisinformation) {
          try {
            await addDoc(collection(db, 'misinformation'), {
              claim: post.content,
              source: post.source,
              timestamp: serverTimestamp(),
              isMisinformation: true,
              confidence: response.result.confidence,
              matchedFacts: response.result.matchedFacts
            });
          } catch (e) {
            console.error("Error saving misinformation:", e);
          }
        }
      }
    } catch (error) {
      console.error("Auto-analysis failed:", error);
    }
  };

  // Real-time Live Feed via SSE
  useEffect(() => {
    if (!isRunning || activePage !== 'Live Post Feed') return;

    console.log("[PIPELINE] Initializing SSE stream...");
    const eventSource = new EventSource('/api/posts/stream');

    eventSource.onmessage = async (event) => {
      try {
        const rawPosts = JSON.parse(event.data);
        if (!rawPosts || rawPosts.length === 0) return;

        // Process batch through optimization pipe
        // We pass empty array for existing posts to avoid stale closure issues, 
        // as optimizePipe maintains its own internal deduplication hashes.
        const optimizedBatch = await optimizePipe(rawPosts, []);
        
        if (optimizedBatch.length === 0) return;

        const pendingPosts = optimizedBatch.map((p: any) => ({
          ...p,
          status: 'TRUE' as const,
          timestamp: new Date(p.timestamp)
        }));

        setPosts(prev => {
          const combined = [...pendingPosts, ...prev];
          // Deduplicate by content to ensure UI remains clean
          const unique = Array.from(new Map(combined.map(p => [p.content.toLowerCase().trim(), p])).values());
          return unique.slice(0, 200);
        });

        setStats(prev => ({
          ...prev,
          processedToday: prev.processedToday + pendingPosts.length
        }));
      } catch (err) {
        console.error("[PIPELINE] Stream processing error:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.warn("[PIPELINE] SSE Connection issue. Browser will attempt auto-reconnect.", err);
    };

    return () => {
      console.log("[PIPELINE] Closing SSE stream...");
      eventSource.close();
    };
  }, [isRunning, activePage]);

  const deletePost = (id: string) => {
    setPosts(prev => prev.filter(p => p.id !== id));
  };

  const handleManualCheck = async () => {
    if (!manualClaim) return;
    
    setIsChecking(true);
    setVerificationResult(null);

    try {
      // Use the new verification logic
      const post: NewsPost = {
        id: 'manual-' + Date.now(),
        content: manualClaim,
        language: 'English', // Default
        timestamp: new Date(),
        source: 'Manual Entry',
        status: 'TRUE' as const
      };

      const verified = await verifyClaim(post, factChecks);
      
      const result: VerificationResult = {
        postId: verified.id,
        isMisinformation: verified.status === 'FALSE',
        confidence: verified.confidence || 0.5,
        reasoning: verified.explanation || "No detailed reasoning available.",
        originalClaims: [manualClaim],
        optimizedClaims: [manualClaim],
        matchedFacts: verified.metadata?.factCheckSource ? [verified.metadata.factCheckSource] : [],
        sources: verified.metadata?.factCheckUrl ? [{ title: verified.metadata.factCheckSource || 'Source', url: verified.metadata.factCheckUrl }] : []
      };

      setVerificationResult(result);

      // Add to local state
      const historyItem: ManualHistoryItem = {
        id: post.id,
        claim: manualClaim,
        timestamp: new Date(),
        result: result
      };
      setManualHistory(prev => [historyItem, ...prev]);

      // Save to Firestore if user is logged in
      if (user) {
        try {
          await addDoc(collection(db, 'manual_checks'), {
            claim: manualClaim,
            result: result,
            timestamp: serverTimestamp(),
            userId: user.uid
          });
        } catch (error) {
          console.error("Error saving manual check to Firestore:", error);
        }
      }

      // If AI detected misinformation, store it in Firestore
      if (verified.status === 'FALSE') {
        try {
          await addDoc(collection(db, 'misinformation'), {
            ...verified,
            timestamp: serverTimestamp(),
            detectedBy: 'Manual-Check'
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'misinformation');
        }
      }
    } catch (error) {
      console.error("Manual check failed:", error);
    } finally {
      setIsChecking(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setManualClaim(content);
      };
      reader.readAsText(file);
    }
  };

  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshLiveFeed = async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch('/api/posts?count=50');
      const newPosts = await response.json();
      const mapped = newPosts.map((p: any) => ({ ...p, timestamp: new Date(p.timestamp) }));
      
      if (user) {
        // If logged in, we don't overwrite the whole state, we just add them to Firestore
        // so the listener picks them up. This ensures consistency.
        for (const post of mapped) {
          await setDoc(doc(db, 'posts', post.id), { ...post, timestamp: serverTimestamp() }, { merge: true });
        }
      } else {
        setPosts(mapped);
      }
      clearHashes(); // Clear hashes on manual refresh to allow seeing fresh batch
    } catch (error) {
      console.error("Refresh feed error:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const clearFeed = () => {
    setPosts([]);
    clearHashes();
  };

  const refreshChat = () => {
    setManualClaim('');
    setVerificationResult(null);
  };

  const filteredPosts = useMemo(() => {
    return [...posts].sort((a, b) => {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });
  }, [posts]);

  const renderPage = () => {
    switch (activePage) {
      case 'Live Post Feed':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header with Toggles */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Live Post Feed</h2>
                <p className="text-slate-500 text-sm">Real-time news ingestion and verification pipeline</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button 
                  onClick={() => setIsRunning(!isRunning)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all active:scale-95",
                    isRunning ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  )}
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isRunning ? 'Stop' : 'Start'}
                </button>
              </div>
            </div>

            {/* Feed Table */}
            <div className="bg-slate-900/50 rounded-2xl border border-white/5 shadow-lg backdrop-blur-xl overflow-hidden">
              <div className="p-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                  <h3 className="font-bold text-white">Live Stream</h3>
                </div>
              </div>
              <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
                <table className="w-full text-left">
                  <thead className="bg-white/5 sticky top-0 z-10">
                    <tr className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">
                      <th className="px-6 py-4">Content</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredPosts.map((post) => {
                      if (!post || !post.content) return null;
                      return (
                        <tr key={post.id} className="hover:bg-white/5 transition-colors cursor-pointer group" onClick={() => setSelectedPost(post)}>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-1">
                              <p className="text-sm text-white line-clamp-2">{post.content}</p>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-bold">{post.language}</span>
                                {post.frequency && post.frequency > 1 && (
                                  <span className="text-[10px] bg-orange-500/20 text-orange-400 px-1.5 py-0.5 rounded font-bold">Repeated {post.frequency}x</span>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'Manual Fact Check':
        return (
          <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center space-y-2 relative">
              <h2 className="text-3xl font-bold text-white">Manual Fact Check</h2>
              <p className="text-slate-500">Analyze specific claims, articles, or files using our AI verification engine</p>
              <div className="absolute right-0 top-0 flex gap-2">
                <button 
                  onClick={() => setShowHistory(true)}
                  className="p-2 bg-white/5 border border-white/10 rounded-xl text-slate-400 hover:text-orange-400 transition-all active:scale-95"
                  title="View Fact-Check History"
                >
                  <History className="w-5 h-5" />
                </button>
                <button 
                  onClick={refreshChat}
                  className="p-2 bg-white/5 border border-white/10 rounded-xl text-slate-400 hover:text-orange-400 transition-all active:scale-95"
                  title="Start New Fact Check"
                >
                  <RefreshCw className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="bg-slate-900/50 p-8 rounded-[2.5rem] border border-white/10 shadow-2xl backdrop-blur-xl space-y-6">
              <div className="space-y-4">
                <div className="relative group">
                  <textarea 
                    value={manualClaim}
                    onChange={(e) => setManualClaim(e.target.value)}
                    placeholder="Paste a claim, news headline, or article text here..."
                    className="w-full h-40 bg-white/5 border border-white/10 rounded-3xl p-6 text-white outline-none focus:border-orange-500/50 transition-all resize-none placeholder:text-slate-600"
                  />
                  <div className="absolute bottom-4 right-4 flex gap-2">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="p-3 bg-slate-800 text-slate-400 rounded-2xl hover:text-white transition-all"
                    >
                      <Paperclip className="w-5 h-5" />
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                    <button 
                      onClick={handleManualCheck}
                      disabled={!manualClaim || isChecking}
                      className="px-8 py-3 bg-orange-500 text-white rounded-2xl font-bold hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20 disabled:opacity-50 active:scale-95 flex items-center gap-2"
                    >
                      {isChecking ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                      Verify Claim
                    </button>
                  </div>
                </div>
              </div>

              {verificationResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6 pt-6 border-t border-white/5"
                >
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className={cn(
                      "flex-1 p-6 rounded-3xl border flex flex-col items-center justify-center text-center gap-4",
                      verificationResult.isMisinformation ? "bg-red-500/10 border-red-500/20" : "bg-emerald-500/10 border-emerald-500/20"
                    )}>
                      <div className={cn(
                        "w-16 h-16 rounded-full flex items-center justify-center",
                        verificationResult.isMisinformation ? "bg-red-500 text-white" : "bg-emerald-500 text-white"
                      )}>
                        {verificationResult.isMisinformation ? <ShieldAlert className="w-8 h-8" /> : <ShieldCheck className="w-8 h-8" />}
                      </div>
                      <div>
                        <h4 className={cn("text-2xl font-bold", verificationResult.isMisinformation ? "text-red-400" : "text-emerald-400")}>
                          {verificationResult.isMisinformation ? "Likely Misinformation" : "Likely Authentic"}
                        </h4>
                        <p className="text-slate-500 text-sm mt-1">Confidence Score: {Math.round(verificationResult.confidence * 100)}%</p>
                      </div>
                    </div>

                    <div className="flex-[2] space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white uppercase tracking-widest">AI Reasoning</h4>
                        <button 
                          onClick={() => setShowAnalysis(!showAnalysis)}
                          className="text-xs text-orange-400 hover:underline"
                        >
                          {showAnalysis ? "Hide Details" : "Show Details"}
                        </button>
                      </div>
                      <p className="text-slate-300 text-sm leading-relaxed bg-white/5 p-4 rounded-2xl border border-white/5">
                        {verificationResult.reasoning}
                      </p>
                    </div>
                  </div>

                  {showAnalysis && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Extracted Claims</h5>
                        <div className="space-y-2">
                          {verificationResult.optimizedClaims.map((claim, i) => (
                            <div key={i} className="flex items-start gap-3 p-3 bg-white/5 rounded-xl border border-white/5">
                              <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 flex-shrink-0" />
                              <p className="text-xs text-slate-300">{claim}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Evidence Sources</h5>
                        <div className="space-y-2">
                          {verificationResult.sources?.map((source, i) => (
                            <a 
                              key={i} 
                              href={source.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-all group"
                            >
                              <Globe className="w-4 h-4 text-orange-500" />
                              <span className="text-xs text-slate-300 group-hover:text-white transition-colors line-clamp-1">{source.title}</span>
                              <ArrowUpRight className="w-3 h-3 text-slate-600 ml-auto" />
                            </a>
                          ))}
                          {(!verificationResult.sources || verificationResult.sources.length === 0) && (
                            <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-xs text-slate-500 italic">
                              No external sources matched.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        );

      default:
        return <div className="p-12 text-center text-slate-400 italic">Page under development...</div>;
    }
  };

  if (!isAuthReady) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-orange-500/20 rounded-full" />
          <div className="absolute top-0 left-0 w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin shadow-lg shadow-orange-500/20" />
        </div>
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm font-bold text-white uppercase tracking-[0.2em] animate-pulse">Initializing Systems</p>
          <div className="flex gap-1">
            <div className="w-1 h-1 bg-orange-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
            <div className="w-1 h-1 bg-orange-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
            <div className="w-1 h-1 bg-orange-500 rounded-full animate-bounce" />
          </div>
        </div>
      </div>
    </div>
  );

  if (!user) return <Login />;

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-slate-950 text-slate-200 font-sans selection:bg-orange-500/20 selection:text-orange-200">
        {/* Sidebar */}
        <aside className="w-72 bg-slate-900/50 border-r border-white/5 flex flex-col p-6 space-y-8 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 bg-orange-500 rounded-xl shadow-lg shadow-orange-500/20">
              <ShieldAlert className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-black tracking-tight text-white">VernacularAI</h1>
          </div>

          <nav className="flex-1 space-y-2">
            <SidebarItem icon={Radio} label="Live Post Feed" active={activePage === 'Live Post Feed'} onClick={() => setActivePage('Live Post Feed')} />
            <SidebarItem icon={FileSearch} label="Manual Fact Check" active={activePage === 'Manual Fact Check'} onClick={() => setActivePage('Manual Fact Check')} />
          </nav>

          <div className="pt-6 border-t border-white/5">
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all font-bold text-xs uppercase tracking-widest"
            >
              <RotateCcw className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Nav */}
          <header className="h-20 bg-slate-900/30 border-b border-white/5 px-8 flex items-center justify-end backdrop-blur-md">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-bold text-white">{user.displayName || 'User'}</p>
                  <p className="text-[10px] text-emerald-400 font-bold uppercase">All Systems Optimal</p>
                </div>
                {user.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-10 h-10 rounded-xl object-cover border border-white/10" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-500 border border-white/10">
                    <User className="w-5 h-5" />
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-950">
            {renderPage()}
          </main>
        </div>

        <AnimatePresence>
          {selectedPost && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedPost(null)}
                className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[90]"
              />
              <DiscussionDrawer post={selectedPost} onClose={() => setSelectedPost(null)} />
            </>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showHistory && (
            <ManualHistoryModal 
              history={manualHistory} 
              onClose={() => setShowHistory(false)} 
              onSelect={(item) => {
                setManualClaim(item.claim);
                setVerificationResult(item.result);
                setShowHistory(false);
              }}
            />
          )}
        </AnimatePresence>

        <style dangerouslySetInnerHTML={{ __html: `
          .custom-scrollbar::-webkit-scrollbar {
            width: 6px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: transparent;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 10px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(255, 255, 255, 0.2);
          }
        `}} />
      </div>
    </ErrorBoundary>
  );
}
