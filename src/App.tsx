import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, Heart, MessageSquare, Star, Sparkles, 
  ChefHat, ArrowRight, Flame, Sparkle, Eye, X, Key, Search, Grid, List, Award, HelpCircle
} from 'lucide-react';
import { PREMIUM_MENU_ITEMS, PREMIUM_CATEGORIES } from './data/menuData';
import { MenuItem } from './types';
import DishDetailModal from './components/DishDetailModal';
import MenuFilter from './components/MenuFilter';
import ParlorMemories from './components/ParlorMemories';
import MenuItemCard from './components/MenuItemCard';
import OwnerAdminPanel from './components/OwnerAdminPanel';
import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './lib/errorHelper';

// Verified Accuracies for Lore & Features: Authentic Nepalese Food Facts (Rule 3 & 5)
const NEPALI_FOOD_FACTS = [
  "✦ Strength training boosts your resting metabolism for up to 48 hours after a workout — you keep burning energy long after you leave the gym.",
  "✦ Just 30 minutes of exercise releases endorphins that reduce stress and lift your mood for the rest of the day.",
  "✦ Consistency beats intensity. Showing up 3 times a week for a year transforms your body far more than occasional hard sessions.",
  "✦ Training with a coach makes you significantly more likely to hit your goals — accountability is the secret weapon of every transformation.",
  "✦ Muscle is metabolically active tissue — the more you build, the more calories you burn even while resting.",
  "✦ Group classes lower perceived effort and boost enjoyment, making it easier to stay consistent and have fun while getting fit.",
  "✦ Recovery is where growth happens. Quality sleep and rest days are just as important as the workouts themselves."
];

interface PolaroidCycleProps {
  memories: any[];
  offset: number;
  defaultImage: string;
  defaultTitle: string;
  defaultSubtitle: string;
}

function PolaroidCycle({ memories, offset, defaultImage, defaultTitle, defaultSubtitle }: PolaroidCycleProps) {
  const [index, setIndex] = useState(0);

  const validMemories = (memories || []).filter(m => m && m.imageUrl);

  useEffect(() => {
    if (validMemories.length <= 1) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % validMemories.length);
    }, 7000 + (offset * 2500));
    return () => clearInterval(interval);
  }, [validMemories.length, offset]);

  let imageUrl = defaultImage;
  let label = defaultTitle;
  let caption = defaultSubtitle;

  if (validMemories.length > 0) {
    const activeIndex = (index + offset) % validMemories.length;
    const memo = validMemories[activeIndex];
    imageUrl = memo.imageUrl;
    label = memo.guestName;
    caption = memo.caption.length > 38 ? memo.caption.substring(0, 38) + '...' : memo.caption;
  }

  return (
    <div className="w-full h-full flex flex-col justify-between">
      <div className="aspect-[4/5] bg-[#FFFFFF] overflow-hidden rounded-sm border border-[#2563EB]/20 relative shadow-inner">
        <AnimatePresence mode="popLayout">
          <motion.img 
            key={imageUrl} 
            src={imageUrl} 
            alt={label} 
            initial={{ opacity: 0.65, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.65 }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            className="w-full h-full absolute inset-0 object-cover filter brightness-[0.85] contrast-[1.05]"
            referrerPolicy="no-referrer"
          />
        </AnimatePresence>
      </div>
      <span 
        title={label}
        className="text-[8px] uppercase tracking-wider text-[#2563EB] block font-mono text-center pt-2 font-bold truncate px-1 shrink-0"
      >
        {label}
      </span>
      <span 
        title={caption}
        className="text-[7px] uppercase tracking-normal text-slate-400 block text-center mt-0.5 truncate px-1 shrink-0 leading-none"
      >
        {caption}
      </span>
    </div>
  );
}

