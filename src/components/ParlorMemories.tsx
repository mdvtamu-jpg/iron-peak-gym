import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, Sparkles, Plus, X, Heart, 
  Instagram, ImageIcon, Send, ArrowUpRight, Edit2, Check, Trash2, Shield
} from 'lucide-react';
import { collection, addDoc, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHelper';
import { MemoryPost, PHOTO_PRESETS, PRESEEDED_MEMORIES } from '../data/memoriesData';

interface ParlorMemoriesProps {
  onMemoriesLoaded?: (mems: MemoryPost[]) => void;
  isAdmin?: boolean;
}

const isInstagramHandle = (name: string): boolean => {
  const trimmed = name.trim();
  if (trimmed.startsWith('@')) return true;
  return /^[a-zA-Z0-9_.]+$/.test(trimmed) && trimmed.length >= 2;
};

const getInstagramLink = (handle: string): string => {
  const clean = handle.replace('@', '').trim();
  return `https://www.instagram.com/${clean}`;
};

const formatDisplayName = (name: string): string => {
  const trimmed = name.trim();
  if (isInstagramHandle(trimmed) && !trimmed.startsWith('@')) {
    return `@${trimmed}`;
  }
  return trimmed;
};

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        const max_size = 600;
        if (width > height) {
          if (width > max_size) {
            height *= max_size / width;
            width = max_size;
          }
        } else {
          if (height > max_size) {
            width *= max_size / height;
            height = max_size;
          }
        }
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error("Canvas context is missing"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
        resolve(compressedBase64);
      };
      img.onerror = () => reject(new Error("Failed to load image element"));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
};

