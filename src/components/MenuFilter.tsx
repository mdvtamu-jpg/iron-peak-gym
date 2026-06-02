import { Search, Sparkles, Heart, ChefHat, Flame, Award, Compass } from 'lucide-react';
import { CategoryTab } from '../types';

interface MenuFilterProps {
  categories: CategoryTab[];
  activeCategory: string;
  onActiveCategoryChange: (id: any) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  selectedDietary: string; // active tag filter
  onDietaryChange: (diet: string) => void; // toggle tag filter
  tags: any[];
}

export default function MenuFilter({
  categories,
  activeCategory,
  onActiveCategoryChange,
  searchQuery,
  onSearchQueryChange,
  selectedDietary,
  onDietaryChange,
  tags
}: MenuFilterProps) {
  // Map internal technical tag names to beautiful human-friendly labels shown in screenshot
  const getDietaryPillLabel = (tagId: string, originalLabel: string) => {
    if (tagId === 'all') return 'All Programs';
    if (tagId === 'Vegetarian' || originalLabel.includes('Vegetarian')) return 'Vegetarian Only';
    if (tagId === 'Gluten-Free' || originalLabel.includes('Gluten-Free')) return 'Gluten-Free';
    if (tagId === 'Chef Special' || originalLabel.includes('Special')) return 'Chef Specials';
    return originalLabel;
  };

  const tagFilters = [
    { label: 'All Programs', value: 'all' },
    ...tags
      .filter(tg => tg.id !== 'all' && tg.id !== 'Vegan') // Keep clean selection aligned with screenshot
      .map(tg => ({ label: getDietaryPillLabel(tg.id, tg.label), value: tg.id }))
  ];

  return (
    <div className="space-y-6 text-left" id="royal-bistro-portal">
      
      {/* Search Input Bar (Directly top as seen in screenshot) */}
      <div className="space-y-2">
        <div className="relative" id="main-search-wrapper">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-[#2563EB]/80" />
          </div>
          <input
            id="search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search programs, classes, trainers..."
            className="w-full text-xs bg-[#FFFFFF]/85 border border-[#2563EB]/20 focus:border-[#2563EB] text-[#1A2230] placeholder-slate-500 py-3 pl-10 pr-12 rounded-lg focus:outline-none transition-all duration-300 font-sans shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchQueryChange('')}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-[10px] text-slate-500 hover:text-[#1A2230] font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
              type="button"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Category list */}
      <div className="space-y-2.5">
        <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500 font-bold block font-mono">
          SELECT HIMALAYAN PATH
        </span>
        
        <div className="flex flex-col gap-2 pt-0.5" id="category-scroller-tabs">
          {categories.map((tab) => {
            const isActive = activeCategory === tab.id;
            
            // Map labels to match screenshot exactly
            let displayLabel = tab.label;
            if (tab.id === 'all') displayLabel = 'All Programs';
            if (tab.id === 'signatures') displayLabel = 'Royal Signature';
            if (tab.id === 'memberships') displayLabel = 'Memberships';
            if (tab.id === 'beverages') displayLabel = 'Himalayan Brews';

            return (
              <button
                key={tab.id}
                onClick={() => onActiveCategoryChange(tab.id)}
                type="button"
                className={`group flex items-center justify-between py-2.5 px-4 rounded-lg transition-all duration-300 focus:outline-none text-left cursor-pointer border ${
                  isActive
                    ? 'bg-[#2563EB] border-[#2563EB] text-[#1A2230] font-bold shadow-md'
                    : 'bg-[#FFFFFF]/80 border-[#2563EB]/15 text-[#1A2230] hover:border-[#2563EB]/40 hover:bg-[#F1F5F9]'
                }`}
              >
                <div className="flex items-center space-x-3.5 text-xs">
                  {tab.id === 'all' && (
                    <ChefHat className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#1A2230]' : 'text-[#2563EB]'}`} />
                  )}
                  {tab.id === 'signatures' && (
                    <Sparkles className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#1A2230]' : 'text-[#2563EB]'}`} />
                  )}
                  {tab.id === 'beverages' && (
                    <Compass className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#1A2230]' : 'text-[#2563EB]'}`} />
                  )}
                  {tab.id === 'bakes' && (
                    <Flame className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#1A2230]' : 'text-[#2563EB]'}`} />
                  )}
                  <span className="uppercase font-semibold tracking-wider font-sans text-xs">
                    {displayLabel}
                  </span>
                </div>
                
                {isActive ? (
                  <span className="text-[#1A2230] text-xs font-bold leading-none">✦</span>
                ) : (
                  <span className="text-[#2563EB]/70 text-[10px] group-hover:translate-x-1 transition-transform">→</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* DIETARY FILTERS - Pills wrap (Per screenshot) */}
      <div className="space-y-2.5 pt-4 border-t border-[#2563EB]/10">
        <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500 font-bold block font-mono">
          DIETARY FILTERS:
        </span>
        
        <div className="flex flex-wrap gap-2 pt-0.5">
          {tagFilters.map((tg) => {
            const isSelected = selectedDietary === tg.value;
            
            // Build the classes matching the exact white pill and dark outlines in the screenshot
            let pillClasses = "";
            if (tg.value === 'all') {
              pillClasses = isSelected
                ? "bg-white text-slate-900 font-bold shadow-sm"
                : "bg-[#FFFFFF]/80 text-slate-600 border border-[#2563EB]/15 hover:border-slate-500 hover:bg-[#F1F5F9]";
            } else {
              pillClasses = isSelected
                ? "bg-[#2563EB]/15 text-[#2563EB] border border-[#2563EB] font-semibold"
                : "bg-[#FFFFFF]/80 text-slate-600 border border-[#2563EB]/15 hover:border-slate-500 hover:bg-[#F1F5F9]";
            }

            return (
              <button
                key={tg.value}
                onClick={() => onDietaryChange(tg.value)}
                className={`flex items-center space-x-1.5 px-4 py-2 rounded-full text-[10px] uppercase font-bold tracking-wider transition-all duration-300 cursor-pointer ${pillClasses}`}
                type="button"
              >
                  {tg.value === 'Vegetarian' && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-0.5 shrink-0" />
                  )}
                  {tg.value === 'Chef Special' && (
                    <span className="text-[10px] text-amber-500 shrink-0">★</span>
                  )}
                  <span className="font-sans block leading-none">{tg.label}</span>
                  {isSelected && tg.value !== 'all' && (
                    <Heart className="w-2.5 h-2.5 text-[#2563EB] fill-current shrink-0 animate-pulse" />
                  )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
