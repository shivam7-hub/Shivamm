import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Briefcase, 
  Calendar, 
  Users, 
  Home, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Bookmark, 
  X, 
  ChevronRight, 
  Trophy, 
  TrendingUp, 
  MapPin, 
  Bell, 
  UserPlus, 
  Check, 
  CreditCard,
  ShieldCheck,
  Zap,
  Video,
  Camera,
  Mail,
  Fingerprint,
  LogOut,
  Sparkles,
  FileText,
  Link as LinkIcon,
  BarChart3,
  Plus,
  Edit,
  Trash2,
  MoreVertical,
  Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import InsightAgent from './components/InsightAgent';
import LivenessCheck from './components/LivenessCheck';
import { 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  addDoc,
  deleteDoc,
  getDocs,
  where,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from './lib/firebase';

// --- Types ---
type Section = 'home' | 'events' | 'opportunities' | 'networking' | 'manage';
type UserRole = 'user' | 'ceo';

interface UserState {
  isAuthenticated: boolean;
  hasVerifiedHuman: boolean;
  profileComplete: boolean;
  role: UserRole | null;
  registrations: Record<string, string>;
  saves: Record<string, boolean>;
  applications: Record<string, string>;
}

export default function App() {
  const [section, setSection] = useState<Section>('home');
  const [data, setData] = useState<any>(null);
  const [state, setState] = useState<UserState>({ 
    isAuthenticated: false,
    hasVerifiedHuman: false,
    profileComplete: false,
    role: null,
    registrations: {}, 
    saves: {}, 
    applications: {} 
  });
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [toasts, setToasts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState({ type: 'all', verified: false, price: 'all' });
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applicationData, setApplicationData] = useState({ resumeUrl: '', coverLetter: '' });
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  useEffect(() => {
    setShowPostForm(false);
    setEditingItem(null);
  }, [section]);

  const handleDelete = async (collectionName: string, id: string) => {
    if (!window.confirm('Are you sure you want to delete this content?')) return;
    try {
      await deleteDoc(doc(db, collectionName, id));
      addToast('Deleted successfully', 'success');
    } catch (err) {
      addToast('Deletion failed', 'error');
    }
  };

  // --- Firebase Sync ---
  useEffect(() => {
    // 1. Sync Public Data
    const qEvents = query(collection(db, 'events'));
    const unsubEvents = onSnapshot(qEvents, (snap) => {
      const events = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setData((prev: any) => ({ ...prev, events }));
    }, (err) => console.error("Events Sync Error:", err));

    const qOpps = query(collection(db, 'opportunities'));
    const unsubOpps = onSnapshot(qOpps, (snap) => {
      const opportunities = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setData((prev: any) => ({ ...prev, opportunities }));
    }, (err) => console.error("Opps Sync Error:", err));

    // 2. Auth Listener and Protected Sync
    let unsubRegs: (() => void) | null = null;
    let unsubPeople: (() => void) | null = null;
    let unsubFeed: (() => void) | null = null;
    let unsubPosts: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubRegs) { unsubRegs(); unsubRegs = null; }
      if (unsubPeople) { unsubPeople(); unsubPeople = null; }
      if (unsubFeed) { unsubFeed(); unsubFeed = null; }
      if (unsubPosts) { unsubPosts(); unsubPosts = null; }

      setCurrentUser(user);
      
      if (user) {
        // Fetch User State from Firestore
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setState(prev => ({
            ...prev,
            isAuthenticated: true,
            hasVerifiedHuman: userData.hasVerifiedHuman || false,
            profileComplete: userData.profileComplete || false,
            role: userData.role || 'user'
          }));
        } else {
          // New User
          setState(prev => ({ ...prev, isAuthenticated: true, hasVerifiedHuman: false, profileComplete: false }));
        }

        // Sync Personal Interactions (Only when logged in)
        const qRegs = query(collection(db, 'registrations'), where('userId', '==', user.uid));
        unsubRegs = onSnapshot(qRegs, (snap) => {
          const regs: Record<string, string> = {};
          const apps: Record<string, string> = {};
          snap.docs.forEach(d => {
            const r = d.data();
            if (r.itemType === 'opportunity') apps[r.itemId] = r.timestamp;
            else regs[r.itemId] = r.timestamp;
          });
          setState(prev => ({ ...prev, registrations: regs, applications: apps }));
        }, (err) => console.error("Regs Sync Error:", err));

        // Sync Network Data (Only when logged in)
        const qPeople = query(collection(db, 'people'));
        unsubPeople = onSnapshot(qPeople, (snap) => {
          const people = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setData((prev: any) => ({ 
            ...prev, 
            network: { 
              ...prev?.network, 
              people 
            } 
          }));
        }, (err) => console.error("People Sync Error:", err));

        const qFeed = query(collection(db, 'feed'));
        unsubFeed = onSnapshot(qFeed, (snap) => {
          const feed = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setData((prev: any) => ({
            ...prev,
            network: {
              ...prev?.network,
              feed
            }
          }));
        }, (err) => console.error("Feed Sync Error:", err));

        const qPosts = query(collection(db, 'networking_posts'));
        unsubPosts = onSnapshot(qPosts, (snap) => {
          const posts = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setData((prev: any) => ({
            ...prev,
            network: {
              ...prev?.network,
              companyPosts: posts.filter((p: any) => p.company),
              opportunityPosts: posts.filter((p: any) => !p.company)
            }
          }));
        }, (err) => console.error("Posts Sync Error:", err));

        // Set up local data for Me
        setData((prev: any) => ({
          ...prev,
          network: {
            ...prev?.network,
            me: {
              name: user.displayName || 'Alex Reed',
              role: 'Member',
              avatar: user.photoURL || `https://picsum.photos/seed/${user.uid}/200/200`,
              connections: 0,
              verified: true
            }
          }
        }));
      } else {
        setState({ 
          isAuthenticated: false,
          hasVerifiedHuman: false,
          profileComplete: false,
          registrations: {}, 
          saves: {}, 
          applications: {} 
        });
      }
      setLoading(false);
    });

    return () => {
      unsubEvents();
      unsubOpps();
      unsubAuth();
      if (unsubRegs) unsubRegs();
      if (unsubPeople) unsubPeople();
      if (unsubFeed) unsubFeed();
      if (unsubPosts) unsubPosts();
    };
  }, []);

  // --- Actions ---
  const addToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  const handleRegister = async (item: any) => {
    if (item.price !== 'Free' && !showPayModal) {
      setShowPayModal(true);
      return;
    }
    
    if (!currentUser) return;

    try {
      const receipt = `RX-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      await addDoc(collection(db, 'registrations'), {
        userId: currentUser.uid,
        itemId: item.id,
        itemType: 'event',
        timestamp: new Date().toISOString(),
        receipt
      });
      addToast(`Registered successfully! Receipt: ${receipt}`, 'success');
      setShowPayModal(false);
    } catch (err) {
      addToast('Registration failed', 'error');
    }
  };

  const handleApply = async (item: any) => {
    if (!currentUser) return;
    setSelectedItem(item);
    setShowApplyModal(true);
  };

  const submitApplication = async () => {
    if (!currentUser || !selectedItem) return;
    try {
      const receipt = `APP-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      await addDoc(collection(db, 'registrations'), {
        userId: currentUser.uid,
        itemId: selectedItem.id,
        itemType: 'opportunity',
        timestamp: new Date().toISOString(),
        receipt,
        resumeUrl: applicationData.resumeUrl,
        coverLetter: applicationData.coverLetter
      });
      addToast(`Application submitted! Ref: ${receipt}`, 'success');
      setShowApplyModal(false);
      setApplicationData({ resumeUrl: '', coverLetter: '' });
    } catch (err) {
      addToast('Application failed', 'error');
    }
  };

  const handleSave = async (item: any) => {
    const newSave = !state.saves[item.id];
    setState(prev => ({ ...prev, saves: { ...prev.saves, [item.id]: newSave } }));
    addToast(newSave ? 'Saved to bookmarks' : 'Removed from bookmarks');
  };

  const handleCancel = async (item: any) => {
    if (!currentUser) return;
    try {
      const q = query(
        collection(db, 'registrations'), 
        where('userId', '==', currentUser.uid),
        where('itemId', '==', item.id)
      );
      const snap = await getDocs(q);
      const promises = snap.docs.map(d => deleteDoc(d.ref));
      await Promise.all(promises);
      addToast('Action cancelled', 'info');
    } catch (err) {
      addToast('Cancellation failed', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      addToast('Logged out successfully');
    } catch (err) {
      addToast('Logout failed', 'error');
    }
  };

  // --- Filtered Data ---
  const filteredItems = useMemo(() => {
    if (!data) return [];
    let items = section === 'events' ? data.events : data.opportunities;
    
    return items.filter((item: any) => {
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.tags.some((t: string) => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesType = activeFilters.type === 'all' || item.type === activeFilters.type;
      const matchesVerified = !activeFilters.verified || item.verified;
      const matchesPrice = activeFilters.price === 'all' || 
                         (activeFilters.price === 'free' ? item.price === 'Free' : item.price !== 'Free');
      
      return matchesSearch && matchesType && matchesVerified && matchesPrice;
    });
  }, [data, section, searchQuery, activeFilters]);

  if (loading) return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white font-sans">
      <Zap className="w-12 h-12 text-blue-500 animate-pulse mb-4" />
      <div className="text-sm uppercase tracking-widest text-blue-400 font-medium">Initializing Hirex Engine</div>
    </div>
  );

  if (!state.isAuthenticated || !state.hasVerifiedHuman || !state.profileComplete) {
    return (
      <div className="min-h-screen bg-bg-deep text-text-main selection:bg-accent-blue/30 selection:text-white font-sans overflow-x-hidden flex items-center justify-center">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute inset-0" style={{ backgroundImage: 'var(--background-image-frosted)' }} />
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-accent-blue/10 blur-[150px] rounded-full animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-purple-500/10 blur-[150px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
        </div>
        
        <AuthFlow state={state} setState={setState} addToast={addToast} setData={setData} currentUser={currentUser} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-deep text-text-main selection:bg-accent-blue/30 selection:text-white font-sans overflow-x-hidden">
      {/* --- Background Effects --- */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-0" style={{ backgroundImage: 'var(--background-image-frosted)' }} />
      </div>

      {/* --- Navigation --- */}
      <nav className="sticky top-0 z-50 backdrop-blur-[20px] bg-glass border-glass-border border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <h1 className="text-2xl font-black tracking-tighter bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent flex items-center gap-2">
              <span className="bg-accent-blue w-8 h-8 rounded-lg flex items-center justify-center text-white">H</span>
              HIREX
            </h1>
            <div className="hidden md:flex items-center gap-1">
              {[
                { id: 'home', icon: Home, label: state.role === 'ceo' ? 'Dashboard' : 'Home' },
                { id: 'events', icon: Calendar, label: state.role === 'ceo' ? 'Events' : 'Events' },
                { id: 'opportunities', icon: Briefcase, label: state.role === 'ceo' ? 'Opportunities' : 'Opportunities' },
                { id: 'networking', icon: Users, label: 'Networking' }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id as Section)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    section === item.id 
                    ? 'bg-accent-blue text-white shadow-lg shadow-accent-blue/20' 
                    : 'text-text-muted hover:text-text-main hover:bg-white/5'
                  }`}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative group hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent-blue transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search events, jobs, or connections..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white/5 border border-glass-border rounded-xl py-2 pl-10 pr-4 text-sm w-48 lg:w-64 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all"
              />
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-text-muted hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
            <div className="flex items-center gap-2 pl-4 border-l border-glass-border ml-2 font-sans">
              <img src={data?.network.me.avatar} referrerPolicy="no-referrer" className="w-8 h-8 rounded-full border border-glass-border" alt="Avatar" />
              <span className="text-sm font-bold hidden sm:block">{data?.network.me.name}</span>
            </div>
          </div>
        </div>
      </nav>

      {/* --- Main Content --- */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <AnimatePresence mode="wait">
          {section === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              {/* Hero Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { label: state.role === 'ceo' ? 'Total Applications' : 'Active Opportunities', value: state.role === 'ceo' ? '42' : '1,284', icon: Briefcase, color: 'text-accent-blue', bg: 'bg-accent-blue/10' },
                  { label: state.role === 'ceo' ? 'Event RSVPs' : 'Live Events', value: state.role === 'ceo' ? '128' : '42', icon: Calendar, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                  { label: 'Network Reach', value: '842', icon: Users, color: 'text-accent-green', bg: 'bg-accent-green/10' }
                ].map((stat, i) => (
                  <div key={i} className="frosted-glass p-6 rounded-2xl flex items-center justify-between group hover:border-white/20 transition-all">
                    <div>
                      <div className="text-text-muted text-xs font-black uppercase tracking-widest mb-1">{stat.label}</div>
                      <div className="text-3xl font-bold tracking-tight text-white">{stat.value}</div>
                    </div>
                    <div className={`p-3 rounded-xl ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform`}>
                      <stat.icon size={24} />
                    </div>
                  </div>
                ))}
              </div>

              {state.role === 'ceo' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-8">
                    <ManageHub mode="news" currentUser={currentUser} addToast={addToast} />
                  </div>
                  <div className="lg:col-span-4 space-y-6">
                    <div className="frosted-glass p-6 rounded-2xl">
                      <h3 className="text-lg font-black text-white uppercase tracking-tighter mb-4 flex items-center gap-2">
                        <BarChart3 size={20} className="text-accent-blue" /> Hiring Insights
                      </h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-text-muted font-medium">Profile Views</span>
                          <span className="text-sm text-white font-bold">1,204</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-accent-blue h-full w-[65%]" />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-text-muted font-medium">Candidate Match</span>
                          <span className="text-sm text-white font-bold">84%</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-purple-500 h-full w-[84%]" />
                        </div>
                      </div>
                    </div>
                    <div className="frosted-glass p-6 rounded-2xl relative overflow-hidden group">
                      <div className="absolute inset-0 bg-accent-blue/10 scale-150 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
                      <h3 className="text-lg font-black text-white uppercase tracking-tighter mb-2 relative z-10">Premium Protocol</h3>
                      <p className="text-xs text-text-muted mb-4 relative z-10 font-medium">Upgrade to Platinum to unlock AI-assisted candidate screening and priority broadcasting.</p>
                      <button className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-black uppercase tracking-widest border border-white/10 transition-all relative z-10">Upgrade Now</button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Welcome Banner */}
                  <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-accent-blue to-purple-600 p-8 md:p-12 shadow-2xl shadow-blue-500/10 border border-white/10">
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
                    <div className="relative z-10 max-w-2xl">
                      <h2 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tighter leading-tight uppercase">Elevate your professional journey with Hirex.</h2>
                      <p className="text-blue-50 text-lg mb-8 leading-relaxed font-medium opacity-90">Discover exclusive hackathons, premium job roles, and a community of high-achievers. Your next chapter starts here.</p>
                      <div className="flex flex-wrap gap-4">
                        <button 
                          onClick={() => setSection('opportunities')}
                          className="bg-white text-accent-blue px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-50 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-white/10"
                        >
                          Find Work <ArrowRight size={20} />
                        </button>
                        <button 
                          onClick={() => setSection('events')}
                          className="bg-white/10 backdrop-blur-xl border border-white/20 text-white px-6 py-3 rounded-xl font-bold hover:bg-white/20 transition-all hover:scale-105 active:scale-95"
                        >
                          Browse Events
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-black text-text-main flex items-center gap-2 uppercase tracking-tighter">
                          <TrendingUp className="text-accent-blue" /> Highly Recommended
                        </h3>
                        <button onClick={() => setSection('opportunities')} className="text-accent-blue hover:text-text-main text-xs font-black uppercase tracking-widest transition-colors underline decoration-accent-blue/30 underline-offset-4">View All</button>
                      </div>
                      <div className="space-y-4">
                        {(data?.opportunities || []).slice(0, 3).map((item: any) => (
                          <div 
                            key={item.id}
                            onClick={() => setSelectedItem(item)}
                            className="frosted-glass p-4 rounded-xl flex items-center gap-4 hover:bg-white/10 hover:border-white/20 cursor-pointer transition-all group"
                          >
                            <div className="w-12 h-12 rounded-lg bg-accent-blue/10 flex items-center justify-center text-accent-blue group-hover:scale-105 transition-transform">
                              <Briefcase size={24} />
                            </div>
                            <div className="flex-1">
                              <div className="font-bold text-text-main mb-1 group-hover:text-accent-blue transition-colors">{item.title}</div>
                              <div className="text-xs text-text-muted flex items-center gap-2">
                                <span>{item.company}</span>
                                <span>•</span>
                                <span className="font-mono">{item.salary}</span>
                              </div>
                            </div>
                            <ChevronRight className="text-slate-600 group-hover:text-text-main transition-colors" size={20} />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-black text-text-main flex items-center gap-2 uppercase tracking-tighter">
                          <Calendar className="text-purple-500" /> Featured Events
                        </h3>
                        <button onClick={() => setSection('events')} className="text-purple-400 hover:text-text-main text-xs font-black uppercase tracking-widest transition-colors underline decoration-purple-500/30 underline-offset-4">View All</button>
                      </div>
                      <div className="space-y-4">
                        {(data?.events || []).slice(0, 3).map((item: any) => (
                          <div 
                            key={item.id}
                            onClick={() => setSelectedItem(item)}
                            className="frosted-glass p-4 rounded-xl flex items-center gap-4 hover:bg-white/10 hover:border-white/20 cursor-pointer transition-all group"
                          >
                            <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500 group-hover:scale-105 transition-transform">
                              <Trophy size={24} />
                            </div>
                            <div className="flex-1">
                              <div className="font-bold text-text-main mb-1 group-hover:text-purple-400 transition-colors uppercase tracking-tight">{item.title}</div>
                              <div className="text-xs text-text-muted flex items-center gap-2">
                                <span>{item.date}</span>
                                <span>•</span>
                                <span className={`font-black tracking-widest uppercase ${item.price === 'Free' ? 'text-accent-green' : 'text-amber-500'}`}>{item.price}</span>
                              </div>
                            </div>
                            <ChevronRight className="text-slate-600 group-hover:text-text-main transition-colors" size={20} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {(section === 'events' || section === 'opportunities') && (
            <motion.div 
              key={section}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {showPostForm ? (
                <div className="py-2">
                  <ManageHub 
                    mode={section === 'events' ? 'event' : 'opportunity'} 
                    currentUser={currentUser} 
                    addToast={addToast} 
                    editingItem={editingItem}
                    onClose={() => { setShowPostForm(false); setEditingItem(null); }}
                  />
                </div>
              ) : (
                <>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 frosted-glass p-6 rounded-2xl">
                    <div>
                      <h2 className="text-2xl font-black text-white capitalize tracking-tight uppercase">{section}</h2>
                      <p className="text-text-muted text-sm font-medium italic">Curated list of premium {section} just for you.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex gap-2">
                        <select 
                          value={activeFilters.price}
                          onChange={(e) => setActiveFilters(prev => ({ ...prev, price: e.target.value }))}
                          className="bg-white/5 border border-glass-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue text-text-main"
                        >
                          <option value="all" className="bg-bg-deep">All Prices</option>
                          <option value="free" className="bg-bg-deep">Free Only</option>
                          <option value="paid" className="bg-bg-deep">Premium/Paid</option>
                        </select>
                        <label className="flex items-center gap-2 bg-white/5 border border-glass-border rounded-xl px-4 py-2 text-sm cursor-pointer hover:bg-white/10 transition-colors">
                          <input 
                            type="checkbox" 
                            className="accent-accent-blue"
                            checked={activeFilters.verified}
                            onChange={(e) => setActiveFilters(prev => ({ ...prev, verified: e.target.checked }))}
                          />
                          <span className="font-semibold">Verified Only</span>
                        </label>
                      </div>

                      {state.role === 'ceo' && (
                        <button 
                          onClick={() => setShowPostForm(true)}
                          className="bg-accent-blue hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-accent-blue/20"
                        >
                          <Plus size={18} /> Post {section === 'events' ? 'Event' : 'Opportunity'}
                        </button>
                      )}
                    </div>
                  </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(filteredItems || []).map((item: any) => (
                  <motion.div
                    layout
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className="group frosted-glass p-6 rounded-2xl hover:bg-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-accent-blue/10 transition-all cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className={`p-2.5 rounded-xl ${section === 'events' ? 'bg-purple-500/10 text-purple-500' : 'bg-accent-blue/10 text-accent-blue'}`}>
                        {item.type === 'webinar' ? <Video size={20} /> : (section === 'events' ? <Calendar size={20} /> : <Briefcase size={20} />)}
                      </div>
                      <div className="flex items-center gap-2">
                        {state.role === 'ceo' && (
                          <div className="flex items-center bg-black/40 rounded-lg p-0.5 border border-white/10 mr-1">
                            <button 
                              onClick={(e) => { e.stopPropagation(); setEditingItem(item); setShowPostForm(true); }}
                              className="p-1.5 hover:text-accent-blue transition-colors rounded-md"
                              title="Edit"
                            >
                              <Edit size={14} />
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); handleDelete(section === 'events' ? 'events' : 'opportunities', item.id); }}
                              className="p-1.5 hover:text-red-500 transition-colors rounded-md"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                        {item.verified && <div className="text-[10px] font-black uppercase tracking-wider bg-accent-blue/20 text-blue-400 px-2 py-1 rounded">Verified</div>}
                        <div className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded ${item.price === 'Free' ? 'bg-accent-green/20 text-accent-green' : 'bg-amber-500/20 text-amber-500'}`}>
                          {item.price}
                        </div>
                      </div>
                    </div>
                    <h4 className="text-lg font-bold text-text-main mb-2 group-hover:text-accent-blue transition-colors line-clamp-1">{item.title}</h4>
                    <p className="text-text-muted text-sm mb-4 line-clamp-2 min-h-[40px] leading-relaxed">{item.description}</p>
                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {(item.tags || []).map((tag: string) => (
                        <span key={tag} className="text-[10px] font-black uppercase tracking-tighter bg-white/5 text-text-muted px-2.5 py-1 rounded border border-white/5">{tag}</span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs text-text-muted border-t border-glass-border pt-4">
                      <div className="flex items-center gap-1">
                        <MapPin size={12} /> {item.location}
                      </div>
                      <div className="flex items-center gap-1 font-bold text-text-main font-mono">
                        {section === 'events' ? item.date : item.salary}
                      </div>
                    </div>
                    
                    {state.saves[item.id] && (
                      <div className="absolute top-0 right-12 translate-y-[-50%] p-1.5 bg-accent-blue rounded-full text-white shadow-lg">
                        <Bookmark size={12} fill="currentColor" />
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
              
              {filteredItems.length === 0 && (
                <div className="py-20 text-center">
                  <div className="text-slate-500 mb-2">No matches found for your criteria.</div>
                  <button onClick={() => { setSearchQuery(''); setActiveFilters({ type: 'all', verified: false, price: 'all' }); }} className="text-blue-500 font-bold hover:underline">Clear all filters</button>
                </div>
              )}
            </>
          )}
        </motion.div>
      )}

          {section === 'networking' && (
            <motion.div 
              key="networking"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Left Column - News Feed */}
              <div className="lg:col-span-8 space-y-8">
                {/* Live Ticker */}
                <div className="bg-black/30 backdrop-blur-xl border border-glass-border rounded-xl p-4 overflow-hidden">
                  <div className="flex items-center gap-4">
                    <div className="bg-red-500 text-white text-[10px] font-black px-2 py-1 rounded animate-pulse shrink-0 tracking-tighter">LIVE</div>
                    <div className="flex-1 overflow-hidden font-mono text-accent-green">
                      <div className="flex animate-marquee whitespace-nowrap gap-12">
                        {(data?.network?.feed || []).map((news: any, i: number) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className="text-text-muted text-[10px] font-black uppercase tracking-widest">{news.category}</span>
                            <span className="text-text-main text-sm font-medium">{news.title}</span>
                            <span className={news.ticker?.includes('+') ? 'text-accent-green' : 'text-red-500'}>{news.ticker}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* News Cards */}
                <div className="space-y-6">
                  {(data?.network?.feed || []).map((news: any) => (
                    <div 
                      key={news.id} 
                      className="frosted-glass p-6 rounded-2xl group transition-all hover:bg-white/10 relative overflow-hidden"
                    >
                      <div className={`absolute top-0 right-0 w-32 h-32 opacity-10 pointer-events-none blur-3xl rounded-full ${news.category === 'markets' ? 'bg-accent-green' : 'bg-accent-blue'}`} />
                      <div className="flex items-center justify-between mb-4">
                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${news.category === 'markets' ? 'bg-accent-green/10 text-accent-green' : 'bg-accent-blue/10 text-accent-blue'}`}>
                          {news.category}
                        </span>
                        <span className="text-[10px] font-black uppercase text-text-muted tracking-widest">Breaking Now</span>
                      </div>
                      <h4 className="text-xl font-bold text-text-main mb-4 leading-tight group-hover:text-accent-blue transition-colors uppercase tracking-tight">{news.title}</h4>
                      <div className="flex items-center justify-between border-t border-white/5 pt-4">
                        <div className="flex -space-x-2">
                          {[1, 2, 3].map(i => <img key={i} src={`https://picsum.photos/seed/${i + news.id}/32/32`} referrerPolicy="no-referrer" className="w-6 h-6 rounded-full border-2 border-bg-deep" alt="Audience" />)}
                          <div className="w-6 h-6 rounded-full bg-glass border-2 border-bg-deep flex items-center justify-center text-[10px] text-text-muted font-black">+12</div>
                        </div>
                        <button className="text-accent-blue hover:text-text-main transition-colors text-xs font-black uppercase tracking-widest flex items-center gap-1">Read Impact <ArrowRight size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column - Profile & Connections */}
              <div className="lg:col-span-4 space-y-8">
                {/* My Profile */}
                <div className="frosted-glass rounded-2xl p-6 text-center">
                  <div className="relative inline-block mb-4">
                    <img src={data?.network.me.avatar} referrerPolicy="no-referrer" className="w-24 h-24 rounded-full border-4 border-glass-border" alt="Profile" />
                    <div className="absolute bottom-1 right-1 bg-accent-green w-5 h-5 rounded-full border-4 border-bg-deep" />
                  </div>
                  <h3 className="text-xl font-bold text-text-main flex items-center justify-center gap-1">
                    {data?.network.me.name} <CheckCircle2 size={16} className="text-accent-blue" />
                  </h3>
                  <p className="text-text-muted text-sm mb-4 font-medium italic">{data?.network.me.role}</p>
                  <div className="grid grid-cols-2 gap-4 border-t border-glass-border pt-4">
                    <div>
                      <div className="text-text-main font-bold">{data?.network.me.connections}</div>
                      <div className="text-[10px] text-text-muted uppercase tracking-widest font-black">Connections</div>
                    </div>
                    <div>
                      <div className="text-text-main font-bold">428</div>
                      <div className="text-[10px] text-text-muted uppercase tracking-widest font-black">Views</div>
                    </div>
                  </div>
                </div>

                {/* People You May Know */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted px-2">Discovery Protocol — Expand Your Hive</h3>
                  {(data?.network?.people || []).filter((p: any) => p.status !== 'connected').map((person: any) => (
                    <div key={person.id} className="frosted-glass rounded-xl p-4 flex items-center gap-3 hover:bg-white/10 transition-all group">
                      <img src={person.avatar} referrerPolicy="no-referrer" className="w-10 h-10 rounded-full grayscale group-hover:grayscale-0 transition-all border border-glass-border shadow-lg" alt="Person" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-text-main truncate uppercase tracking-tight">{person.name}</div>
                        <div className="text-[10px] text-text-muted truncate leading-tight font-medium italic">{person.role}</div>
                      </div>
                      <button 
                        className={`shrink-0 p-2 rounded-xl transition-all ${
                          person.status === 'connected' ? 'bg-accent-green/10 text-accent-green' :
                          person.status === 'incoming' ? 'bg-accent-blue text-white shadow-lg shadow-accent-blue/20' :
                          'bg-white/5 text-text-muted hover:text-text-main'
                        }`}
                      >
                        {person.status === 'connected' ? <Check size={16} /> :
                         person.status === 'incoming' ? <Bell size={16} /> :
                         <UserPlus size={16} />}
                      </button>
                    </div>
                  ))}
                  <button className="w-full py-4 text-[10px] text-text-muted font-black uppercase tracking-[0.3em] hover:text-accent-blue transition-colors border-t border-glass-border mt-4">Expand Network</button>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* --- Details Drawer --- */}
      <AnimatePresence>
        {selectedItem && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedItem(null)}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-xl bg-slate-900/40 backdrop-blur-[40px] border-l border-glass-border shadow-2xl z-[70] overflow-y-auto"
            >
              <div className="p-8">
                <button 
                  onClick={() => setSelectedItem(null)}
                  className="mb-8 p-2 hover:bg-white/10 rounded-full transition-colors text-text-main"
                >
                  <X size={24} />
                </button>
                
                <div className="mb-8">
                  <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded inline-block mb-4 ${selectedItem.type === 'hackathon' || selectedItem.type === 'workshop' || selectedItem.type === 'webinar' ? 'bg-purple-500/20 text-purple-400' : 'bg-accent-blue/20 text-accent-blue'}`}>
                    {selectedItem.type}
                  </span>
                  <h2 className="text-3xl font-black text-text-main mb-2 leading-tight uppercase tracking-tight">{selectedItem.title}</h2>
                  <div className="flex items-center gap-4 text-text-muted font-medium">
                    <div className="flex items-center gap-1.5"><MapPin size={16} /> {selectedItem.location}</div>
                    <div className="flex items-center gap-1.5 font-mono"><Clock size={16} /> {selectedItem.date || selectedItem.salary}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="frosted-glass p-4 rounded-xl">
                    <div className="text-[10px] text-text-muted uppercase tracking-widest mb-1 font-black">{selectedItem.organizer ? 'Organizer' : 'Company'}</div>
                    <div className="text-text-main font-bold">{selectedItem.organizer || selectedItem.company}</div>
                  </div>
                  <div className="frosted-glass p-4 rounded-xl">
                    <div className="text-[10px] text-text-muted uppercase tracking-widest mb-1 font-black">Verification</div>
                    <div className="flex items-center gap-1.5 text-accent-green font-bold uppercase tracking-widest text-[10px]">
                      <ShieldCheck size={16} /> Secure Protocol
                    </div>
                  </div>
                </div>

                <div className="prose prose-invert max-w-none mb-12">
                  <p className="text-text-main/80 leading-relaxed text-lg italic">"{selectedItem.description}"</p>
                </div>

                <div className="sticky bottom-0 bg-transparent backdrop-blur-none pt-8 pb-4 space-y-4">
                  <div className="flex gap-4">
                    {state.registrations[selectedItem.id] || state.applications[selectedItem.id] ? (
                      <button 
                        onClick={() => handleCancel(selectedItem)}
                        className="flex-1 bg-red-500/10 hover:bg-red-500 transition-all text-red-500 hover:text-white py-4 rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2"
                      >
                        Revoke Access
                      </button>
                    ) : (
                      <button 
                        onClick={() => {
                          const isHiring = ['job', 'internship', 'freelance'].includes(selectedItem.type);
                          if (isHiring) {
                            handleApply(selectedItem);
                          } else if (selectedItem.price === 'Free') {
                            section === 'events' ? handleRegister(selectedItem) : handleApply(selectedItem);
                          } else {
                            setShowPayModal(true);
                          }
                        }}
                        className="flex-1 bg-gradient-to-r from-accent-blue to-purple-600 hover:scale-[1.02] active:scale-95 transition-all text-white py-4 rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-accent-blue/20"
                      >
                        {['job', 'internship', 'freelance'].includes(selectedItem.type) ? 'Apply Now' : (selectedItem.price === 'Free' ? 'Join Now' : `Unlock for ${selectedItem.price}`)} <ArrowRight size={20} />
                      </button>
                    )}
                    <button 
                      onClick={() => handleSave(selectedItem)}
                      className={`p-4 rounded-xl border border-glass-border transition-all ${state.saves[selectedItem.id] ? 'bg-accent-blue border-accent-blue text-white shadow-lg' : 'text-text-main hover:bg-white/10'}`}
                    >
                      <Bookmark fill={state.saves[selectedItem.id] ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <p className="text-center text-[10px] text-text-muted uppercase tracking-widest font-black opacity-60">Verified by Hirex Trust Protocol v3.0</p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* --- Application Modal --- */}
      <AnimatePresence>
        {showApplyModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowApplyModal(false)}
              className="absolute inset-0 bg-slate-950/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg frosted-glass rounded-[2rem] p-8 shadow-2xl border border-glass-border overflow-hidden"
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-2xl font-black tracking-tighter text-white uppercase">Submit Application</h3>
                    <p className="text-text-muted text-sm font-medium italic">Apply for: {selectedItem?.title}</p>
                  </div>
                  <FileText className="text-accent-blue" size={32} />
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2 block px-1">Resume Link (PDF/Drive)</label>
                    <div className="relative">
                      <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
                      <input 
                        type="url" 
                        required
                        placeholder="https://drive.google.com/..."
                        value={applicationData.resumeUrl}
                        onChange={e => setApplicationData(prev => ({ ...prev, resumeUrl: e.target.value }))}
                        className="w-full bg-white/5 border border-glass-border rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2 block px-1">Cover Letter / Pitch</label>
                    <textarea 
                      placeholder="Why are you a good fit for this role?"
                      rows={4}
                      value={applicationData.coverLetter}
                      onChange={e => setApplicationData(prev => ({ ...prev, coverLetter: e.target.value }))}
                      className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all resize-none font-medium"
                    />
                  </div>

                  <div className="pt-4 flex flex-col gap-4">
                    <button 
                      onClick={submitApplication}
                      disabled={!applicationData.resumeUrl}
                      className="w-full bg-gradient-to-r from-accent-blue to-purple-600 text-white font-black uppercase tracking-widest py-4 rounded-2xl shadow-xl shadow-accent-blue/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                      Submit Protocol <ArrowRight size={20} />
                    </button>
                    <button 
                      onClick={() => setShowApplyModal(false)}
                      className="w-full py-2 text-text-muted font-bold text-xs uppercase tracking-widest hover:text-white transition-colors"
                    >
                      Cancel Application
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent-blue/10 blur-[80px] rounded-full pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/10 blur-[80px] rounded-full pointer-events-none" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- Checkout Modal --- */}
      <AnimatePresence>
        {showPayModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPayModal(false)}
              className="absolute inset-0 bg-slate-950/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] overflow-hidden font-sans"
            >
              {/* Razorpay Header Style */}
              <div className="bg-[#3399cc] p-6 text-white flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-white text-[#3399cc] px-1 rounded font-bold text-xs uppercase">H</span>
                    <span className="font-bold tracking-tight text-lg">Hirex Payments</span>
                  </div>
                  <div className="text-[10px] opacity-80 font-medium uppercase tracking-[0.1em]">Payment ID: pay_{Math.random().toString(36).substr(2, 12)}</div>
                </div>
                <img src="https://razorpay.com/favicon.png" className="w-8 h-8 rounded-full bg-white p-1" alt="Razorpay" />
              </div>

              <div className="p-6 space-y-6">
                {/* Order Summary */}
                <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                  <div>
                    <div className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">Currently Paying for</div>
                    <div className="text-gray-900 font-bold">{selectedItem?.title}</div>
                  </div>
                  <div className="text-[#3399cc] font-bold text-xl">{selectedItem?.price}</div>
                </div>

                {/* Input Fields */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Full Name</label>
                      <input type="text" placeholder="Alex Reed" className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:border-[#3399cc] focus:outline-none transition-colors text-gray-800" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Mobile Number</label>
                      <input type="text" placeholder="+91 9876543210" className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:border-[#3399cc] focus:outline-none transition-colors text-gray-800" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Card Details</label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                      <input type="text" placeholder="Card Number" defaultValue="4242 4242 4242 4242" className="w-full border border-gray-200 rounded-lg p-3 pl-10 text-sm focus:border-[#3399cc] focus:outline-none transition-colors text-gray-800 font-mono" />
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-2">
                      <input type="text" placeholder="MM / YY" defaultValue="12/28" className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:border-[#3399cc] focus:outline-none transition-colors text-gray-800 text-center font-mono" />
                      <input type="text" placeholder="CVV" defaultValue="123" className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:border-[#3399cc] focus:outline-none transition-colors text-gray-800 text-center font-mono" />
                    </div>
                  </div>
                </div>

                {/* Policy Section */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex gap-3">
                  <ShieldCheck className="text-[#3399cc] shrink-0" size={20} />
                  <div>
                    <div className="text-[10px] text-[#3399cc] font-bold uppercase tracking-wider mb-1">Cancellation & Refund Policy</div>
                    <p className="text-[10px] text-gray-500 leading-relaxed font-medium capitalize">Cancellation is possible anytime until the event starts. Refund will be credited to the original source in 24 hrs.</p>
                  </div>
                </div>

                {/* Razorpay Actions */}
                <div className="pt-2">
                  <button 
                    onClick={() => handleRegister(selectedItem)}
                    className="w-full bg-[#3399cc] hover:bg-[#2879a1] text-white font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/10 active:scale-[0.98]"
                  >
                    Pay {selectedItem?.price} <ArrowRight size={18} />
                  </button>
                  <p className="text-center text-[10px] text-gray-400 mt-4 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                    <CheckCircle2 size={12} className="text-green-500" /> SECURED BY RAZORPAY
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- Toasts --- */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 w-full max-w-xs pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ y: 20, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`px-6 py-4 rounded-full shadow-2xl backdrop-blur-3xl flex items-center gap-3 border ${
                toast.type === 'success' ? 'bg-accent-green/90 border-accent-green/20 text-white' :
                toast.type === 'error' ? 'bg-red-500/90 border-red-400/20 text-white' :
                'bg-slate-900/90 border-glass-border text-white'
              }`}
            >
              <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="text-sm font-black uppercase tracking-widest">{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <InsightAgent 
        platformData={{
          events: data?.events || [],
          opportunities: data?.opportunities || [],
          people: data?.network?.people || [],
          userRole: state.role
        }} 
      />

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: inline-flex;
          animation: marquee 30s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}

// --- Manage Hub Component ---
function ManageHub({ currentUser, addToast, mode: initialMode, editingItem, onClose }: { 
  currentUser: any, 
  addToast: any, 
  mode?: 'opportunity' | 'event' | 'news',
  editingItem?: any,
  onClose?: () => void
}) {
  const [postType, setPostType] = useState<'opportunity' | 'event' | 'news'>(initialMode || 'opportunity');
  
  useEffect(() => {
    if (initialMode) setPostType(initialMode);
  }, [initialMode]);

  const [form, setForm] = useState({
    title: editingItem?.title || '',
    description: editingItem?.description || '',
    location: editingItem?.location || 'Remote',
    salary: editingItem?.salary || 'Negotiable',
    type: editingItem?.type || 'job',
    price: editingItem?.price || 'Free',
    category: editingItem?.category || 'innovation',
    tags: editingItem?.tags?.join(', ') || 'React, TypeScript, AI'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const collectionName = postType === 'opportunity' ? 'opportunities' : (postType === 'event' ? 'events' : 'feed');
      const payload = {
        ...form,
        company: currentUser.displayName || 'Hirex Partner',
        organizer: currentUser.displayName || 'Hirex Partner',
        author: currentUser.displayName || 'CEO',
        timestamp: new Date().toLocaleDateString(),
        verified: true,
        tags: form.tags.split(',').map((t: string) => t.trim())
      };
      
      if (editingItem) {
        await updateDoc(doc(db, collectionName, editingItem.id), payload);
        addToast(`Updated ${postType} successfully!`, 'success');
      } else {
        await addDoc(collection(db, collectionName), payload);
        addToast(`Posted ${postType} successfully!`, 'success');
      }
      
      setForm({ ...form, title: '', description: '' });
      if (onClose) onClose();
    } catch (err) {
      addToast('Failed to process content', 'error');
    }
  };

  const getHeader = () => {
    if (editingItem) return { title: `Edit ${postType}`, subtitle: 'Update the existing broadcast details.' };
    switch(postType) {
      case 'opportunity': return { title: 'Broadcast Opportunity', subtitle: 'Hire top-tier talent for your next big mission.' };
      case 'event': return { title: 'Create Premium Event', subtitle: 'Host hackathons, workshops or seminars for the community.' };
      case 'news': return { title: 'Ecosystem Broadcast', subtitle: 'Share updates, press releases or market impacts.' };
    }
  };

  const header = getHeader();

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full">
      <div className="frosted-glass p-8 md:p-12 rounded-[2.5rem] border border-glass-border shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent-blue/5 blur-[100px] rounded-full" />
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
            <div>
              <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-2">{header.title}</h2>
              <p className="text-text-muted font-medium italic text-sm">{header.subtitle}</p>
            </div>
            
            <div className="flex items-center gap-3">
              {onClose && (
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-muted">
                  <X size={24} />
                </button>
              )}
            </div>

            {!initialMode && !editingItem && (
              <div className="flex bg-white/5 p-1.5 rounded-2xl border border-glass-border">
                {(['opportunity', 'event', 'news'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setPostType(t)}
                    className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                      postType === t ? 'bg-accent-blue text-white shadow-lg shadow-accent-blue/20' : 'text-text-muted hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            {postType === 'opportunity' && (
              <div className="flex gap-2">
                <button 
                  onClick={() => setForm(prev => ({ ...prev, type: 'job' }))}
                  className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${form.type === 'job' ? 'bg-accent-blue border-accent-blue text-white' : 'border-glass-border text-text-muted'}`}
                >
                  Jobs
                </button>
                <button 
                  onClick={() => setForm(prev => ({ ...prev, type: 'internship' }))}
                  className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${form.type === 'internship' ? 'bg-purple-500 border-purple-500 text-white' : 'border-glass-border text-text-muted'}`}
                >
                  Internships
                </button>
              </div>
            )}

            {postType === 'event' && (
              <div className="flex gap-2">
                {['hackathon', 'workshop', 'seminar'].map(t => (
                  <button 
                    key={t}
                    onClick={() => setForm(prev => ({ ...prev, type: t }))}
                    className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${form.type === t ? 'bg-purple-600 border-purple-600 text-white' : 'border-glass-border text-text-muted'}`}
                  >
                    {t}s
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Content Title</label>
              <input 
                required
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder={postType === 'news' ? 'e.g. Breaking: Hirex Expands to Singapore' : 'e.g. Senior Software Engineer'}
                className="w-full bg-white/5 border border-glass-border rounded-xl py-5 px-6 text-xl font-bold text-white placeholder:text-white/10 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Detailed Description</label>
              <textarea 
                required
                rows={4}
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the opportunity or news item with high impact..."
                className="w-full bg-white/5 border border-glass-border rounded-xl py-5 px-6 text-lg font-medium text-white placeholder:text-white/10 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all resize-none italic"
              />
            </div>

            {postType === 'opportunity' && (
              <>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Location / Zone</label>
                  <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-6 text-white focus:outline-none focus:border-accent-blue" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Annual Salary / Comp</label>
                  <input value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-6 text-white focus:outline-none focus:border-accent-blue" />
                </div>
              </>
            )}

            {postType === 'event' && (
              <>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Event Type</label>
                  <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-6 text-white appearance-none">
                    <option value="hackathon">Hackathon</option>
                    <option value="workshop">Workshop</option>
                    <option value="seminar">Seminar</option>
                    <option value="webinar">Webinar</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Registration Price</label>
                  <input value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-6 text-white focus:outline-none focus:border-accent-blue" />
                </div>
              </>
            )}

            {postType === 'news' && (
              <div>
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Category</label>
                <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-6 text-white focus:outline-none focus:border-accent-blue" />
              </div>
            )}

            <div>
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3 block px-1">Tags (Comma separated)</label>
              <input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-6 text-white focus:outline-none focus:border-accent-blue" />
            </div>

            <div className="md:col-span-2 pt-6">
              <button 
                type="submit"
                className="w-full bg-gradient-to-r from-accent-blue to-purple-600 hover:scale-[1.01] active:scale-95 transition-all text-white py-6 rounded-2xl font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 shadow-2xl shadow-accent-blue/30"
              >
                Broadcast to Ecosystem <Zap size={24} fill="currentColor" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </motion.div>
  );
}

// --- Auth Flow Component ---
function AuthFlow({ state, setState, addToast, setData, currentUser }: { 
  state: UserState, 
  setState: React.Dispatch<React.SetStateAction<UserState>>,
  addToast: any,
  setData: any,
  currentUser: FirebaseUser | null
}) {
  const [step, setStep] = useState<'role-select' | 'welcome' | 'human' | 'login' | 'onboard'>('role-select');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [isHumanVerifiedLocal, setIsHumanVerifiedLocal] = useState(false);

  const QUOTES = [
    { text: "Your network is your net worth.", author: "Porter Gale" },
    { text: "Opportunities don't happen, you create them.", author: "Chris Grosser" },
    { text: "The best way to predict the future is to create it.", author: "Peter Drucker" }
  ];

  const currentQuote = useMemo(() => QUOTES[Math.floor(Math.random() * QUOTES.length)], []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const provider = new GoogleAuthProvider();
      // Only allow professional emails if needed, but for now standard Google login
      const result = await signInWithPopup(auth, provider);
      if (result.user) {
        addToast('Authorization successful', 'success');
        setStep('onboard');
      }
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        addToast('Sign-in cancelled', 'info');
      } else {
        addToast('Login failed: ' + err.message, 'error');
      }
    }
  };

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    try {
      const finalRole = selectedRole === 'ceo' ? 'ceo' : (role || 'user');
      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        uid: auth.currentUser.uid,
        name,
        role: finalRole,
        accountRole: selectedRole,
        email: auth.currentUser.email || email,
        hasVerifiedHuman: selectedRole === 'ceo' ? true : isHumanVerifiedLocal,
        profileComplete: true,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      setState(prev => ({ 
        ...prev, 
        hasVerifiedHuman: selectedRole === 'ceo' ? true : isHumanVerifiedLocal,
        profileComplete: true,
        isAuthenticated: true,
        role: selectedRole
      }));
      addToast(selectedRole === 'ceo' ? 'CEO profile created.' : 'Profile ready. Entering Hirex.', 'success');
    } catch (err) {
      addToast('Onboarding failed', 'error');
    }
  };

  return (
    <div className="relative z-10 w-full max-w-4xl p-4 flex flex-col md:flex-row gap-8 items-stretch h-full max-h-[700px]">
      {/* Visual Side */}
      <div className="hidden md:flex flex-col justify-between p-12 rounded-[2rem] bg-gradient-to-br from-accent-blue/80 to-purple-600/80 backdrop-blur-3xl border border-white/20 text-white flex-1 overflow-hidden relative group">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
        <div className="relative z-10">
          <div className="bg-white/20 w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-md mb-8">
            <Sparkles size={24} />
          </div>
          <h2 className="text-4xl font-black uppercase tracking-tighter leading-none mb-4">Elevate<br/>Every<br/>Connection.</h2>
          <div className="w-12 h-1 bg-white/30 rounded-full" />
        </div>

        <div className="relative z-10">
          <p className="text-xl italic font-serif opacity-90 mb-2">"{currentQuote.text}"</p>
          <p className="text-xs uppercase tracking-[0.2em] font-black opacity-60">— {currentQuote.author}</p>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-[1.2] flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {step === 'role-select' && (
            <motion.div 
              key="role-select"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full frosted-glass rounded-[2rem] p-8 md:p-12 text-center"
            >
              <h1 className="text-3xl font-black tracking-tighter text-white mb-4 uppercase">How will you participate?</h1>
              <p className="text-text-muted mb-8 font-medium">Select your entry protocol into the Hirex Ecosystem.</p>
              
              <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={() => { setSelectedRole('user'); setStep('welcome'); }}
                  className="p-6 rounded-2xl bg-white/5 border border-glass-border hover:bg-white/10 hover:border-accent-blue transition-all text-left flex items-center gap-4 group"
                >
                  <div className="w-12 h-12 rounded-xl bg-accent-blue/10 flex items-center justify-center text-accent-blue font-bold">U</div>
                  <div>
                    <h3 className="text-lg font-bold text-white group-hover:text-accent-blue transition-colors">User</h3>
                    <p className="text-xs text-text-muted">Discover roles, hackathons, and elite connections.</p>
                  </div>
                </button>

                <button 
                  onClick={() => { setSelectedRole('ceo'); setStep('login'); }}
                  className="p-6 rounded-2xl bg-white/5 border border-glass-border hover:bg-white/10 hover:border-purple-500 transition-all text-left flex items-center gap-4 group"
                >
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500 font-bold">C</div>
                  <div>
                    <h3 className="text-lg font-bold text-white group-hover:text-purple-500 transition-colors">CEO / HR</h3>
                    <p className="text-xs text-text-muted">Post opportunities, events, and company news.</p>
                  </div>
                </button>
              </div>
            </motion.div>
          )}

          {step === 'welcome' && (
            <motion.div 
              key="welcome"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full frosted-glass rounded-[2rem] p-8 md:p-12 text-center"
            >
              <h1 className="text-3xl font-black tracking-tighter text-white mb-4 uppercase">Unlock Your Premium Network</h1>
              <p className="text-text-muted mb-8 font-medium">Verify your identity and join the most exclusive platform for elite professionals.</p>
              <button 
                onClick={() => { setStep('human'); }}
                className="w-full bg-accent-blue hover:bg-blue-500 text-white font-black uppercase tracking-widest py-4 rounded-2xl shadow-xl shadow-accent-blue/20 transition-all flex items-center justify-center gap-3 group"
              >
                Get Started <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          )}

          {step === 'human' && (
            <motion.div 
              key="human"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full frosted-glass rounded-[2rem] p-8 md:p-12 text-center"
            >
              <div className="mb-6">
                <ShieldCheck className="w-12 h-12 text-accent-blue mx-auto mb-2" />
                <h2 className="text-2xl font-black tracking-tighter text-white uppercase">Live Liveness Check</h2>
                <p className="text-text-muted text-sm font-medium">Biometric protocol initialization required.</p>
              </div>

              <LivenessCheck 
                onSuccess={(shots) => {
                  setIsHumanVerifiedLocal(true);
                  addToast('Liveness Verification Successful', 'success');
                  setStep('login');
                }}
              />
            </motion.div>
          )}

          {step === 'login' && (
            <motion.div 
              key="login"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full frosted-glass rounded-[2rem] p-8 md:p-12"
            >
              <Mail className="w-10 h-10 text-accent-blue mb-6" />
              <h2 className="text-2xl font-black tracking-tighter text-white mb-2 uppercase">{selectedRole === 'company' ? 'Company Gateway' : 'Welcome Back'}</h2>
              <p className="text-text-muted mb-8 text-sm font-medium">
                {selectedRole === 'company' ? 'Sign in with your corporate email address.' : 'Sign in with your professional email address.'}
              </p>

              <form onSubmit={handleLogin} className="space-y-6">
                <div className="bg-white/5 border border-glass-border rounded-xl p-4 text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-4">
                    {selectedRole === 'company' ? 'Corporate SSO Active' : 'Enterprise SSO Gateway'}
                  </p>
                  <button 
                    type="submit"
                    className="w-full bg-white text-bg-deep font-black uppercase tracking-widest py-4 rounded-2xl transition-all hover:bg-blue-50 flex items-center justify-center gap-3"
                  >
                    <Search size={18} className="text-accent-blue" /> {selectedRole === 'company' ? 'Company SSO Connect' : 'Sign in with Google'}
                  </button>
                </div>
                <p className="text-[10px] text-center text-text-muted uppercase tracking-[0.2em] font-medium px-4">
                  Secured by Hirex Trust Protocol
                </p>
              </form>
            </motion.div>
          )}

          {step === 'onboard' && (
            <motion.div 
              key="onboard"
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full frosted-glass rounded-[2rem] p-8 md:p-12"
            >
              <div className="flex items-center gap-2 mb-6">
                <Check className="text-accent-green bg-accent-green/10 p-1 rounded-full" size={24} />
                <span className="text-[10px] font-black text-accent-green uppercase tracking-[0.2em]">Verified</span>
              </div>
              <h2 className="text-2xl font-black tracking-tighter text-white mb-2 uppercase">
                {selectedRole === 'company' ? 'Business Profile' : 'Complete Profile'}
              </h2>
              <p className="text-text-muted mb-8 text-sm font-medium">
                {selectedRole === 'company' ? 'Configure your corporate presence on the platform.' : 'Tailor your Hirex experience by providing your professional tags.'}
              </p>

              <form onSubmit={handleOnboard} className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2 block px-1">
                    {selectedRole === 'company' ? 'Company Name' : 'Full Legal Name'}
                  </label>
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder={selectedRole === 'company' ? 'e.g. BluePeak Labs' : 'Enter your name'}
                    className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all"
                  />
                </div>
                {selectedRole === 'individual' && (
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2 block px-1">Professional Role</label>
                    <input 
                      type="text" 
                      required
                      value={role}
                      onChange={e => setRole(e.target.value)}
                      placeholder="e.g. Senior Software Engineer"
                      className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all"
                    />
                  </div>
                )}
                {selectedRole === 'company' && (
                  <div className="space-y-6">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2 block px-1">Industry / Sector</label>
                      <input 
                        type="text" 
                        required
                        value={role}
                        onChange={e => setRole(e.target.value)}
                        placeholder="e.g. Fintech, AI Research"
                        className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2 block px-1">Corporate Email Address</label>
                      <input 
                        type="email" 
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="ceo@yourcompany.com"
                        className="w-full bg-white/5 border border-glass-border rounded-xl py-4 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue transition-all"
                      />
                    </div>
                  </div>
                )}
                <button 
                  type="submit"
                  className={`w-full bg-gradient-to-r ${selectedRole === 'company' ? 'from-purple-600 to-blue-600 shadow-purple-500/20' : 'from-accent-blue to-purple-600 shadow-accent-blue/20'} text-white font-black uppercase tracking-widest py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3`}
                >
                  {selectedRole === 'company' ? 'Create Business Hub' : 'Enter Hive'} <ArrowRight size={20} />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
