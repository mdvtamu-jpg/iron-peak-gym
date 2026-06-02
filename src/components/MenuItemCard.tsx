import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageSquare, ArrowRight } from 'lucide-react';
import { MenuItem } from '../types';

interface MenuItemCardProps {
  key?: string | number;
  item: MenuItem;
  index: number;
  isFav: boolean;
  dishStats: Record<string, { likesCount?: number; commentCount?: number }>;
  onInspect: (item: MenuItem) => void;
  isFirst: boolean;
  filteredCount: number;
  isCompactMode: boolean; // Fully custom view selector requested by the environment guidelines
}

export default function MenuItemCard({
  item,
  index,
  isFav,
  dishStats,
  onInspect,
  isFirst,
  filteredCount,
  isCompactMode
}: MenuItemCardProps) {
  const [cycleIndex, setCycleIndex] = useState(0);

  // Auto-rotate through internal recipes (options) every 8 seconds per Rule 1
  useEffect(() => {
    if (!item.options || item.options.length <= 1) return;
    const interval = setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % item.options!.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [item]);

  // Determine current display values based on active option cycle
  const hasOptions = item.options && item.options.length > 0;
  const currentOption = hasOptions ? item.options![cycleIndex] : null;

  // Image cycles through suboptions or defaults to parent
  const currentImage = currentOption?.image || item.image;

  // Title dynamically switches to the name of the currently selected option/sub-recipe
  const currentName = currentOption ? currentOption.name : item.name;

  // Price cycles or defaults
  const basePrice = item.price;
  const priceDelta = currentOption ? currentOption.priceDelta : 0;
  const currentPrice = basePrice + priceDelta;

  // Aggregated total likes / comments of the parent item and all its nested sub-recipes combined (Rule 2)
  const aggregateLikes = item.options 
    ? item.options.reduce((sum, opt) => sum + (dishStats[`${item.id}_${opt.id}`]?.likesCount || 0), 0) + (dishStats[item.id]?.likesCount || 0) 
    : (dishStats[item.id]?.likesCount || 0);

  const aggregateComments = item.options 
    ? item.options.reduce((sum, opt) => sum + (dishStats[`${item.id}_${opt.id}`]?.commentCount || 0), 0) + (dishStats[item.id]?.commentCount || 0) 
    : (dishStats[item.id]?.commentCount || 0);

  const getCourseDescriptor = () => {
    switch (item.category) {
      case 'memberships': return '✦ Full Access Membership';
      case 'training': return '✦ One-on-One Coaching';
      case 'classes': return '✦ Group Class Program';
      case 'trainers': return '✦ Certified Coach';
      default: return '✦ Iron Peak Program';
    }
  };

  const getOriginLabel = () => {
    switch (item.category) {
      case 'memberships': return 'Unlimited Gym Access';
      case 'training': return 'Personalised Coaching';
      case 'classes': return 'Expert-Led Sessions';
      case 'trainers': return 'Certified Professional';
      default: return 'Iron Peak Fitness';
    }
  };

  if (isCompactMode) {
    // Elegant luxury minimalist list design, completely distinct from default grid layout
    return (
      <motion.div
        layout
        onClick={() => onInspect(item)}
        className="bg-[#FFFFFF] hover:bg-[#F1F5F9] border border-[#2563EB]/20 transition-all duration-300 py-4 px-5 rounded-lg flex items-center justify-between gap-4 cursor-pointer group shadow-sm text-left relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#2563EB] to-amber-700 opacity-60 group-hover:opacity-100 transition-opacity" />
        
        <div className="flex items-center space-x-4 min-w-0">
          <img 
            src={currentImage} 
            alt={currentName} 
            className="w-12 h-12 object-cover rounded-md border border-[#2563EB]/25 shrink-0" 
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <span className="text-[8px] tracking-widest uppercase text-[#2563EB] font-mono block">
              {getCourseDescriptor()}
            </span>
            <h4 className="text-sm font-serif font-semibold text-[#1A2230] truncate group-hover:text-[#2563EB] transition-all mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>{currentName}</span>
              {item.nepaliName && (
                <span className="text-xs text-amber-500/80 font-normal">
                  ({item.nepaliName})
                </span>
              )}
            </h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] text-slate-500 font-mono">
                {getOriginLabel()}
              </span>
              <span className={`px-1.5 py-0.5 text-[7px] font-mono font-bold rounded-sm ${
                item.spicyLevel === 3 ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                item.spicyLevel === 2 ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                item.spicyLevel === 1 ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
                'bg-slate-500/10 text-slate-500 border border-slate-500/20'
              }`}>
                {item.spicyLevel === 0 ? 'Not Spicy' : `🌶️ Lvl ${item.spicyLevel}`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-5 shrink-0">
          <div className="text-right font-mono">
            <span className="text-xs font-bold text-[#2563EB] block">
              NRs. {currentPrice}
            </span>
            <span className="text-[8px] uppercase text-slate-500 block mt-0.5">
              ❤️ {aggregateLikes} Enjoys
            </span>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#2563EB] group-hover:translate-x-1 transition-all" />
        </div>
      </motion.div>
    );
  }

  // Double-column wide / single grid design
  return (
    <motion.div
       layout
       onClick={() => onInspect(item)}
       className={`bg-[#FFFFFF] border border-[#2563EB]/20 text-[#1A2230] shadow-scrapbook hover:shadow-polaroid bouncy-hover transition-all duration-400 overflow-hidden flex flex-col h-full cursor-pointer group text-left relative rounded-lg ${
         isFirst && filteredCount > 1 ? 'md:col-span-2 md:grid md:grid-cols-12 gap-1 items-stretch' : ''
       }`}
    >
      {/* Dynamic light thread on first luxury highlighted recipe */}
      {isFirst && filteredCount > 1 && (
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#2563EB] via-orange-500 to-[#2563EB] z-10" />
      )}

      {/* Embedded interactive engine signpost */}
      <div className="absolute top-3.5 right-4 z-10 flex items-center space-x-1.5 bg-[#FFFFFF]/95 border border-[#2563EB]/25 backdrop-blur-xs py-1 px-2 rounded-lg text-[8px] tracking-widest font-mono text-[#2563EB]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-pulse" />
        <span>LIVE</span>
      </div>

      {/* Photo Frame displaying cycling images */}
      <div className={`relative w-full overflow-hidden shrink-0 bg-[#FFFFFF] border-b border-[#2563EB]/15 ${
        isFirst && filteredCount > 1 
          ? 'h-64 sm:h-auto md:col-span-5 md:border-b-0 md:border-r md:border-[#2563EB]/15' 
          : 'h-52'
      }`}>
        <div className="w-full h-full relative group-hover:scale-101 duration-500 transition-all">
          <AnimatePresence mode="popLayout">
            <motion.img
              key={currentImage}
              initial={{ opacity: 0.75, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.75 }}
              transition={{ duration: 1.2 }}
              src={currentImage}
              alt={currentName}
              className="w-full h-full absolute inset-0 object-cover filter brightness-[0.88] contrast-[1.05]"
              referrerPolicy="no-referrer"
            />
          </AnimatePresence>
        </div>

        {/* Index counter sticker */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none select-none">
          <span className="px-3 py-1 text-[8.5px] font-bold bg-[#FFFFFF]/90 text-[#1A2230] border border-[#2563EB]/25 uppercase tracking-wider rounded-sm shadow-xs font-mono">
             N° 0{index + 1}
          </span>
          
          {/* Heart indicator if favorited */}
          {isFav && (
            <span className="p-1 px-1.5 bg-[#FFFFFF]/90 border border-[#2563EB]/20 text-[#2563EB] text-[10px] flex items-center justify-center rounded-sm shadow-xs animate-pulse">
              <Heart className="w-3 text-[#2563EB] fill-current" />
            </span>
          )}
        </div>
 
        {/* Cost Label with luxury gold trims */}
        <div className="absolute bottom-4 right-4 py-1 px-3 bg-[#FFFFFF]/90 border border-[#2563EB]/30 text-[#2563EB] text-[11px] font-bold tracking-wide shadow-xs rounded-sm font-mono">
          NRs. {currentPrice}
        </div>
      </div>

      {/* Card context info */}
      <div className={`p-5 flex-1 flex flex-col justify-between space-y-4 ${
        isFirst && filteredCount > 1 ? 'md:col-span-7' : ''
      }`}>
        <div className="space-y-2 text-left">
          
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] tracking-widest uppercase font-bold text-[#2563EB] block leading-none font-sans">
              {getCourseDescriptor()}
            </span>
            
            <span className={`px-2 py-0.5 text-[8px] font-mono font-bold tracking-wider rounded-full flex items-center gap-1 ${
              item.spicyLevel === 3 ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
              item.spicyLevel === 2 ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
              item.spicyLevel === 1 ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
              'bg-slate-500/10 text-slate-500 border border-slate-500/20'
            }`}>
              {item.spicyLevel === 0 ? '🌶️ Not Spicy' : `🌶️ Spice Lvl ${item.spicyLevel}`}
            </span>
          </div>

          <div className="space-y-0.5 pt-1">
            <h3 className="text-md sm:text-[17px] font-serif text-[#1A2230] group-hover:text-[#2563EB] transition-colors duration-250 leading-tight">
              <AnimatePresence mode="wait">
                <motion.span
                  key={currentName}
                  initial={{ opacity: 0, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -2 }}
                  transition={{ duration: 0.25 }}
                  className="block"
                >
                  {currentName}
                </motion.span>
              </AnimatePresence>
            </h3>
            {item.nepaliName && (
              <span className="text-[11px] font-serif text-amber-500/90 block font-normal tracking-wide leading-tight">
                {item.nepaliName}
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-500 font-serif line-clamp-2 pt-1 font-light min-h-[32px]">
            {currentOption ? currentOption.description : item.description}
          </p>
        </div>

        {/* Heritage origins block */}
        <div className="py-2 px-3 bg-[#FFFFFF]/85 border-l-2 border-[#2563EB] text-left border border-y-[#2563EB]/10">
          <span className="text-[8.5px] uppercase tracking-wider text-slate-500 block font-mono leading-none">
            Origins • {getOriginLabel()}
          </span>
        </div>

        {/* Dynamic Aggregated Likes and reviews ledger */}
        <div className="flex items-center justify-between pt-3 border-t border-[#2563EB]/15 shrink-0 select-none">
          <div className="flex items-center gap-3 font-mono text-[9px] text-slate-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5" title="Aggregated Likes of All Variants">
              <Heart className="w-3.5 h-3.5 text-[#2563EB] fill-current" />
              {aggregateLikes} Enjoys
            </span>
            <span className="flex items-center gap-1.5" title="Total reviews across all options">
              <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
              {aggregateComments} Reviews
            </span>
          </div>
          
          <div className="text-[9.5px] uppercase font-bold flex items-center space-x-1 text-[#1A2230] tracking-wider group-hover:translate-x-1 duration-250 transition-transform font-mono shrink-0">
            <span>INSPECT & CUSTOMIZE</span>
            <ArrowRight className="w-3 h-3 text-[#2563EB]" />
          </div>
        </div>

      </div>
    </motion.div>
  );
}
