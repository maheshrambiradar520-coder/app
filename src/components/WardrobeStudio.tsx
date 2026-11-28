import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  Heart,
  IndianRupee,
  Layers,
  LayoutGrid,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import {
  FormalityLevel,
  OccasionType,
  StyleAesthetic,
  WardrobeCategory,
  WardrobeItem,
} from '../types/rewear';
import { ASSETS, getColorHex } from '../data/assets';
import { inferRuleBasedClothingTags } from '../services/fashionEngine';
import { filterWardrobeByUsage, WardrobeUsageBucket } from '../services/smartSearchEngine';
import { FashionImage } from './BrandLogo';
import { StaggerCard } from './MotionPrimitives';

const CATEGORIES: Array<'All' | WardrobeCategory> = [
  'All',
  'Shirts',
  'T-shirts',
  'Trousers',
  'Jeans',
  'Jackets',
  'Blazers',
  'Dresses',
  'Ethnic wear',
  'Sneakers',
  'Formal shoes',
  'Watches',
  'Accessories',
];

const FORMALITIES: FormalityLevel[] = ['Casual', 'Smart Casual', 'Formal', 'Festive'];
const SEASONS: Array<NonNullable<WardrobeItem['season']>> = [
  'All-Season',
  'Summer',
  'Monsoon',
  'Winter',
];
const ALL_OCCASIONS: OccasionType[] = [
  'College',
  'Interview',
  'Office',
  'Wedding',
  'Party',
  'Date',
  'Casual outing',
  'Farewell',
  'Festival',
  'Travel',
];

const SAMPLE_UPLOAD_PRESETS = [
  { label: 'Crisp White Linen Shirt', fileName: 'white_linen_oxford_shirt.jpg', image: ASSETS.whiteLinenShirt },
  { label: 'Midnight Navy Formal Suit', fileName: 'navy_wool_formal_blazer.jpg', image: ASSETS.navyFormalSuit },
  { label: 'Ivory Silk Festive Kurta', fileName: 'ivory_embroidered_kurta.jpg', image: ASSETS.ivoryKurta },
];