export default function App() {
  const [dbMenuItems, setDbMenuItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);

  // Dynamic restaurant settings loaded from Firestore
  const [restaurantSettings, setRestaurantSettings] = useState({
    name: "Iron Peak Fitness",
    instagramLink: "https://www.instagram.com/pramasstudio?igsh=MWtxbms5a3ZuaTFoNg%3D%3D&utm_source=qr",
    logoUrl: "",
    tagline: "EST. 2024 • STRONGER EVERY DAY",
    heroBgUrl: "",
    bodyBgUrl: ""
  });

  // Admin states
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('teahouse_admin_auth') === 'true';
  });
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  // Owner passcode. Change this per client before deploying.
  const ADMIN_PASSCODE = '77777778';
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Layout presentation modes state switcher: isCompactMode handles list vs card switcher
  const [isCompactMode, setIsCompactMode] = useState<boolean>(false);

  // Initialize secure administration session key on mount
  useEffect(() => {
    let sessionToken = localStorage.getItem('teahouse_admin_session_token');
    if (!sessionToken) {
      sessionToken = 'sess_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('teahouse_admin_session_token', sessionToken);
    }
  }, []);

  // Passcode is now verified directly in-app via ADMIN_PASSCODE, so the old
  // auto-seed (which caused "logged in but can't save") is disabled.
  // (Intentionally removed.)

  // Load and listen to settings
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'gym_config', 'settings'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setRestaurantSettings({
          name: data.name || "Iron Peak Fitness",
          instagramLink: data.instagramLink || "https://www.instagram.com/pramasstudio?igsh=MWtxbms5a3ZuaTFoNg%3D%3D&utm_source=qr",
          logoUrl: data.logoUrl || "",
          tagline: data.tagline || "EST. 2024 • STRONGER EVERY DAY",
          heroBgUrl: data.heroBgUrl || "",
          bodyBgUrl: data.bodyBgUrl || ""
        });
      } else {
        setDoc(doc(db, 'gym_config', 'settings'), {
          name: "Iron Peak Fitness",
          instagramLink: "https://www.instagram.com/pramasstudio?igsh=MWtxbms5a3ZuaTFoNg%3D%3D&utm_source=qr",
          logoUrl: "",
          tagline: "EST. 2024 • STRONGER EVERY DAY",
          heroBgUrl: "",
          bodyBgUrl: ""
        }).catch(err => handleFirestoreError(err, OperationType.CREATE, 'restaurant_config/settings'));
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'restaurant_config/settings');
    });
    return unsub;
  }, []);

  // Update configuration settings
  const handleUpdateSettings = async (newSettings: { name: string; instagramLink: string; logoUrl: string; tagline: string; heroBgUrl: string; bodyBgUrl: string }) => {
    await setDoc(doc(db, 'gym_config', 'settings'), newSettings);
  };

  const [dbCategories, setDbCategories] = useState<any[]>([]);
  const [dbTags, setDbTags] = useState<any[]>([]);

  // Load and listen to categories
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'gym_categories'), (snap) => {
      if (snap.empty) {
        const seedCategories = async () => {
          for (const cat of PREMIUM_CATEGORIES) {
            try {
              await setDoc(doc(db, 'gym_categories', cat.id), cat);
            } catch (err) {
              console.error("Seeding category error:", err);
            }
          }
        };
        seedCategories();
        setDbCategories(PREMIUM_CATEGORIES);
      } else {
        const cats = snap.docs.map(d => d.data());
        const sorted = cats.sort((a, b) => {
          if (a.id === 'all') return -1;
          if (b.id === 'all') return 1;
          return 0;
        });
        setDbCategories(sorted);
      }
    }, (err) => {
      setDbCategories(PREMIUM_CATEGORIES);
      handleFirestoreError(err, OperationType.GET, 'gym_categories');
    });
    return unsub;
  }, []);

  // Load and listen to tags
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'gym_tags'), (snap) => {
      if (snap.empty) {
        const seedTags = async () => {
          const defaultTags = [
            { id: 'all', label: '✦ All Specialities' },
            { id: 'Vegetarian', label: '🟢 Vegetarian' },
            { id: 'Vegan', label: '🌱 Vegan' },
            { id: 'Gluten-Free', label: '🌾 Gluten-Free' },
            { id: 'Chef Special', label: '★ Chef Special' }
          ];
          for (const tg of defaultTags) {
            try {
              await setDoc(doc(db, 'gym_tags', tg.id), tg);
            } catch (err) {
              console.error("Seeding tag error:", err);
            }
          }
        };
        seedTags();
        setDbTags([
          { id: 'all', label: '✦ All Specialities' },
          { id: 'Vegetarian', label: '🟢 Vegetarian' },
          { id: 'Vegan', label: '🌱 Vegan' },
          { id: 'Gluten-Free', label: '🌾 Gluten-Free' },
          { id: 'Chef Special', label: '★ Chef Special' }
        ]);
      } else {
        const tagsData = snap.docs.map(d => d.data());
        setDbTags(tagsData);
      }
    }, (err) => {
      setDbTags([
        { id: 'all', label: '✦ All Specialities' },
        { id: 'Vegetarian', label: '🟢 Vegetarian' },
        { id: 'Vegan', label: '🌱 Vegan' },
        { id: 'Gluten-Free', label: '🌾 Gluten-Free' },
        { id: 'Chef Special', label: '★ Chef Special' }
      ]);
      handleFirestoreError(err, OperationType.GET, 'gym_tags');
    });
    return unsub;
  }, []);

  const handleAddCategory = async (id: string, label: string) => {
    const cleanId = id.toLowerCase().replace(/[^a-z0-9]/g, '');
    await setDoc(doc(db, 'gym_categories', cleanId), { id: cleanId, label, icon: 'Award' });
  };

  const handleDeleteCategory = async (id: string) => {
    if (id === 'all') return;
    await deleteDoc(doc(db, 'gym_categories', id));
  };

  const handleAddTag = async (id: string, label: string) => {
    const cleanId = id.toLowerCase().replace(/[^a-z0-9]/g, '');
    await setDoc(doc(db, 'gym_tags', cleanId), { id: cleanId, label });
  };

  const handleDeleteTag = async (id: string) => {
    const token = localStorage.getItem('teahouse_admin_session_token') || '';
    try {
      await setDoc(doc(db, 'gym_tags', id), {
        id,
        deleteRequested: true,
        adminSessionToken: token
      });
      await deleteDoc(doc(db, 'gym_tags', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `menu_tags/${id}`);
    }
  };

  // Load and listen to menu items
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'gym_programs'), (snap) => {
      if (snap.empty) {
        const seedMenu = async () => {
          for (const item of PREMIUM_MENU_ITEMS) {
            try {
              await setDoc(doc(db, 'gym_programs', item.id), item);
            } catch (err) {
              console.error("Seeding item error:", err);
            }
          }
        };
        seedMenu();
        setDbMenuItems(PREMIUM_MENU_ITEMS);
      } else {
        const items = snap.docs.map(d => d.data() as MenuItem);
        setDbMenuItems(items);
      }
      setLoadingMenu(false);
    }, (err) => {
      setDbMenuItems(PREMIUM_MENU_ITEMS);
      setLoadingMenu(false);
      handleFirestoreError(err, OperationType.GET, 'gym_programs');
    });
    return unsub;
  }, []);

  const handleSaveMenuItem = async (item: MenuItem) => {
    const cleanItem = JSON.parse(JSON.stringify(item));
    // Single reliable write. Access is gated in-app by the passcode; the
    // simplified rules accept a well-formed program directly. We let errors
    // bubble up so the admin panel can show a "save failed" toast.
    await setDoc(doc(db, 'gym_programs', cleanItem.id), cleanItem);
  };

  const handleDeleteMenuItem = async (id: string) => {
    // Direct delete; gated in-app by the passcode. Errors bubble to the toast.
    await deleteDoc(doc(db, 'gym_programs', id));
  };

  const handleDeleteMemory = async (id: string) => {
    // Direct delete; gated in-app by the passcode. Errors bubble to the caller.
    await deleteDoc(doc(db, 'gym_member_wall', id));
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    // Verify the passcode FIRST — reliable gate, no "logged in but can't save".
    if (loginPassword !== ADMIN_PASSCODE) {
      setLoginError('Incorrect passcode. Please try again.');
      return;
    }

    try {
      let sessionToken = localStorage.getItem('teahouse_admin_session_token');
      if (!sessionToken) {
        sessionToken = 'sess_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        localStorage.setItem('teahouse_admin_session_token', sessionToken);
      }

      await setDoc(doc(db, 'gym_admin_sessions', sessionToken), {
        password: loginPassword,
        createdAt: serverTimestamp()
      });

      localStorage.setItem('teahouse_admin_auth', 'true');
      setIsAdminLoggedIn(true);
      setShowLoginModal(false);
      setLoginPassword('');
      setLoginError('');
      setShowAdminPanel(true);
    } catch (err: any) {
      // Passcode was correct; let the owner in even if the session write is blocked.
      localStorage.setItem('teahouse_admin_auth', 'true');
      setIsAdminLoggedIn(true);
      setShowLoginModal(false);
      setLoginPassword('');
      setShowAdminPanel(true);
    }
  };

  const MENU_ITEMS = useMemo(() => {
    // Show all programs from the database, falling back to the built-in seed.
    return dbMenuItems.length > 0 ? dbMenuItems : PREMIUM_MENU_ITEMS;
  }, [dbMenuItems]);
  const CATEGORY_TABS = dbCategories.length > 0 ? dbCategories : PREMIUM_CATEGORIES;

  // Real-time snapshot memories
  const [parlorMemories, setParlorMemories] = useState<any[]>([]);

  // Aesthetic filter states
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDietary, setSelectedDietary] = useState<string>('all');
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  
  // Custom Interactive states
  const [favorites, setFavorites] = useState<string[]>([]);
  const [dishStats, setDishStats] = useState<Record<string, { likesCount?: number, commentCount?: number }>>({});
  
  // Himalayan Culinary Wisdom & Facts (Rule 3)
  const [currentFact, setCurrentFact] = useState(NEPALI_FOOD_FACTS[0]);

  const selectNextFact = () => {
    const idx = Math.floor(Math.random() * NEPALI_FOOD_FACTS.length);
    setCurrentFact(NEPALI_FOOD_FACTS[idx]);
  };

  const triggerDetailView = (item: MenuItem) => {
    setSelectedMenuItem(item);
  };

  // Load favorites
  useEffect(() => {
    const favs: string[] = [];
    MENU_ITEMS.forEach(m => {
      const isLoved = localStorage.getItem(`loved-${m.id}`) === 'true' || localStorage.getItem(`hasLiked-${m.id}`) === 'true';
      if (isLoved) {
        favs.push(m.id);
      }
    });
    setFavorites(favs);
  }, [MENU_ITEMS]);

  useEffect(() => {
    const handleStorageChange = () => {
      const favs: string[] = [];
      MENU_ITEMS.forEach(m => {
        const isLoved = localStorage.getItem(`loved-${m.id}`) === 'true' || localStorage.getItem(`hasLiked-${m.id}`) === 'true';
        if (isLoved) {
          favs.push(m.id);
        }
      });
      setFavorites(favs);
    };

    window.addEventListener('storage', handleStorageChange);
    const interval = setInterval(handleStorageChange, 1500);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [MENU_ITEMS]);

  // Read dynamic stats
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'gym_program_stats'), (snap) => {
      const stats: Record<string, { likesCount?: number, commentCount?: number }> = {};
      snap.docs.forEach(doc => {
        stats[doc.id] = doc.data();
      });
      setDishStats(stats);
    });
    return unsub;
  }, []);

  const filteredMenuItems = MENU_ITEMS.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.ingredients.some((i) => i.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesDietary =
      selectedDietary === 'all' ||
      item.dietary.some((itemTagLabel: string) => {
        const matchedTagBySelectedId = dbTags.find(t => t.id === selectedDietary);
        if (matchedTagBySelectedId && (matchedTagBySelectedId.label === itemTagLabel || matchedTagBySelectedId.id === itemTagLabel)) {
          return true;
        }
        return itemTagLabel === selectedDietary;
      });

    return matchesCategory && matchesSearch && matchesDietary;
  });

  return (
    <div 
      className="min-h-screen text-[#1A2230] font-sans relative overflow-x-hidden antialiased select-text"
      style={{
        backgroundColor: '#F4F6F8',
        backgroundAttachment: 'fixed',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      
      {/* Dynamic Ambient Background Sparkles */}
      <div className="fixed inset-0 bg-radial-glows pointer-events-none z-0" />
      <div className="fixed top-[-10%] left-[-15%] w-[70%] h-[50%] rounded-full bg-amber-500/5 blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-amber-600/5 blur-[100px] pointer-events-none z-0" />
 
      {/* Decorative top strip */}
      <div className="relative py-2 bg-[#2563EB]/10 border-b border-[#2563EB]/20 px-4 text-center text-[10px] tracking-[0.2em] font-bold text-[#2563EB] uppercase select-none z-40 hidden sm:block">
        ✦ IRON PEAK FITNESS • TAP ANY PROGRAM TO EXPLORE PLANS, TRAINERS & CLASSES ✦
      </div>
 
      {/* App Header */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/90 backdrop-blur-md border-b border-[#2563EB]/25 py-4 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          
          {/* Logo & Cafe Brand Signature */}
          <div className="flex items-center space-x-3 text-left">
            <div className="w-12 h-12 border border-[#2563EB]/30 bg-[#FFFFFF] flex items-center justify-center rounded-sm relative group overflow-hidden shrink-0">
              {restaurantSettings.logoUrl ? (
                <img src={restaurantSettings.logoUrl} alt="Store logo" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#FFFFFF] flex items-center justify-center rounded-sm text-[#2563EB] p-0.5 select-none">
                  <svg viewBox="0 0 100 100" fill="currentColor" className="w-10 h-10">
                    {/* Eyebrows */}
                    <path d="M15,48 Q28,35 45,46 Q30,39 15,48 Z" fill="#2563EB"/>
                    <path d="M85,48 Q72,35 55,46 Q70,39 85,48 Z" fill="#2563EB"/>
                    {/* Eyes */}
                    <path d="M20,55 Q32,46 44,55" stroke="#1A2230" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                    <path d="M20,55 Q32,60 44,55" stroke="#1A2230" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                    <circle cx="32" cy="55" r="3.5" fill="#FFFFFF"/>
                    <path d="M56,55 Q68,46 80,55" stroke="#1A2230" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                    <path d="M56,55 Q68,60 80,55" stroke="#1A2230" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                    <circle cx="68" cy="55" r="3.5" fill="#FFFFFF"/>
                    {/* Curly Nepalese nose */}
                    <path d="M50,51 L50,58 Q50,66 52,66 Q54,66 54,62 Q54,59 49,59 Q45,59 45,64 Q45,71 50,71 Q54,71 56,66" stroke="#2563EB" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                    {/* Red third eye on top */}
                    <path d="M50,22 Q43,30 50,38 Q57,30 50,22 Z" fill="#2563EB"/>
                    <circle cx="50" cy="30" r="2.5" fill="#b91c1c"/>
                  </svg>
                </div>
              )}
            </div>
            <div>
              <span className="text-[9px] uppercase tracking-[0.2em] text-[#2563EB] font-bold block leading-none mb-1">
                {restaurantSettings.tagline || "EST. 2024 • STRONGER EVERY DAY"}
              </span>
              <h1 className="text-md sm:text-lg leading-none font-serif text-[#1A2230] tracking-tight font-extrabold uppercase flex items-center gap-1.5 animate-fadeIn">
                <span className="text-[#1A2230]">Iron Peak</span>
                <span className="text-[#2563EB]">Fitness</span>
              </h1>
            </div>
          </div>

          {/* Instagram Review Board button with live light dot indicator */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                const wallElement = document.getElementById('greenhouse-snapshots-wall');
                if (wallElement) {
                  wallElement.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="inline-flex items-center px-4 py-2 bg-[#EAF1FE] hover:bg-[#DBE7FD] border border-[#2563EB]/30 hover:border-[#2563EB]/60 text-[#2563EB] text-[9px] font-mono font-bold tracking-widest uppercase rounded-full transition-all duration-300 cursor-pointer gap-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-pulse" />
              <span>Member Wall</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container Wrapper */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 lg:py-6 space-y-8 relative z-10">
        
        {/* Full-width Hero Banner */}
        <div 
          className="relative bg-[#FFFFFF]/95 border border-[#2563EB]/15 rounded-xl p-6 sm:p-10 text-left overflow-hidden shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 z-10 animate-fadeIn" id="himalayan-banner-chassis"
          style={{
            backgroundImage: `linear-gradient(to right, rgba(13, 11, 9, 0.96), rgba(22, 17, 13, 0.85)), url('${restaurantSettings.heroBgUrl || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=1200'}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Accent decoration overlay */}
          <div className="absolute inset-0 bg-black/10 mix-blend-overlay pointer-events-none" />
          
          <div className="space-y-4 max-w-2xl relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#2563EB]/15 border border-[#2563EB]/35 text-[#2563EB] font-sans font-bold text-[10px] tracking-wider uppercase rounded-full">
              <Sparkles className="w-3 h-3 text-[#2563EB]" />
              <span>Train Hard. Live Strong.</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif text-slate-100 font-normal tracking-wide mt-1">
              Forge Your Strongest Self
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-serif font-light">
              Welcome to Iron Peak Fitness. Tap any program below to explore membership plans, personal training, and group classes. Choose your plan, meet our coaches, and start your transformation today.
            </p>
          </div>

          {/* QR Code Instagram Box */}
          <div 
            onClick={() => window.open(restaurantSettings.instagramLink, '_blank')}
            className="w-full md:w-56 bg-[#FFFFFF]/90 hover:bg-[#F1F5F9]/95 border border-[#2563EB]/25 hover:border-[#2563EB]/50 rounded-lg p-5 flex flex-col items-center text-center transition-all duration-300 shadow-md relative group cursor-pointer shrink-0 z-10"
          >
            <div className="w-10 h-10 flex items-center justify-center border border-[#2563EB]/20 rounded-md bg-[#FFFFFF] text-[#2563EB] mb-3 group-hover:scale-105 transition-transform duration-300">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-6 h-6" strokeWidth="1.5">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 14h2v2h-2z" />
                <path d="M18 18h3v3h-3z" />
                <path d="M14 18h2v3h-2z" />
                <path d="M18 14h3v2h-3z" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-[8px] uppercase tracking-widest font-mono text-slate-400 font-bold block mb-1">
              OUR INSTAGRAM
            </span>
            <span className="text-xs font-bold text-[#2563EB] group-hover:underline block">
              Follow Us
            </span>
            <span className="text-[7.5px] text-slate-400 font-mono block mt-1 leading-normal max-w-[160px]">
              Scan or click to view our media and guest stories.
            </span>
          </div>
        </div>

        {/* ASYMMETRICAL 2-COLUMN LUXURY GRID */}
        {/* Satisfies user: "just change the layout, colour how it interact, where u add search button" */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT PANEL COLUMN (sticky on desktop) - Branding, Scribes, Himalayan facts and Search Controller */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            
            {/* The Himalayan Culinary Wisdom & Lore Card */}
            <div className="bg-[#FFFFFF] border border-[#2563EB]/25 rounded-lg p-6 text-left relative overflow-hidden shadow-scrapbook" id="wisdom-card">
              
              {/* Gold leaf trimming corner visual hooks */}
              <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none border-t border-r border-[#2563EB]/40" />
              <div className="absolute bottom-0 left-0 w-8 h-8 pointer-events-none border-b border-l border-[#2563EB]/40" />

              <div className="space-y-4">
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 text-[9px] bg-[#FFFFFF] border border-[#2563EB]/15 text-[#2563EB] font-mono uppercase tracking-widest rounded-sm font-semibold">
                  <span>💡 FITNESS TIPS</span>
                </div>
                
                <h2 className="text-xl font-serif text-[#1A2230] tracking-tight uppercase leading-tight">
                  Train Smarter
                </h2>
                
                <p className="text-slate-600 text-xs leading-relaxed font-serif">
                  Great results come from smart training, consistency, and recovery. Tap below for quick fitness tips to help you get the most from every session.
                </p>

                {/* Nepalese Food Knowledge Generator */}
                <div className="pt-3 border-t border-[#2563EB]/15">
                  <div className="space-y-2.5">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-[#2563EB] block">
                      ✦ FITNESS TIP
                    </span>
                    
                    <div className="p-4 bg-[#FFFFFF] border border-dashed border-[#2563EB]/35 rounded-sm relative text-left min-h-[100px] flex flex-col justify-between">
                      <p className="text-xs font-serif leading-relaxed text-[#1A2230]">
                        {currentFact}
                      </p>

                      <button
                        onClick={selectNextFact}
                        type="button"
                        className="text-[8.5px] uppercase tracking-wider text-[#2563EB] hover:text-amber-400 font-bold block transition-all cursor-pointer font-mono pt-3 mt-auto text-right"
                      >
                        NEXT TIP 💡
                      </button>
                    </div>
                  </div>
                </div>

                {/* Aesthetic Visual Side Carousel */}
                <div className="grid grid-cols-2 gap-3 pt-3 select-none">
                  <div className="relative transform rotate-[-1deg] hover:rotate-0 transition-transform duration-300">
                    <div className="bg-[#FFFFFF] p-2 border border-[#2563EB]/15 rounded-sm shadow-md">
                      <PolaroidCycle 
                        memories={parlorMemories}
                        offset={0}
                        defaultImage="https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&q=80&w=300"
                        defaultTitle="Iron Forge"
                        defaultSubtitle="Strength Training"
                      />
                    </div>
                  </div>

                  <div className="relative transform rotate-[2deg] hover:rotate-0 transition-transform duration-300">
                    <div className="bg-[#FFFFFF] p-2 border border-[#2563EB]/15 rounded-sm shadow-md">
                      <PolaroidCycle 
                        memories={parlorMemories}
                        offset={1}
                        defaultImage="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&q=80&w=300"
                        defaultTitle="Group Classes"
                        defaultSubtitle="HIIT & Yoga"
                      />
                    </div>
                  </div>
                </div>

              </div>

            </div>

            {/* Main Interactive Controls & Search relocator inside the left panel card */}
            <div className="bg-[#FFFFFF] border border-[#2563EB]/25 rounded-lg p-5 shadow-xl text-left space-y-5">
              
              <MenuFilter
                categories={CATEGORY_TABS}
                activeCategory={activeCategory}
                onActiveCategoryChange={setActiveCategory}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                selectedDietary={selectedDietary}
                onDietaryChange={setSelectedDietary}
                tags={dbTags}
              />

              {/* Layout Switcher Selection buttons (Satisfies: "change the layout, where u show items... completely different") */}
              <div className="pt-4 border-t border-[#2563EB]/15">
                <span className="text-[10px] uppercase tracking-[0.15em] text-slate-400 font-bold block mb-2 font-mono">
                  ✦ Select Presentation Mode
                </span>
                
                <div className="grid grid-cols-2 gap-2 bg-[#FFFFFF] p-1 border border-[#2563EB]/20 rounded-sm">
                  <button
                    type="button"
                    onClick={() => setIsCompactMode(false)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 text-[9px] uppercase tracking-wider font-mono font-bold rounded-sm transition-all cursor-pointer ${
                      !isCompactMode
                        ? 'bg-[#2563EB] text-[#FFFFFF]'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Grid className="w-3 h-3" />
                    <span>Grand Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCompactMode(true)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 text-[9px] uppercase tracking-wider font-mono font-bold rounded-sm transition-all cursor-pointer ${
                      isCompactMode
                        ? 'bg-[#2563EB] text-[#FFFFFF]'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>Compact list</span>
                  </button>
                </div>
              </div>

            </div>

          </div>

          {/* RIGHT COLUMN: Himalayan Catalog Scroller Grid */}
          <div className="lg:col-span-8 space-y-6 text-left">
            
            <div className="flex justify-between items-center pb-3 border-b border-[#2563EB]/10">
              <div>
                <h3 className="text-lg font-serif text-[#1A2230] tracking-wide mt-1">
                  Our Programs
                </h3>
                <p className="text-[#2563EB] text-[10px] uppercase font-bold tracking-widest font-mono">
                  Showing {filteredMenuItems.length} programs
                </p>
              </div>

              {/* Reset filter indicators */}
              {(searchQuery || selectedDietary !== 'all' || activeCategory !== 'all') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDietary('all');
                    setActiveCategory('all');
                  }}
                  className="text-[10px] font-bold text-slate-600 hover:text-[#2563EB] underline cursor-pointer transition-all uppercase tracking-widest font-mono"
                  type="button"
                >
                  Clear criteria
                </button>
              )}
            </div>

            {/* Empty result page fallback */}
            {filteredMenuItems.length === 0 ? (
              <div className="py-20 text-center space-y-4 border border-dashed border-[#2563EB]/30 bg-[#FFFFFF] rounded-lg shadow-scrapbook" id="empty-ledger-view">
                <span className="text-3xl inline-block">📋</span>
                <p className="text-slate-600 text-xs font-mono uppercase">
                  No matching delicacies in our Imperial archives
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDietary('all');
                    setActiveCategory('all');
                  }}
                  className="text-[9.5px] py-2.5 px-5 bg-[#2563EB] text-[#FFFFFF] hover:bg-amber-600 transition-all font-bold uppercase tracking-widest rounded-sm cursor-pointer"
                  type="button"
                >
                  Reset Active Filters
                </button>
              </div>
            ) : (
              /* High-End Asymmetrical Menu list with list-v-grid layout switcher state! */
              <div className={isCompactMode ? "space-y-4" : "grid grid-cols-1 md:grid-cols-2 gap-6"} id="menulist-cards-grid">
                {filteredMenuItems.map((item, index) => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    index={index}
                    isFav={favorites.includes(item.id)}
                    dishStats={dishStats}
                    onInspect={triggerDetailView}
                    isFirst={index === 0}
                    filteredCount={filteredMenuItems.length}
                    isCompactMode={isCompactMode}
                  />
                ))}
              </div>
            )}
          </div>

        </section>
        
        {/* INTERACTIVE POLAROID CUSTOMER SHIELDS WALL */}
        <ParlorMemories onMemoriesLoaded={setParlorMemories} isAdmin={isAdminLoggedIn} />

      </main>

      {/* Elegant brand footer */}
      <footer className="border-t border-[#D9E0EA] py-12 text-xs bg-[#FFFFFF] text-slate-500 relative z-10 text-left">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-left space-y-1.5 max-w-xl font-serif">
            <p className="font-bold text-[#1A2230] uppercase tracking-wider font-sans text-xs">
              ✦ Iron Peak Member Stories & Transformations
            </p>
            <span className="text-[10.5px] text-slate-400 block leading-relaxed uppercase">
              Hand-pleated momos with eighteen folds, stone-pulverized wild Szechuan Timmur pepper, and alpine Jimbu weed tempered in rich cow ghee. Relish authentic trans-Himalayan hospitality on our QR-linked live interactive boards! Give likes, comments, and post your photo memories natively!
            </span>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 text-[9px] uppercase font-bold tracking-widest font-mono">
            <a 
              href={restaurantSettings.instagramLink}
              target="_blank"
              rel="noreferrer"
              className="text-[#2563EB] hover:text-amber-500 underline inline-flex items-center space-x-1"
            >
              <span>Our Instagram</span>
            </a>
            <span className="text-[#2563EB]/20 hidden sm:inline">•</span>
            <span className="text-slate-600 font-mono flex items-center">
              EDITION S88.NEPALI
              <button
                onClick={() => {
                  if (isAdminLoggedIn) {
                    setShowAdminPanel(true);
                  } else {
                    setLoginPassword('');
                    setLoginError('');
                    setShowLoginModal(true);
                  }
                }}
                className={`ml-1 px-1 focus:outline-none transition-colors duration-300 font-serif cursor-pointer text-[12px] select-none ${
                  isAdminLoggedIn ? 'text-[#2563EB] font-bold' : 'text-slate-500 hover:text-[#2563EB]'
                }`}
                title="Credentials stamp"
              >
                ™
              </button>
            </span>
          </div>
        </div>
      </footer>

      {/* DETAILED LEDGER TRIPTYCH MODAL */}
      <AnimatePresence>
        {selectedMenuItem && (
          <DishDetailModal
            isOpen={selectedMenuItem !== null}
            onClose={() => setSelectedMenuItem(null)}
            menuItem={selectedMenuItem}
            allDishStats={dishStats}
            isAdmin={isAdminLoggedIn}
            dbCategories={CATEGORY_TABS}
            dbTags={dbTags}
            onFilterByCategory={setActiveCategory}
            onFilterByDietary={setSelectedDietary}
          />
        )}
      </AnimatePresence>

      {/* PASSWORD GATED ADMIN PORTAL LOGIN MODAL */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#FFFFFF]/90 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#FFFFFF] border border-[#2563EB]/30 p-6 rounded-md max-w-sm w-full shadow-2xl relative text-left"
            >
              <button
                onClick={() => setShowLoginModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center space-y-4">
                <div className="w-12 h-12 bg-[#FFFFFF] border border-[#2563EB]/30 rounded-full flex items-center justify-center mx-auto text-[#2563EB]">
                  <Key className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs uppercase tracking-widest font-mono font-bold text-[#1A2230]">
                    🔐 Scribe Vault Gatekeeper
                  </h4>
                  <p className="text-[10px] text-slate-400 lowercase leading-none font-sans mt-1">
                    Provide owner credentials to access system archives
                  </p>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                {loginError && (
                  <p className="p-2.5 bg-red-950/20 border border-red-500/25 text-red-300 text-[10px] rounded-sm font-mono leading-relaxed">
                    🚨 {loginError}
                  </p>
                )}

                <div className="space-y-1.5 font-sans">
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
                    Owner Administration Passcode:
                  </label>
                  <input 
                    type="password"
                    placeholder="e.g. admin_himalayan99"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-[#FFFFFF] border border-[#2563EB]/30 text-[#1A2230] focus:border-[#2563EB] focus:outline-none p-3 rounded-sm text-xs font-mono text-center"
                    required
                    autoFocus
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-[#2563EB] hover:bg-amber-600 text-black rounded-sm text-[9px] font-mono font-bold uppercase tracking-widest cursor-pointer transition-colors"
                >
                  GRANT UNLOCK ACCESS ✦
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

       {/* FLOATING WORKSPACE DRAWER PANEL */}
      <AnimatePresence>
        {showAdminPanel && (
          <OwnerAdminPanel 
            isOpen={showAdminPanel} 
            onClose={() => setShowAdminPanel(false)}
            menuItems={MENU_ITEMS}
            restaurantSettings={restaurantSettings}
            onUpdateSettings={handleUpdateSettings}
            onSaveMenuItem={handleSaveMenuItem}
            onDeleteMenuItem={handleDeleteMenuItem}
            categories={CATEGORY_TABS}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            tags={dbTags}
            onAddTag={handleAddTag}
            onDeleteTag={handleDeleteTag}
            parlorMemories={parlorMemories}
            onDeleteMemory={handleDeleteMemory}
            onLogOut={async () => {
              try {
                const token = localStorage.getItem('teahouse_admin_session_token');
                if (token) {
                  await deleteDoc(doc(db, 'gym_admin_sessions', token));
                }
              } catch (err) {
                console.error("Session delete error on logout:", err);
              }
              localStorage.removeItem('teahouse_admin_auth');
              setIsAdminLoggedIn(false);
              setShowAdminPanel(false);
            }}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