export default function ParlorMemories({ onMemoriesLoaded, isAdmin }: ParlorMemoriesProps) {
  const [memories, setMemories] = useState<MemoryPost[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [myMemoryId, setMyMemoryId] = useState<string>(() => localStorage.getItem('my_cafe_memory_id') || '');
  const [myCreatorId, setMyCreatorId] = useState<string>(() => {
    let cid = localStorage.getItem('my_cafe_memory_creator_id');
    if (!cid) {
      cid = 'creator_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('my_cafe_memory_creator_id', cid);
    }
    return cid;
  });

  const [guestName, setGuestName] = useState('');
  const [caption, setCaption] = useState('');
  const [activePhotoSource, setActivePhotoSource] = useState<'preset' | 'upload'>('preset');
  const [selectedPhoto, setSelectedPhoto] = useState(PHOTO_PRESETS[0].url);
  const [uploadedPhotoBase64, setUploadedPhotoBase64] = useState<string>('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [zoomedMemory, setZoomedMemory] = useState<MemoryPost | null>(null);

  const handleDeleteMemory = async (targetId?: string) => {
    const idToDelete = targetId || myMemoryId;
    if (!idToDelete) return;
    
    const isOwnerOfMemory = idToDelete === myMemoryId;
    if (!isAdmin && !isOwnerOfMemory) {
      alert("Moderation permissions required. Please log in as the owner from the credentials stamp key at the bottom to perform purging operations.");
      return;
    }

    if (!window.confirm("Are you sure you want to permanently remove this member post from the Member Wall?")) return;
    setIsDeleting(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const targetMemo = memories.find(m => m.id === idToDelete);
      if (!targetMemo) {
        throw new Error("Memory not found in local index");
      }

      const docRef = doc(db, 'gym_member_wall', idToDelete);
      if (isAdmin) {
        const token = localStorage.getItem('teahouse_admin_session_token') || '';
        await updateDoc(docRef, {
          deleteRequested: true,
          adminSessionToken: token
        });
      } else {
        await updateDoc(docRef, {
          deleteRequested: true,
          deleteToken: myCreatorId
        });
      }

      await deleteDoc(docRef);

      if (idToDelete === myMemoryId) {
        localStorage.removeItem('my_cafe_memory_id');
        setMyMemoryId('');
        setGuestName('');
        setCaption('');
        setUploadedPhotoBase64('');
        setSelectedPhoto(PHOTO_PRESETS[0].url);
        setActivePhotoSource('preset');
      }
      setSuccessMessage("Your memory has been successfully dissolved from the wall gallery ledger.");
      setShowDeleteConfirm(false);
      setTimeout(() => {
        setShowForm(false);
        setSuccessMessage('');
        setIsDeleting(false);
      }, 2000);
    } catch (err: any) {
      setErrorMessage("Could not remove this entry right now. Please check your connection!");
      setIsDeleting(false);
      handleFirestoreError(err, OperationType.DELETE, `cafe_memories/${idToDelete}`);
    }
  };

  useEffect(() => {
    const q = query(collection(db, 'gym_member_wall'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      if (snap.empty) {
        const seedMemories = async () => {
          for (const item of PRESEEDED_MEMORIES) {
            try {
              await setDoc(doc(db, 'gym_member_wall', item.id), {
                guestName: item.guestName,
                caption: item.caption,
                imageUrl: item.imageUrl,
                createdAt: serverTimestamp()
              });
            } catch (err) {
              console.error("Seeding memory error:", err);
            }
          }
        };
        seedMemories();
      } else {
        const dbMemories: MemoryPost[] = [];
        const now = Date.now();
        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          let isExpired = false;
          if (data.createdAt) {
            const createdTime = data.createdAt.toMillis ? data.createdAt.toMillis() : (typeof data.createdAt === 'number' ? data.createdAt : null);
            if (createdTime && (now - createdTime > thirtyDaysMs)) {
              isExpired = true;
            }
          }

          if (isExpired) {
            try {
              deleteDoc(doc(db, 'gym_member_wall', docSnap.id));
            } catch (err) {
              console.error("Expired snapshot auto-cleanup error:", err);
            }
          } else {
            dbMemories.push({
              id: docSnap.id,
              ...data
            } as MemoryPost);
          }
        });
        setMemories(dbMemories);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'gym_member_wall');
    });

    return unsub;
  }, []);

  const allMemories = React.useMemo(() => {
    return memories.length > 0 ? memories.slice(0, 10) : PRESEEDED_MEMORIES;
  }, [memories]);

  useEffect(() => {
    if (onMemoriesLoaded) {
      onMemoriesLoaded(allMemories);
    }
  }, [allMemories, onMemoriesLoaded]);

  const userExistingMemory = memories.find(m => m.id === myMemoryId);

  const handleOpenForm = () => {
    if (userExistingMemory) {
      setGuestName(userExistingMemory.guestName);
      setCaption(userExistingMemory.caption);
      
      const isPreset = PHOTO_PRESETS.some(p => p.url === userExistingMemory.imageUrl);
      if (isPreset) {
        setSelectedPhoto(userExistingMemory.imageUrl);
        setUploadedPhotoBase64('');
        setActivePhotoSource('preset');
      } else {
        setUploadedPhotoBase64(userExistingMemory.imageUrl);
        setSelectedPhoto('');
        setActivePhotoSource('upload');
      }
    } else {
      setGuestName('');
      setCaption('');
      setSelectedPhoto(PHOTO_PRESETS[0].url);
      setUploadedPhotoBase64('');
      setActivePhotoSource('preset');
    }
    setErrorMessage('');
    setSuccessMessage('');
    setShowForm(!showForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !caption.trim()) {
      setErrorMessage("Please complete your name and guest memory caption.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    const finalGuestName = formatDisplayName(guestName);
    const finalImageUrl = activePhotoSource === 'upload' ? uploadedPhotoBase64 : selectedPhoto;

    if (!finalImageUrl) {
      setErrorMessage("Please choose a beautiful backdrop preset or upload your own custom photo.");
      setIsSubmitting(false);
      return;
    }

    try {
      if (myMemoryId && userExistingMemory) {
        const docRef = doc(db, 'gym_member_wall', myMemoryId);
        await updateDoc(docRef, {
          guestName: finalGuestName,
          caption: caption.trim(),
          imageUrl: finalImageUrl,
          creatorId: myCreatorId
        });
        setSuccessMessage("Your memory snapshot has been beautifully refreshed across our live system!");
      } else {
        const docRef = await addDoc(collection(db, 'gym_member_wall'), {
          guestName: finalGuestName,
          caption: caption.trim(),
          imageUrl: finalImageUrl,
          creatorId: myCreatorId,
          createdAt: serverTimestamp()
        });
        localStorage.setItem('my_cafe_memory_id', docRef.id);
        setMyMemoryId(docRef.id);
        setSuccessMessage("Successfully posted to the Member Wall! 📌");
      }

      setTimeout(() => {
        setShowForm(false);
        setSuccessMessage('');
      }, 2500);

    } catch (err: any) {
      setErrorMessage("The royal scribe could not commit your layout. Take a sip of tea and try again!");
      handleFirestoreError(err, OperationType.WRITE, myMemoryId ? `cafe_memories/${myMemoryId}` : 'gym_member_wall');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTilt = (id: string | undefined) => {
    if (!id) return 'rotate-1';
    const sum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const mod = sum % 3;
    if (mod === 0) return 'rotate-[-1.5deg]';
    if (mod === 1) return 'rotate-[1.8deg]';
    return 'rotate-[-0.8deg]';
  };

  return (
    <section className="bg-[#FFFFFF] border border-[#2563EB]/20 rounded-lg p-6 sm:p-8 text-left shadow-scrapbook relative overflow-hidden" id="greenhouse-snapshots-wall">
      
      {/* Decorative adhesive tag strip */}
      <div className="absolute top-[-5px] right-[10%] px-5 py-2 tape-strip text-[9px] uppercase tracking-widest font-bold text-[#1A2230] select-none z-10">
        ✦ MEMBER STORIES • TRANSFORMATIONS ✦
      </div>
      
      <div className="flex flex-col md:flex-row items-add-center justify-between gap-4 pb-5 border-b border-dashed border-[#2563EB]/20">
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#2563EB] block font-sans">
            💪 Member Community Wall
          </span>
          <h2 className="text-xl sm:text-2xl font-serif uppercase text-[#1A2230] tracking-tight leading-none pt-1">
            Member Stories & Transformations
          </h2>
          <p className="text-xs text-slate-500 font-serif">
            Capturing the smiles of honored guests, family celebrations, and live clay oven dining reviews. Limited beautifully to 10 entries.
          </p>
        </div>

        <button
          onClick={handleOpenForm}
          type="button"
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-sm text-[9.5px] font-mono font-bold tracking-widest uppercase bg-[#f59e0b] hover:bg-[#2563EB] text-[#FFFFFF] shadow-xs transition-all duration-300 cursor-pointer shrink-0"
        >
          {showForm ? (
            <>
              <X className="w-3.5 h-3.5 mr-1" />
              <span>Cancel</span>
            </>
          ) : userExistingMemory ? (
            <>
              <Edit2 className="w-3.5 h-3.5 mr-1" />
              <span>Edit Your Review ✏️</span>
            </>
          ) : (
            <>
              <Camera className="w-3.5 h-3.5 mr-1" />
              <span>Share Your Story 📌</span>
            </>
          )}
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="overflow-hidden border-b border-[#2563EB]/20 bg-[#FFFFFF]"
          >
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs uppercase tracking-widest font-bold text-[#1A2230] flex items-center gap-1.5 font-sans">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB] animate-pulse" />
                  <span>{userExistingMemory ? "EDIT & INTEGRATE YOUR FEAST SNAPSHOT" : "WRITE NEW CHRONICLE (1 CARD PER VISITOR)"}</span>
                </h3>
              </div>

              {/* Informative Callout explaining the social networking benefits */}
              <div className="p-3.5 bg-[#FFFFFF] border border-[#2563EB]/25 text-slate-600 text-[10.5px] rounded-md space-y-1">
                <p className="font-semibold text-[#2563EB] uppercase tracking-wider text-[9px] font-mono">
                  🔥 Increase Your Social Reach & Follower Network Natively
                </p>
                <p className="font-serif leading-relaxed">
                  We highly recommend writing your official <strong>Instagram handle (e.g., @chef_rahul or @foodie_parade)</strong> inside your signature! This builds high-quality social interactions. Other luxury customers can tap your cards, discover your food profile, and follow you natively, while building massive marketing buzz!
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 bg-red-950/40 border border-red-500/40 text-red-200 text-[11px] rounded-sm font-mono">
                  🚨 {errorMessage}
                </div>
              )}

              {successMessage && (
                <div className="p-3 bg-green-950/30 border border-green-500/30 text-green-300 text-[11px] rounded-sm font-mono flex items-center gap-1.5 animate-pulse">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>{successMessage}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4 text-left">
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-bold uppercase tracking-widest text-[#2563EB] block font-mono">
                      Your Name or Instagram Handle *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. @delhi_epicure or Priya Sharma"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full text-xs font-serif bg-[#FFFFFF] border border-[#2563EB]/30 p-2.5 rounded-sm focus:outline-none focus:border-[#2563EB] text-[#1A2230] placeholder-slate-500"
                    />
                    <p className="text-[8px] text-slate-500 font-mono leading-relaxed mt-1">
                      💡 Input your Instagram handle to link your portrait card directly to your Instagram profile!
                    </p>
                  </div>

                  <div className="space-y-1 font-sans">
                    <label className="text-[9.5px] font-bold uppercase tracking-widest text-[#2563EB] block font-mono">
                      Your Story or Review * (Max 500 characters)
                    </label>
                    <textarea
                      required
                      rows={4}
                      maxLength={500}
                      placeholder="Lost 8kg in 3 months with Coach Arjun! The community here keeps me motivated every single day. 💪🔥"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      className="w-full text-xs font-serif bg-[#FFFFFF] border border-[#2563EB]/30 p-2.5 rounded-sm focus:outline-none focus:border-[#2563EB] resize-none text-[#1A2230] placeholder-slate-500"
                    />
                  </div>
                </div>

                <div className="space-y-4 bg-[#FFFFFF]/60 border border-[#2563EB]/15 p-4 rounded-sm text-left">
                  <div className="space-y-2">
                    <label className="text-[9.5px] font-bold uppercase tracking-widest text-slate-600 block font-mono">
                      Pick Photo Source Code 📸
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setActivePhotoSource('preset')}
                        className={`py-2 px-3 text-[9px] uppercase font-bold tracking-widest font-mono rounded-sm border cursor-pointer text-center duration-200 ${
                          activePhotoSource === 'preset'
                            ? 'bg-[#2563EB] border-[#2563EB] text-[#FFFFFF]'
                            : 'bg-[#FFFFFF] border-[#2563EB]/25 text-slate-500 hover:bg-[#FFFFFF]'
                        }`}
                      >
                        Aesthetic Presets
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePhotoSource('upload')}
                        className={`py-2 px-3 text-[9px] uppercase font-bold tracking-widest font-mono rounded-sm border cursor-pointer text-center duration-250 ${
                          activePhotoSource === 'upload'
                            ? 'bg-[#2563EB] border-[#2563EB] text-[#FFFFFF]'
                            : 'bg-[#FFFFFF] border-[#2563EB]/25 text-slate-500 hover:bg-[#FFFFFF]'
                        }`}
                      >
                        Upload Feast Pic
                      </button>
                    </div>
                    {activePhotoSource === 'preset' ? (
                    <div className="space-y-2">
                      <span className="text-[8px] uppercase tracking-widest text-slate-500 font-mono block">
                        Select Photo Backdrop:
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {PHOTO_PRESETS.map((preset) => (
                          <button
                            key={preset.url}
                            type="button"
                            onClick={() => {
                              setSelectedPhoto(preset.url);
                            }}
                            className={`p-2 border rounded-sm flex flex-col items-center justify-center cursor-pointer transition-all duration-200 bg-[#FFFFFF] ${
                              selectedPhoto === preset.url
                                ? 'border-[#2563EB] bg-[#FFFFFF] scale-[1.03] shadow-xs'
                                : 'border-[#2563EB]/15 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <span className="text-md">{preset.icon}</span>
                            <span className="text-[7.5px] tracking-tight truncate w-full text-center mt-1 text-slate-500 font-mono">
                              {preset.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <span className="text-[8px] uppercase tracking-widest text-slate-500 font-mono block">
                        Browse Diner Photo:
                      </span>
                      
                      <div className="relative group border border-dashed border-[#2563EB]/30 hover:border-[#2563EB] rounded-sm p-4 text-center bg-[#FFFFFF] cursor-pointer transition-colors duration-250">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImage(file);
                                setUploadedPhotoBase64(compressed);
                                setErrorMessage('');
                              } catch (err) {
                                console.error(err);
                                setErrorMessage("Could not parse image. Select a lighter file.");
                              }
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        
                        <div className="flex flex-col items-center justify-center space-y-2">
                          {uploadedPhotoBase64 ? (
                            <div className="relative aspect-square w-16 bg-[#FFFFFF] rounded-xs border border-[#2563EB]/25 overflow-hidden shadow-sm">
                              <img src={uploadedPhotoBase64} alt="Upload preview" className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#FFFFFF] group-hover:bg-[#F1F5F9] group-hover:text-[#2563EB] flex items-center justify-center text-slate-500 transition-colors">
                              <ImageIcon className="w-4.5 h-4.5" />
                            </div>
                          )}
                          <div className="text-[9px] text-slate-600">
                            <span className="font-bold text-[#2563EB] underline">Upload photo</span> or drag-drop file
                          </div>
                          <p className="text-[7px] text-slate-500 font-mono uppercase">
                            Fast auto-reduction to keep page speed active
                          </p>
                        </div>
                      </div>

                      {uploadedPhotoBase64 && (
                        <div className="flex items-center gap-1.5 p-2 bg-emerald-950/20 border border-emerald-500/30 rounded-sm text-emerald-400 text-[8.5px] font-mono leading-none">
                          <Check className="w-3.5 h-3.5" />
                          <span>PHOTO ATTACHED SUCCESSFULLY!</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

              <div className="flex flex-col sm:flex-row justify-between items-center pt-4 border-t border-[#2563EB]/20 mt-3 gap-3">
                <div>
                  {userExistingMemory && (
                    <div className="flex items-center space-x-2">
                      {!showDeleteConfirm ? (
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(true)}
                          className="px-4 py-2 border border-red-500/25 bg-red-950/20 text-red-400 hover:bg-red-950/40 rounded-sm text-[9.5px] uppercase tracking-widest font-mono font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                          <span>Delete My Post 🗑️</span>
                        </button>
                      ) : (
                        <div className="flex items-center space-x-2 bg-red-950/20 border border-red-500/20 p-2 rounded-sm text-left">
                           <span className="text-[8px] font-mono text-red-300 font-bold uppercase tracking-wider">
                            Sure? This removes your picture permanently.
                          </span>
                          <button
                            type="button"
                            onClick={handleDeleteMemory}
                            disabled={isDeleting}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-[#1A2230] rounded-xs text-[8.5px] uppercase tracking-wider font-mono font-bold cursor-pointer transition-colors"
                          >
                            {isDeleting ? "Deleting..." : "Confirm delete!"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(false)}
                            className="px-2 py-1 bg-[#FFFFFF] border border-[#2563EB]/20 text-slate-600 rounded-xs text-[8.5px] uppercase tracking-wider font-mono cursor-pointer hover:bg-[#FFFFFF]"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isDeleting}
                  className="px-6 py-2.5 bg-[#2563EB] hover:bg-amber-600 text-[#FFFFFF] rounded-sm text-[9px] uppercase tracking-widest font-mono font-bold flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Steep-saving memory card...</span>
                  ) : (
                    <>
                      <Send className="w-3 h-3" />
                      <span>{userExistingMemory ? "Save Changes" : "Pin My Review"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-8 relative py-4 bg-[#FFFFFF] rounded-lg p-4 border border-[#2563EB]/15 shadow-inner">
        <div className="absolute top-8 left-6 right-6 h-[1px] bg-[#2563EB]/10 z-0 hidden sm:block" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10 pt-2" id="polaroid-grid-section">
          <AnimatePresence mode="popLayout">
            {allMemories.map((memo, idx) => {
              const tiltClass = getTilt(memo.id);
              const isMine = memo.id === myMemoryId;
              
              return (
                <motion.div
                  key={memo.id || `preset-${idx}`}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  whileHover={{ scale: 1.04, rotate: 0, y: -4 }}
                  onClick={() => setZoomedMemory(memo)}
                  className={`bg-[#FFFFFF] p-3 pb-6 border rounded-sm shadow-polaroid transform ${tiltClass} cursor-pointer transition-all duration-300 relative group flex flex-col justify-between ${
                    isMine ? 'border-[#2563EB] ring-1 ring-[#2563EB]/30' : 'border-[#2563EB]/15 hover:border-[#2563EB]/55'
                  }`}
                >
                  {/* Adhesive gold tape strip */}
                  <div className="absolute top-[-10px] left-1/2 -translate-x-1/2 w-14 h-5 bg-[#2563EB]/10 border border-[#2563EB]/15 shadow-2xs rotate-1 z-10 pointer-events-none group-hover:scale-90 duration-500" />
 
                  {/* Owner snap badge */}
                  {isMine && (
                    <div className="absolute top-2 right-2 bg-[#2563EB] text-[#FFFFFF] text-[7px] font-bold px-1.5 py-0.5 rounded-xs tracking-widest font-mono z-15 shadow-sm rotate-6 border border-[#2563EB]">
                      MY SNAP
                    </div>
                  )}
 
                  <div className="space-y-3">
                    <div className="aspect-square w-full bg-[#FFFFFF] overflow-hidden rounded-xs border border-[#2563EB]/15 relative shadow-inner">
                      <img 
                        src={memo.imageUrl} 
                        alt={`Photo by ${memo.guestName}`} 
                        className="w-full h-full object-cover filter brightness-[0.88] contrast-[1.05] group-hover:scale-102 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-[#FFFFFF]/10 group-hover:bg-[#FFFFFF]/0 transition-colors" />
                    </div>

                    <p className="text-[11px] leading-relaxed font-serif text-slate-600 line-clamp-3 text-left antialiased px-1 h-12 overflow-hidden">
                      "{memo.caption}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#2563EB]/15 mt-2 flex items-center justify-between text-left shrink-0">
                    <div className="space-y-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono block leading-none">
                        Guest Voice
                      </span>
                      {isInstagramHandle(memo.guestName) ? (
                        <a 
                          href={getInstagramLink(memo.guestName)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[9.5px] font-bold text-[#2563EB] hover:underline flex items-center gap-1 leading-none font-mono"
                        >
                          <Instagram className="w-2.5 h-2.5 text-[#2563EB]" />
                          <span>{memo.guestName}</span>
                        </a>
                      ) : (
                        <span className="text-[9.5px] font-bold text-slate-600 font-mono leading-none">
                          {memo.guestName}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-1">
                      {isMine && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenForm();
                          }}
                          className="p-1 border border-[#2563EB]/20 bg-[#FFFFFF] hover:border-[#2563EB] rounded-sm text-slate-500 hover:text-[#1A2230] transition-colors cursor-pointer"
                          title="Quick Edit Post"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      
                      {(isMine || isAdmin) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteMemory(memo.id);
                          }}
                          className="p-1 border border-red-950 bg-red-950/20 hover:border-red-500 rounded-sm text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                          title="Quick Delete"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      
                      <div className="w-6 h-6 rounded-full bg-[#FFFFFF] border border-[#2563EB]/25 flex items-center justify-center text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-[#FFFFFF] transition-all duration-300">
                        <ArrowUpRight className="w-2.5 h-2.5" />
                      </div>
                    </div>
                  </div>

                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[8px] tracking-widest font-mono text-slate-500 select-none">
        <span>* ONE LIVE CHRONICLE CARD ALLOWED PER VISITOR DEVICE VISUAL PRESELECTION</span>
        <div className="flex items-center justify-end space-x-2">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
          <span>BISTRO MULTI-NODE DB LEDGER SYNC ACTIVE • MAX POOLS: 10</span>
        </div>
      </div>

      <AnimatePresence>
        {zoomedMemory && (
          <div className="fixed inset-0 bg-[#FFFFFF]/85 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn" id="lightbox-backdrop">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#FFFFFF] p-4 pb-8 sm:p-5 sm:pb-10 border border-[#2563EB]/25 rounded-md shadow-2xl relative max-w-md w-full focus:outline-none"
            >
              <div className="absolute top-[-14px] left-1/2 -translate-x-1/2 w-24 h-6 bg-[#2563EB]/10 border border-[#2563EB]/20 shadow-sm z-30 rotate-1 pointer-events-none" />

              <button
                onClick={() => setZoomedMemory(null)}
                className="absolute top-2 right-2 w-7 h-7 bg-[#FFFFFF] hover:bg-[#2563EB] text-slate-500 hover:text-[#FFFFFF] rounded-full flex items-center justify-center cursor-pointer transition-colors z-30"
                type="button"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-4 text-left">
                <div className="aspect-square bg-[#FFFFFF] overflow-hidden border border-[#2563EB]/15 rounded-xs">
                  <img 
                    src={zoomedMemory.imageUrl} 
                    alt={zoomedMemory.guestName}
                    className="w-full h-full object-cover filter brightness-[0.85]"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="space-y-3 px-1">
                  <p className="text-xs sm:text-[13px] font-serif leading-relaxed text-[#1A2230] italic">
                    "{zoomedMemory.caption}"
                  </p>

                  <div className="pt-2.5 border-t border-[#2563EB]/15 flex items-center justify-between">
                    <div>
                      <span className="text-[8px] uppercase font-mono text-slate-500 block">
                        Written by Honorable Guest
                      </span>
                      {isInstagramHandle(zoomedMemory.guestName) ? (
                        <a 
                          href={getInstagramLink(zoomedMemory.guestName)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-bold text-[#2563EB] hover:underline inline-flex items-center space-x-1 font-mono"
                        >
                          <Instagram className="w-3.5 h-3.5 mr-1" />
                          <span>{zoomedMemory.guestName}</span>
                        </a>
                      ) : (
                        <span className="text-xs font-bold text-[#1A2230] font-mono">
                          {zoomedMemory.guestName}
                        </span>
                      )}
                    </div>

                    <span className="text-[9px] bg-[#2563EB]/10 px-2 py-1 rounded-sm text-[#2563EB] font-mono uppercase">
                      Photo Frame
                    </span>
                  </div>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </section>
  );
}