export const WardrobeStudio: React.FC = () => {
  const {
    wardrobe,
    addWardrobeItem,
    updateWardrobeItem,
    deleteWardrobeItem,
    toggleWardrobeFavorite,
    markItemWorn,
    openSellWithWardrobeItem,
    cloudSynced,
    geminiConfigured,
    notify,
  } = useReWear();

  const [selectedCategory, setSelectedCategory] = useState<'All' | WardrobeCategory>('All');
  const [usageBucket, setUsageBucket] = useState<WardrobeUsageBucket>('all');
  const [search, setSearch] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'collections'>('grid');

  // Upload & Gemini Recognition Modal State
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WardrobeItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewImg, setPreviewImg] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [fileName, setFileName] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<'none' | 'gemini' | 'rule-based'>('none');
  const [analysisError, setAnalysisError] = useState<string>('');
  const [aiSuggestionNote, setAiSuggestionNote] = useState<string>('');

  // Editable Tag & Garment Measurement Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<WardrobeCategory>('Shirts');
  const [color, setColor] = useState('White');
  const [pattern, setPattern] = useState('Solid');
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('M');
  const [formality, setFormality] = useState<FormalityLevel>('Smart Casual');
  const [season, setSeason] = useState<NonNullable<WardrobeItem['season']>>('All-Season');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [lengthCm, setLengthCm] = useState('');
  const [occasions, setOccasions] = useState<OccasionType[]>(['College', 'Office']);
  const [materialNote, setMaterialNote] = useState('');
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const unusedCount = useMemo(
    () => filterWardrobeByUsage(wardrobe, 'unused').length,
    [wardrobe],
  );
  const frequentCount = useMemo(
    () => filterWardrobeByUsage(wardrobe, 'frequent').length,
    [wardrobe],
  );

  const filtered = useMemo(() => {
    const bucketed = filterWardrobeByUsage(wardrobe, usageBucket);
    return bucketed.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (favoritesOnly && !item.favorite) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.name} ${item.brand} ${item.color} ${item.category} ${item.pattern}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wardrobe, usageBucket, selectedCategory, favoritesOnly, search]);

  const collections = useMemo(() => {
    const groups: Record<string, WardrobeItem[]> = {};
    for (const item of filtered) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return Object.entries(groups);
  }, [filtered]);

  const resetForm = () => {
    setEditingItem(null);
    setPreviewImg('');
    setFileName('');
    setAnalysisMode('none');
    setAnalysisError('');
    setAiSuggestionNote('');
    setName('');
    setCategory('Shirts');
    setColor('White');
    setPattern('Solid');
    setBrand('');
    setSize('M');
    setFormality('Smart Casual');
    setSeason('All-Season');
    setPurchasePrice('');
    setChestCm('');
    setLengthCm('');
    setOccasions(['College', 'Office']);
    setMaterialNote('');
    setFormError('');
  };

  const openAddModal = () => {
    resetForm();
    setUploadOpen(true);
  };

  const openEditModal = (item: WardrobeItem) => {
    setEditingItem(item);
    setPreviewImg(item.image);
    setName(item.name);
    setCategory(item.category);
    setColor(item.color);
    setPattern(item.pattern);
    setBrand(item.brand);
    setSize(item.size);
    setFormality(item.formality);
    setSeason(item.season || 'All-Season');
    setPurchasePrice(item.purchasePrice ? String(item.purchasePrice) : '');
    setChestCm(item.chestCm ? String(item.chestCm) : '');
    setLengthCm(item.lengthCm ? String(item.lengthCm) : '');
    setOccasions(item.occasions);
    setMaterialNote(item.materialNote || '');
    setAnalysisMode(item.aiTagged ? 'gemini' : 'none');
    setAnalysisError('');
    setAiSuggestionNote('');
    setFormError('');
    setUploadOpen(true);
  };

  const applyRuleBasedDraft = (fName: string) => {
    const draft = inferRuleBasedClothingTags(fName);
    setName(draft.suggestedName);
    setCategory(draft.category);
    setColor(draft.dominantColor);
    setPattern(draft.pattern);
    setFormality(draft.formality);
    setOccasions(draft.suitableOccasions);
    setMaterialNote(draft.visibleMaterial);
    setAiSuggestionNote(draft.stylingSuggestions);
    setAnalysisMode('rule-based');
  };

  const runGeminiRecognition = async (_base64Data: string, _mime: string, fName: string) => {
    setAnalyzing(true);
    setAnalysisError('');
    await new Promise((r) => window.setTimeout(r, 150));
    applyRuleBasedDraft(fName);
    setAnalyzing(false);
    notify(
      'Local Auto-Tagging Complete',
      'Review and adjust any garment tag before saving to IndexedDB.',
      'success',
    );
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setFileName(file.name);
    setMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewImg(dataUrl);
      applyRuleBasedDraft(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSamplePreset = async (preset: (typeof SAMPLE_UPLOAD_PRESETS)[number]) => {
    setPreviewImg(preset.image);
    setFileName(preset.fileName);
    setMimeType('image/jpeg');
    applyRuleBasedDraft(preset.fileName);
    setName(preset.label);
  };

  const toggleOccasion = (occ: OccasionType) => {
    setOccasions((prev) =>
      prev.includes(occ) ? prev.filter((o) => o !== occ) : [...prev, occ],
    );
  };

  const handleSaveGarment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter a garment name before saving.');
      return;
    }
    if (occasions.length === 0) {
      setFormError('Select at least one suitable occasion.');
      return;
    }
    setFormError('');

    const inferredStyles: StyleAesthetic[] =
      formality === 'Formal'
        ? ['Formal', 'Old Money', 'Classic']
        : formality === 'Festive'
          ? ['Traditional Indian', 'Luxury']
          : ['Minimalist', 'Smart Casual'];

    const parsedPrice = Number(purchasePrice);
    const parsedChest = Number(chestCm);
    const parsedLength = Number(lengthCm);

    if (editingItem) {
      updateWardrobeItem(editingItem.id, {
        name: name.trim(),
        category,
        color: color.trim() || 'Obsidian',
        pattern: pattern.trim() || 'Solid',
        brand: brand.trim() || 'Personal Closet',
        size: size.trim() || 'M',
        formality,
        season,
        purchasePrice: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : undefined,
        chestCm: Number.isFinite(parsedChest) && parsedChest > 0 ? parsedChest : undefined,
        lengthCm: Number.isFinite(parsedLength) && parsedLength > 0 ? parsedLength : undefined,
        occasions,
        materialNote,
        image: previewImg || editingItem.image,
      });
      notify('Garment updated', `${name.trim()} changes saved.`, 'success');
    } else {
      const newItem: WardrobeItem = {
        id: `w-user-${Date.now()}`,
        name: name.trim(),
        category,
        color: color.trim() || 'Obsidian',
        pattern: pattern.trim() || 'Solid',
        brand: brand.trim() || 'Personal Closet',
        size: size.trim() || 'M',
        occasions,
        styles: inferredStyles,
        formality,
        season,
        purchasePrice: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : undefined,
        chestCm: Number.isFinite(parsedChest) && parsedChest > 0 ? parsedChest : undefined,
        lengthCm: Number.isFinite(parsedLength) && parsedLength > 0 ? parsedLength : undefined,
        image: previewImg || ASSETS.whiteLinenShirt,
        favorite: false,
        wornCount: 0,
        materialNote: materialNote || undefined,
        aiTagged: analysisMode === 'gemini',
        isDemo: false,
      };
      addWardrobeItem(newItem);
    }
    setUploadOpen(false);
    resetForm();
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
              Digital Wardrobe Studio · {cloudSynced ? 'Synced to Firestore' : 'Local Session'}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              Your Closet, Indexed & Intelligent.
            </h1>
            <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] mt-1 tabular-nums">
              {wardrobe.length} garments indexed · Track wears, log measurements, and turn unused pieces into earnings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center p-1 bg-[#EFECE4] dark:bg-[#1A1A1A] rounded-xl border border-[#111111]/8 dark:border-[#2E2E2E]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-[#2A2A2A] text-[#111111] dark:text-white shadow-xs'
                    : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('collections')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'collections'
                    ? 'bg-white dark:bg-[#2A2A2A] text-[#111111] dark:text-white shadow-xs'
                    : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Collections
              </button>
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-semibold hover:bg-[#135A40] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Upload Clothing
            </button>
          </div>
        </div>

        {/* Usage Intelligence Tabs (All / Frequently Worn / Unused -> Sell or Rent) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All Closet (${wardrobe.length})` },
                { id: 'frequent', label: `Frequently Worn (${frequentCount})` },
                { id: 'unused', label: `Unused · Sell/Rent (${unusedCount})` },
              ] as Array<{ id: WardrobeUsageBucket; label: string }>
            ).map((bucket) => (
              <button
                key={bucket.id}
                type="button"
                onClick={() => setUsageBucket(bucket.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  usageBucket === bucket.id
                    ? 'bg-[#176B4D] text-white border-[#176B4D]'
                    : 'bg-white dark:bg-[#1A1A1A] border-[#111111]/10 dark:border-[#2E2E2E] text-[#111111] dark:text-[#F5F5F5]'
                }`}
              >
                {bucket.label}
              </button>
            ))}
          </div>

          {usageBucket === 'unused' && unusedCount > 0 && (
            <p className="text-xs text-[#176B4D] dark:text-[#C5A46D] font-medium">
              Tip: Click “Sell / Rent” on any rarely worn garment to pre-fill your marketplace listing.
            </p>
          )}
        </div>

        {/* Search + Filter Controls */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F5F5F] dark:text-[#A3A3A3]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by garment, colour, brand, or pattern..."
                aria-label="Search digital wardrobe"
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#176B4D]"
              />
            </div>
            <button
              type="button"
              onClick={() => setFavoritesOnly((f) => !f)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                favoritesOnly
                  ? 'bg-[#176B4D] text-white border-[#176B4D]'
                  : 'bg-white dark:bg-[#1A1A1A] border-[#111111]/12 dark:border-[#2E2E2E] text-[#5F5F5F] dark:text-[#A3A3A3] hover:border-[#176B4D]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-[#C5A46D] text-[#C5A46D]' : ''}`} />
              Favourites Only
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111]'
                    : 'bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] text-[#5F5F5F] dark:text-[#A3A3A3]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Wardrobe Grid / Collection Output */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] space-y-3">
            <p className="font-editorial text-2xl font-medium">No matching garments found</p>
            <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3]">
              Adjust your search filter or upload a new photograph to your closet.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setUsageBucket('all');
                setSearch('');
                setFavoritesOnly(false);
              }}
              className="px-4 py-2 rounded-xl bg-[#176B4D] text-white text-xs font-semibold"
            >
              Clear Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filtered.map((item, idx) => (
              <StaggerCard key={item.id} index={idx}>
                <article className="editorial-card group bg-white dark:bg-[#1A1A1A] rounded-2xl overflow-hidden border border-[#111111]/8 dark:border-[#2E2E2E] flex flex-col h-full">
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#EFECE4] dark:bg-[#222222]">
                    <FashionImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />
                    <button
                      type="button"
                      onClick={() => toggleWardrobeFavorite(item.id)}
                      aria-label={`Toggle favorite for ${item.name}`}
                      className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-[#1A1A1A]/90 backdrop-blur-xs text-[#111111] dark:text-white hover:scale-105 transition-transform"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          item.favorite ? 'fill-red-600 text-red-600' : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
                        }`}
                      />
                    </button>
                    {item.wornCount <= 1 && (
                      <button
                        type="button"
                        onClick={() => openSellWithWardrobeItem(item)}
                        className="absolute bottom-3 left-3 px-2.5 py-1.5 rounded-lg bg-[#111111]/85 text-[#C5A46D] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#176B4D] hover:text-white transition-colors"
                      >
                        <IndianRupee className="w-3 h-3" />
                        Sell / Rent
                      </button>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3]">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: getColorHex(item.color) }}
                        />
                        <span className="truncate">
                          {item.category} · {item.color} · {item.formality}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold mt-1 line-clamp-1">{item.name}</h3>
                      <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] mt-0.5">
                        {item.brand} · Size {item.size}
                        {item.chestCm ? ` · Chest ${item.chestCm}cm` : ''}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#111111]/8 dark:border-[#2E2E2E] flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => markItemWorn(item.id)}
                        className="font-mono text-[11px] font-semibold text-[#176B4D] dark:text-[#C5A46D] hover:underline tabular-nums"
                      >
                        Worn {item.wornCount}x · +Log
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openSellWithWardrobeItem(item)}
                          aria-label={`Sell or rent ${item.name}`}
                          className="p-1.5 rounded-md hover:bg-[#176B4D]/10 text-[#176B4D] dark:text-[#C5A46D]"
                          title="Sell or Rent this item"
                        >
                          <IndianRupee className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.name}`}
                          className="p-1.5 rounded-md hover:bg-[#F8F7F4] dark:hover:bg-white/10 text-[#5F5F5F] dark:text-[#A3A3A3]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteWardrobeItem(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 rounded-md hover:bg-red-500/10 text-[#5F5F5F] dark:text-[#A3A3A3] hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              </StaggerCard>
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {collections.map(([cat, items]) => (
              <section key={cat} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-[#111111]/10 dark:border-[#2E2E2E] pb-2">
                  <h2 className="font-editorial text-2xl font-medium">{cat}</h2>
                  <span className="text-xs font-mono text-[#5F5F5F] dark:text-[#A3A3A3] tabular-nums">
                    {items.length} items
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-[#1A1A1A] rounded-2xl overflow-hidden border border-[#111111]/8 dark:border-[#2E2E2E]"
                    >
                      <FashionImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-44 object-cover"
                      />
                      <div className="p-3">
                        <p className="text-xs font-semibold truncate">{item.name}</p>
                        <p className="text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3] mt-0.5">
                          {item.color} · Worn {item.wornCount}x
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* UPLOAD & GEMINI CLOTHING RECOGNITION MODAL */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? 'Edit clothing item' : 'Upload clothing to digital wardrobe'}
        >
          <div className="w-full max-w-3xl bg-[#F8F7F4] dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F5F5F5] rounded-3xl border border-[#111111]/15 dark:border-[#2E2E2E] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-[#111111]/10 dark:border-[#2E2E2E] flex items-center justify-between bg-white dark:bg-[#121212]">
              <div>
                <h2 className="font-editorial text-xl font-medium">
                  {editingItem ? 'Edit Garment Details' : 'Add to Digital Wardrobe'}
                </h2>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                  Local browser auto-tagging + editable measurements · Saved to IndexedDB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="Close upload modal"
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGarment} className="p-6 overflow-y-auto grid md:grid-cols-12 gap-6">
              {/* Left Image Upload & AI Recognition */}
              <div className="md:col-span-5 space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  className={`relative rounded-2xl border-2 border-dashed overflow-hidden transition-colors ${
                    isDragging
                      ? 'border-[#176B4D] bg-[#176B4D]/5'
                      : 'border-[#111111]/20 dark:border-[#2E2E2E] bg-white dark:bg-[#121212]'
                  }`}
                >
                  {previewImg ? (
                    <div className="relative aspect-[3/4]">
                      <FashionImage
                        src={previewImg}
                        alt="Uploaded garment preview"
                        className="w-full h-full object-cover"
                      />
                      {analyzing && (
                        <div className="absolute inset-0 bg-[#111111]/75 backdrop-blur-xs flex flex-col items-center justify-center text-white p-4 text-center">
                          <Loader2 className="w-7 h-7 animate-spin text-[#C5A46D] mb-2" />
                          <p className="text-xs font-semibold">Running local garment draft analysis...</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="aspect-[3/4] flex flex-col items-center justify-center p-5 text-center space-y-3">
                      <Upload className="w-7 h-7 opacity-40" />
                      <p className="text-xs font-semibold">Drag & drop clothing photo here</p>
                      <p className="text-[11px] opacity-60">PNG, JPG, or capture with device camera</p>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose File
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Camera
                  </button>
                </div>

                {!editingItem && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold opacity-65">
                      Or test instant analysis with a sample garment:
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {SAMPLE_UPLOAD_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleSamplePreset(preset)}
                          className="text-left px-3 py-2 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/10 dark:border-[#2E2E2E] hover:border-[#176B4D] text-xs font-medium flex items-center justify-between"
                        >
                          <span>{preset.label}</span>
                          <Sparkles className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#C5A46D]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {analysisError && (
                  <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 space-y-2">
                    <p>{analysisError}</p>
                    {previewImg.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={() => runGeminiRecognition(previewImg, mimeType, fileName)}
                        className="inline-flex items-center gap-1 font-semibold underline"
                      >
                        <RefreshCw className="w-3 h-3" /> Re-run Local Draft Tags
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Right Editable Tags & Measurements Form */}
              <div className="md:col-span-7 space-y-4">
                {analysisMode !== 'none' && (
                  <div className="p-3 rounded-xl bg-[#123C32] text-[#F8F7F4] text-xs space-y-1">
                    <div className="font-semibold text-[#C5A46D]">
                      Local Rule-Based Draft Tags (Verify & Edit Manually)
                    </div>
                    {aiSuggestionNote && <p className="text-white/80">{aiSuggestionNote}</p>}
                  </div>
                )}

                <div>
                  <label htmlFor="garment-name" className="block text-xs font-semibold mb-1">
                    Garment Name *
                  </label>
                  <input
                    id="garment-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Crisp White Linen Oxford Shirt"
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="garment-category" className="block text-xs font-semibold mb-1">
                      Category
                    </label>
                    <select
                      id="garment-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as WardrobeCategory)}
                      className="w-full px-2.5 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    >
                      {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="garment-formality" className="block text-xs font-semibold mb-1">
                      Formality
                    </label>
                    <select
                      id="garment-formality"
                      value={formality}
                      onChange={(e) => setFormality(e.target.value as FormalityLevel)}
                      className="w-full px-2.5 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    >
                      {FORMALITIES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="garment-season" className="block text-xs font-semibold mb-1">
                      Season
                    </label>
                    <select
                      id="garment-season"
                      value={season}
                      onChange={(e) => setSeason(e.target.value as NonNullable<WardrobeItem['season']>)}
                      className="w-full px-2.5 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    >
                      {SEASONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="garment-color" className="block text-xs font-semibold mb-1">
                      Dominant Colour
                    </label>
                    <input
                      id="garment-color"
                      type="text"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="garment-pattern" className="block text-xs font-semibold mb-1">
                      Pattern
                    </label>
                    <input
                      id="garment-pattern"
                      type="text"
                      value={pattern}
                      onChange={(e) => setPattern(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="garment-size" className="block text-xs font-semibold mb-1">
                      Size
                    </label>
                    <input
                      id="garment-size"
                      type="text"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    />
                  </div>
                </div>

                {/* Actual Garment Measurements & Purchase Price */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="garment-chest" className="block text-xs font-semibold mb-1">
                      Chest (cm)
                    </label>
                    <input
                      id="garment-chest"
                      type="number"
                      value={chestCm}
                      onChange={(e) => setChestCm(e.target.value)}
                      placeholder="e.g. 104"
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="garment-length" className="block text-xs font-semibold mb-1">
                      Length (cm)
                    </label>
                    <input
                      id="garment-length"
                      type="number"
                      value={lengthCm}
                      onChange={(e) => setLengthCm(e.target.value)}
                      placeholder="e.g. 72"
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="garment-price" className="block text-xs font-semibold mb-1">
                      Paid (₹)
                    </label>
                    <input
                      id="garment-price"
                      type="number"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      placeholder="e.g. 2400"
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="garment-brand" className="block text-xs font-semibold mb-1">
                      Brand (only if visible/known)
                    </label>
                    <input
                      id="garment-brand"
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Leave blank if unbranded"
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="garment-material" className="block text-xs font-semibold mb-1">
                      Material Notes
                    </label>
                    <input
                      id="garment-material"
                      type="text"
                      value={materialNote}
                      onChange={(e) => setMaterialNote(e.target.value)}
                      placeholder="e.g. Breathable woven linen"
                      className="w-full px-3 py-2 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold mb-1.5">Suitable Occasions *</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_OCCASIONS.map((occ) => {
                      const active = occasions.includes(occ);
                      return (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => toggleOccasion(occ)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-[#176B4D] text-white border-[#176B4D]'
                              : 'bg-white dark:bg-[#121212] border-[#111111]/15 dark:border-[#2E2E2E] opacity-75'
                          }`}
                        >
                          {occ}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setUploadOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-semibold hover:bg-[#135A40]"
                  >
                    <Check className="w-4 h-4" />
                    {editingItem ? 'Save Changes' : 'Approve & Save to Closet'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
