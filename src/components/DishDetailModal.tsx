import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Heart, Sparkle, Sparkles, MessageCircle, Flame } from 'lucide-react';
import { MenuItem, MenuItemOption } from '../types';
import DishReviews from './DishReviews';
import { doc, getDoc, setDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHelper';

interface DishDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  menuItem: MenuItem | null;
  allDishStats?: Record<string, { likesCount?: number; commentCount?: number }>;
  isAdmin?: boolean;
  dbCategories?: any[];
  dbTags?: any[];
  onFilterByCategory?: (catId: string) => void;
  onFilterByDietary?: (dietId: string) => void;
}

export default function DishDetailModal({
  isOpen,
  onClose,
  menuItem,
  allDishStats,
  isAdmin,
  dbCategories = [],
  dbTags = [],
  onFilterByCategory,
  onFilterByDietary,
}: DishDetailModalProps) {
  if (!isOpen || !menuItem) return null;

  // Local interactive option states
  const [selectedOption, setSelectedOption] = useState<MenuItemOption | null>(
    menuItem.options && menuItem.options.length > 0 ? menuItem.options[0] : null
  );
  const [isLoved, setIsLoved] = useState<boolean>(false);
  const [showLoveAnimation, setShowLoveAnimation] = useState<boolean>(false);

  const activeDishId = selectedOption ? `${menuItem.id}_${selectedOption.id}` : menuItem.id;
  
  // Rule 2. Contextual Metadata:
  // - Outer View (Main Menu): total aggregated sum of likes and reviews combined.
  // - Inner View (Modal): stats isolate and show only the likes and reviews for the specific active option/sub-recipe.
  const currentStats = allDishStats?.[activeDishId];

  // Reset selected option when active menu item changes
  useEffect(() => {
    if (menuItem) {
      setSelectedOption(menuItem.options && menuItem.options.length > 0 ? menuItem.options[0] : null);
    }
  }, [menuItem]);

  // Read current live loved status based on selected suboption/variant
  useEffect(() => {
    if (activeDishId) {
      const loved = localStorage.getItem(`hasLiked-${activeDishId}`) === 'true';
      setIsLoved(loved);
    }
  }, [activeDishId]);

  const toggleFavorite = async () => {
    const newState = !isLoved;
    setIsLoved(newState);

    try {
      const statsRef = doc(db, 'gym_program_stats', activeDishId);
      const snap = await getDoc(statsRef);
      if (newState) {
        // Increment live database likesCount
        if (!snap.exists()) {
          await setDoc(statsRef, { likesCount: 1 });
        } else {
          await updateDoc(statsRef, { likesCount: increment(1) });
        }
        localStorage.setItem(`hasLiked-${activeDishId}`, 'true');
        setShowLoveAnimation(true);
        setTimeout(() => setShowLoveAnimation(false), 800);
      } else {
        // Decrement live database likesCount
        if (snap.exists() && (snap.data().likesCount || 0) > 0) {
          await updateDoc(statsRef, { likesCount: increment(-1) });
        }
        localStorage.removeItem(`hasLiked-${activeDishId}`);
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `dish_stats/${activeDishId}`);
    }
  };

  const basePrice = menuItem.price;
  const priceDelta = selectedOption ? selectedOption.priceDelta : 0;
  const singlePrice = basePrice + priceDelta;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto" id="premium-modal-viewport">
      {/* Sleek low-key dark backdrop */}
      <motion.div
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         exit={{ opacity: 0 }}
         onClick={onClose}
         className="fixed inset-0 bg-[#FFFFFF]/90 backdrop-blur-md"
      />

      {/* Luxury gold-embedded modal chassis */}
      <motion.div
         initial={{ opacity: 0, y: 30, scale: 0.99 }}
         animate={{ opacity: 1, y: 0, scale: 1 }}
         exit={{ opacity: 0, y: 30, scale: 0.99 }}
         transition={{ type: "spring", damping: 30, stiffness: 240 }}
         className="relative w-full max-w-2xl bg-[#FFFFFF] border border-[#2563EB]/25 text-[#1A2230] rounded-lg shadow-polaroid overflow-hidden max-h-[92vh] flex flex-col z-10"
         id="premium-modal-shell"
      >
        {/* Close and Favorite overlay buttons */}
        <div className="absolute top-5 right-5 z-20 flex gap-2">
          <button
            onClick={toggleFavorite}
            className="p-3 bg-[#FFFFFF]/90 border border-[#2563EB]/30 hover:border-[#2563EB]/60 text-[#2563EB] focus:outline-none transition-all rounded-full cursor-pointer shadow-sm hover:scale-105"
            title="Mark Favorite"
            type="button"
          >
            <Heart className={`w-4 h-4 transition-all ${
              isLoved ? 'fill-current text-[#2563EB] scale-110' : 'text-[#2563EB]'
            }`} />
          </button>
          
          <button
            onClick={onClose}
            className="p-3 bg-[#FFFFFF]/90 border border-[#2563EB]/30 hover:border-[#2563EB]/60 text-slate-600 hover:text-[#1A2230] focus:outline-none transition-all rounded-full cursor-pointer shadow-sm hover:scale-105"
            title="Close Book"
            type="button"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal scrolling body */}
        <div className="overflow-y-auto flex-1 pb-6 text-left scrollbar-none">
          
          {/* Main Visual Frame */}
          <div className="relative h-64 sm:h-80 w-full overflow-hidden border-b border-[#2563EB]/20 bg-[#FFFFFF]">
            <img
              src={selectedOption?.image || menuItem.image}
              alt={selectedOption?.name || menuItem.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none filter contrast-[1.05] brightness-[0.88]"
            />
            {/* Soft vignette gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#FFFFFF] via-[#FFFFFF]/45 to-transparent pointer-events-none" />

            {/* Title display - Rule 3. Dynamic Titling: Name switches dynamically according to selected recipe suboption */}
            <div className="absolute bottom-6 left-6 right-6 space-y-1">
              <div className="inline-flex items-center space-x-1.5 bg-[#2563EB]/15 border border-[#2563EB]/40 text-[#2563EB] text-[9px] uppercase tracking-[0.2em] font-medium px-3 py-1 rounded-sm backdrop-blur-md">
                <span>🔱 HIMALAYAN GASTRONOMY</span>
              </div>
              
              <h2 className="text-2xl sm:text-3xl font-serif text-[#1A2230] tracking-tight pt-1">
                {selectedOption?.name || menuItem.name}
              </h2>
            </div>
          </div>

          <div className="px-6 sm:px-8 py-6 space-y-6">
            
            {/* Detailed isolated stats view for Modal suboption - Rule 2 */}
            <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#2563EB]/15">
              <div className="flex items-center gap-3 px-3 py-1.5 text-[10px] bg-[#FFFFFF] border border-[#2563EB]/15 text-[#1A2230] font-mono tracking-wider rounded-sm">
                <span className="flex items-center gap-1.5 text-[#2563EB]" title="Isolated likes">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  {currentStats?.likesCount || 0} Likes
                </span>
                <span className="border-l border-[#2563EB]/20 pl-3 flex items-center gap-1.5 text-slate-600" title="Isolated reviews">
                  <span>✒️</span>
                  {currentStats?.commentCount || 0} Ledger Reviews
                </span>
              </div>

              {/* Category tag filter button */}
              {(() => {
                const isClickable = typeof onFilterByCategory === 'function';
                const catObj = dbCategories.find(c => c.id === menuItem.category);
                const catLabel = catObj ? catObj.label : menuItem.category;
                
                return (
                  <button
                    onClick={() => {
                      if (onFilterByCategory) {
                        onFilterByCategory(menuItem.category);
                        onClose();
                      }
                    }}
                    disabled={!isClickable}
                    type="button"
                    className={`px-3 py-1.5 text-[9px] uppercase font-bold border border-[#2563EB]/20 text-slate-600 bg-[#FFFFFF] tracking-wider rounded-sm flex items-center transition-all ${
                      isClickable ? 'hover:bg-[#2563EB]/10 hover:border-[#2563EB] cursor-pointer' : ''
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] mr-1.5 animate-pulse" />
                    Collection: {catLabel}
                  </button>
                );
              })()}

              {/* Tag buttons */}
              {menuItem.dietary.map((tag) => {
                const isClickable = typeof onFilterByDietary === 'function';
                const handleClick = () => {
                  if (onFilterByDietary) {
                    const matched = dbTags.find(t => t.label === tag || t.id === tag);
                    onFilterByDietary(matched ? matched.id : tag);
                    onClose();
                  }
                };

                return (
                  <button
                    key={tag}
                    onClick={handleClick}
                    disabled={!isClickable}
                    type="button"
                    className={`px-3 py-1.5 text-[9px] uppercase font-semibold border border-[#2563EB]/20 text-slate-600 bg-[#FFFFFF] tracking-wider rounded-sm flex items-center transition-all ${
                      isClickable ? 'hover:bg-[#2563EB]/10 hover:border-[#2563EB] cursor-pointer' : ''
                    }`}
                  >
                    {tag === 'Vegetarian' || tag === 'Vegan' ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] mr-1.5" />
                    ) : tag === 'Chef Special' ? (
                      <Sparkles className="w-3.5 h-3.5 text-[#2563EB] mr-1.5 fill-current animate-pulse" />
                    ) : (
                      <Flame className="w-3.5 h-3.5 text-orange-500 mr-1.5" />
                    )}
                    {tag}
                  </button>
                );
              })}
            </div>

            {/* Profile Context description */}
            <div className="bg-[#FFFFFF] border-l-2 border-[#2563EB] p-5 shadow-sm rounded-r-md border-y border-r border-[#2563EB]/15">
              <h3 className="text-[10px] uppercase font-bold tracking-[0.15em] text-[#2563EB] font-sans">
                Gastronomy Profile
              </h3>
              <p className="text-sm sm:text-base leading-relaxed text-[#1A2230] font-serif pt-2 whitespace-pre-line">
                {menuItem.description}
              </p>
            </div>

            {/* NESTED ENSEMBLE SUB-RECIPES */}
            {menuItem.options && menuItem.options.length > 0 && (
              <div className="p-5 bg-[#FFFFFF] border border-[#2563EB]/15 rounded-md relative shadow-sm">
                
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 border-b border-[#2563EB]/15 pb-2">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-[#2563EB]" />
                    <h4 className="text-[10px] uppercase font-bold tracking-widest text-[#2563EB] font-sans">
                      {menuItem.optionsLabel || 'Options'}
                    </h4>
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono">
                    Select an option to see its details and reviews
                  </span>
                </div>

                {/* Sub-recipes variation buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {menuItem.options.map((opt) => {
                    const isSelected = selectedOption?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setSelectedOption(opt)}
                        type="button"
                        className={`w-full flex items-center p-3 rounded-sm border text-left transition-all duration-300 focus:outline-none cursor-pointer ${
                          isSelected
                            ? 'bg-[#2563EB]/10 border-[#2563EB] text-[#1A2230] font-bold'
                            : 'bg-[#FFFFFF] border-[#2563EB]/15 text-slate-500 hover:border-[#2563EB]/30'
                        }`}
                      >
                        {opt.image && (
                          <img 
                            src={opt.image} 
                            alt={opt.name} 
                            className={`w-10 h-10 object-cover rounded-sm mr-3 border ${
                              isSelected ? 'border-[#2563EB]' : 'border-[#2563EB]/15'
                            }`} 
                          />
                        )}
                        <div className="flex flex-col justify-center flex-1 overflow-hidden">
                          <span className="text-[11px] uppercase tracking-wide leading-tight">{opt.name}</span>
                          {opt.priceDelta > 0 && (
                            <span className="text-[10px] text-[#2563EB] mt-0.5 font-mono">
                              +{opt.priceDelta} NRs.
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Sub-recipe specifics details card */}
                {selectedOption && (
                  <motion.div
                    key={selectedOption.id}
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 border border-dashed border-[#2563EB]/25 mt-4 bg-[#FFFFFF] rounded-md text-[#1A2230] text-xs leading-relaxed space-y-3"
                  >
                    <div>
                      <span className="uppercase text-[9px] text-[#2563EB] block font-semibold tracking-wider font-sans">Vedic Craft & Prep</span>
                      <p className="mt-0.5 text-slate-600 font-serif leading-relaxed">{selectedOption.description}</p>
                    </div>

                    {selectedOption.proteinSource && (
                      <div className="p-3 bg-[#FFFFFF] border-l border-[#2563EB] rounded-r-md">
                        <span className="text-[9px] uppercase tracking-wider block text-slate-500 font-bold font-sans">Program Highlight</span>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 font-serif">{selectedOption.proteinSource}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#2563EB]/15 text-left">
                      <div>
                        <span className="text-[9px] tracking-wider text-slate-500 uppercase block font-bold font-sans">Critique Review:</span>
                        <p className="text-slate-600 mt-0.5 text-[11px] leading-relaxed font-sans">{selectedOption.whyPeopleLoveIt}</p>
                      </div>
                      <div>
                        <span className="text-[9px] tracking-wider text-slate-500 uppercase block font-bold font-sans">Details:</span>
                        <p className="italic text-slate-500 leading-relaxed text-[11px] mt-0.5 font-serif">"{selectedOption.funFact}"</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {/* Reviews */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#FFFFFF] border border-[#2563EB]/15 rounded-md p-4.5 space-y-1 shadow-sm">
                <span className="text-[9px] uppercase tracking-wider text-[#2563EB] block font-bold font-sans">Legendary Devotedness</span>
                <p className="text-xs leading-relaxed text-slate-600 font-serif">
                  {menuItem.whyLoved}
                </p>
              </div>
 
              <div className="bg-[#FFFFFF] border border-[#2563EB]/15 rounded-md p-4.5 space-y-1 shadow-sm">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold font-sans">About This Option</span>
                <p className="italic text-xs leading-relaxed text-slate-500 font-serif">
                  "{menuItem.fact}"
                </p>
              </div>
            </div>

            {/* Ingredients components */}
            <div className="space-y-2">
              <h4 className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block text-left font-sans">
                What's Included
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {(selectedOption ? selectedOption.ingredients : menuItem.ingredients).map((ing) => (
                  <span
                    key={ing}
                    className="bg-[#FFFFFF] border border-[#2563EB]/15 hover:border-[#2563EB] text-[#1A2230] px-3 py-1 text-[10.5px] tracking-wide rounded-sm shadow-xs transition-all duration-200"
                  >
                    ✦ {ing}
                  </span>
                ))}
              </div>
            </div>

            {/* Interactive guest ledger review section */}
            <div className="border-t border-[#2563EB]/15 pt-6">
              <DishReviews dishId={activeDishId} isAdmin={isAdmin} />
            </div>
          </div>
        </div>

        {/* Modal base locking toolbar */}
        <div className="border-t border-[#2563EB]/20 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#FFFFFF] relative z-10 text-left">
          <div className="flex items-center space-x-3">
            <span className="text-[9px] text-[#2563EB] uppercase font-bold tracking-widest font-mono">
              Imperial Rate:
            </span>
            <div className="py-1 px-4 bg-[#FFFFFF] border border-[#2563EB]/25 rounded-sm">
              <span className="text-sm font-bold text-[#1A2230] font-mono">
                NRs. {singlePrice}
              </span>
            </div>
          </div>
 
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-7 h-11 bg-[#2563EB] hover:bg-amber-600 text-[#FFFFFF] text-[10px] uppercase tracking-widest font-bold transition-all rounded-sm cursor-pointer shadow-sm hover:shadow-md"
            type="button"
          >
            Close Reviews
          </button>
        </div>

        {/* Heart appreciation animation overlay */}
        <AnimatePresence>
          {showLoveAnimation && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: [1, 1.4, 1], opacity: [0, 1, 0] }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center text-[#2563EB]"
            >
              <Heart className="w-24 h-24 fill-current drop-shadow-md" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
