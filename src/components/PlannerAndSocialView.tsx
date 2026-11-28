import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  Calendar,
  Check,
  CloudSun,
  Heart,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { OccasionType, SocialPost } from '../types/rewear';
import { buildTravelCapsule } from '../services/fashionEngine';
import { FashionImage } from './BrandLogo';

const PLAN_OCCASIONS: OccasionType[] = [
  'College',
  'Office',
  'Interview',
  'Wedding',
  'Date',
  'Party',
  'Travel',
  'Festival',
];

const SOCIAL_TABS: Array<'All' | SocialPost['collection']> = [
  'All',
  'Trending',
  'College',
  'Streetwear',
  'Old Money',
  'Minimal',
  'Wedding',
  'Budget Challenge',
  'Sustainable',
];

const DESTINATION_WEATHER_TIPS: Record<string, string> = {
  'Bengaluru': 'Mild pleasant evenings — bring 1 light unstructured overshirt or blazer.',
  'Goa': 'Warm coastal humidity — prioritize breathable linen, cotton tees, and open footwear.',
  'Mumbai': 'Humid coastal air — lightweight separates and fast-dry layers work best.',
  'Delhi / Jaipur': 'Crisp evenings — pack a structured jacket or layered knitwear.',
  'Coorg / Ooty': 'Cool misty hills — include a warm jacket, fleece, and closed leather footwear.',
};

interface PlannerAndSocialViewProps {
  initialTab?: 'planner' | 'social';
}

export const PlannerAndSocialView: React.FC<PlannerAndSocialViewProps> = ({
  initialTab = 'planner',
}) => {
  const {
    wardrobe,
    savedOutfits,
    plannedEntries,
    addPlannedEntry,
    togglePlannedWorn,
    removePlannedEntry,
    socialPosts,
    toggleLikePost,
    toggleSavePost,
    openStyleLabWithPreset,
    liveWeather,
    notify,
  } = useReWear();

  const [tab, setTab] = useState<'planner' | 'social'>(initialTab);

  // Planner states
  const [calMode, setCalMode] = useState<'weekly' | 'monthly'>('weekly');
  const [planDate, setPlanDate] = useState('2026-11-30');
  const [eventTitle, setEventTitle] = useState('');
  const [occasion, setOccasion] = useState<OccasionType>('College');
  const [outfitId, setOutfitId] = useState(savedOutfits[0]?.id || '');
  const [planError, setPlanError] = useState('');

  // Smart Packing Assistant
  const [tripDays, setTripDays] = useState(4);
  const [destination, setDestination] = useState<string>('Bengaluru');
  const [tripType, setTripType] = useState<'Business' | 'Weekend Getaway' | 'Wedding Trip'>(
    'Weekend Getaway',
  );
  const packingCapsule = useMemo(
    () => buildTravelCapsule(wardrobe, tripDays, tripType),
    [wardrobe, tripDays, tripType],
  );

  // Social Discovery & Voluntary Style Challenge Opt-In
  const [socialFilter, setSocialFilter] = useState<'All' | SocialPost['collection']>('All');
  const [publicChallengesOptIn, setPublicChallengesOptIn] = useState(false);

  const filteredPosts = useMemo(() => {
    if (socialFilter === 'All') return socialPosts;
    return socialPosts.filter((p) => p.collection === socialFilter);
  }, [socialPosts, socialFilter]);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) {
      setPlanError('Please name the event or day.');
      return;
    }
    setPlanError('');
    addPlannedEntry({
      date: planDate,
      eventTitle: eventTitle.trim(),
      occasion,
      outfitId: outfitId || savedOutfits[0]?.id || '',
      worn: false,
    });
    setEventTitle('');
  };

  const wornCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of plannedEntries) {
      counts[p.outfitId] = (counts[p.outfitId] || 0) + 1;
    }
    return counts;
  }, [plannedEntries]);

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
              {tab === 'planner' ? 'AI Outfit Calendar & Smart Packing' : 'Style Challenges & Lookbook'}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              {tab === 'planner' ? 'Outfit Planner' : 'Style Challenges & Discovery'}
            </h1>
          </div>
          <div className="flex items-center p-1 bg-[#EFECE4] dark:bg-[#1A1A1A] rounded-xl shrink-0 border border-[#111111]/8 dark:border-[#2E2E2E]">
            <button
              type="button"
              onClick={() => setTab('planner')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'planner' ? 'bg-[#176B4D] text-white' : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
              }`}
            >
              Outfit Planner
            </button>
            <button
              type="button"
              onClick={() => setTab('social')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'social' ? 'bg-[#176B4D] text-white' : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
              }`}
            >
              Challenges & Feed
            </button>
          </div>
        </div>

        {tab === 'planner' ? (
          <div className="space-y-10">
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Schedule Form */}
              <form
                onSubmit={handleSchedule}
                className="lg:col-span-4 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#176B4D] dark:text-[#C5A46D]" />
                  <h2 className="font-editorial text-xl font-medium">Schedule an Outfit</h2>
                </div>

                <div>
                  <label htmlFor="plan-title" className="block text-xs font-semibold mb-1">
                    Event or Day Title *
                  </label>
                  <input
                    id="plan-title"
                    type="text"
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="e.g. Placement Interview / Diwali Dinner"
                    className="w-full px-3.5 py-2.5 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="plan-date" className="block text-xs font-semibold mb-1">
                      Date
                    </label>
                    <input
                      id="plan-date"
                      type="date"
                      value={planDate}
                      onChange={(e) => setPlanDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="plan-occ" className="block text-xs font-semibold mb-1">
                      Occasion
                    </label>
                    <select
                      id="plan-occ"
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value as OccasionType)}
                      className="w-full px-2.5 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs"
                    >
                      {PLAN_OCCASIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="plan-look" className="block text-xs font-semibold mb-1">
                    Assign Saved Look
                  </label>
                  <select
                    id="plan-look"
                    value={outfitId}
                    onChange={(e) => setOutfitId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs"
                  >
                    {savedOutfits.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} ({o.occasion})
                      </option>
                    ))}
                  </select>
                </div>

                {planError && <p className="text-xs text-red-600 font-medium">{planError}</p>}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40] inline-flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add to Fashion Calendar
                </button>
              </form>

              {/* Calendar Entries */}
              <section className="lg:col-span-8 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-xl font-medium">
                      {calMode === 'weekly' ? 'Upcoming Weekly Lineup' : 'Monthly Look Schedule'}
                    </h2>
                    <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                      Track worn looks & avoid repeating recent combinations
                    </p>
                  </div>
                  <div className="flex items-center p-1 bg-[#EFECE4] dark:bg-[#121212] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setCalMode('weekly')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                        calMode === 'weekly'
                          ? 'bg-white dark:bg-[#2A2A2A] text-[#111111] dark:text-white'
                          : 'opacity-60'
                      }`}
                    >
                      Weekly
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalMode('monthly')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                        calMode === 'monthly'
                          ? 'bg-white dark:bg-[#2A2A2A] text-[#111111] dark:text-white'
                          : 'opacity-60'
                      }`}
                    >
                      Monthly
                    </button>
                  </div>
                </div>

                <div className={calMode === 'monthly' ? 'grid sm:grid-cols-2 gap-4' : 'space-y-3'}>
                  {plannedEntries.map((entry) => {
                    const look = savedOutfits.find((o) => o.id === entry.outfitId) || savedOutfits[0];
                    const thumbs = look
                      ? [look.fullBody, look.top, look.bottom, look.shoes].filter(Boolean).slice(0, 3)
                      : [];
                    const repeated = (wornCounts[entry.outfitId] || 0) > 1;

                    return (
                      <div
                        key={entry.id}
                        className="p-4 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="flex -space-x-2 shrink-0">
                            {thumbs.map((t) => (
                              <FashionImage
                                key={t!.id}
                                src={t!.image}
                                alt={t!.name}
                                className="w-11 h-14 rounded-lg object-cover border-2 border-[#F8F7F4] dark:border-[#121212]"
                              />
                            ))}
                          </div>
                          <div>
                            <p className="text-[11px] font-mono text-[#176B4D] dark:text-[#C5A46D] font-semibold">
                              {entry.date} · {entry.occasion}
                              {repeated && ' · Repeat Alert'}
                            </p>
                            <h3 className="text-sm font-bold">{entry.eventTitle}</h3>
                            <p className="text-xs opacity-65">
                              {look?.title || 'Assigned Look'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => togglePlannedWorn(entry.id)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                              entry.worn
                                ? 'bg-[#176B4D] text-white border-[#176B4D]'
                                : 'bg-white dark:bg-[#1A1A1A] border-[#111111]/15 dark:border-[#2E2E2E]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            {entry.worn ? 'Worn' : 'Mark Worn'}
                          </button>
                          <button
                            type="button"
                            onClick={() => removePlannedEntry(entry.id)}
                            aria-label={`Remove planned event ${entry.eventTitle}`}
                            className="p-1.5 rounded-lg hover:bg-red-500/10 opacity-60 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Smart Travel Packing Assistant (Destination + Weather Aware) */}
            <section className="bg-[#123C32] text-[#F8F7F4] rounded-3xl p-6 sm:p-8 space-y-6 border border-[#C5A46D]/30">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D] inline-flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    Smart Packing Assistant · Weather & Owned Closet Aware
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-normal mt-1">
                    Zero-Overpack Travel Capsule ({packingCapsule.length} owned pieces)
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Travel destination"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white"
                  >
                    {Object.keys(DESTINATION_WEATHER_TIPS).map((d) => (
                      <option key={d} value={d} className="text-[#111111]">
                        {d}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl">
                    {(['Weekend Getaway', 'Business', 'Wedding Trip'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTripType(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          tripType === t ? 'bg-[#C5A46D] text-[#111111]' : 'text-white/80'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="trip-days" className="text-white/75">
                      Days:
                    </label>
                    <input
                      id="trip-days"
                      type="number"
                      min={2}
                      max={10}
                      value={tripDays}
                      onChange={(e) => setTripDays(Number(e.target.value) || 3)}
                      className="w-16 px-2.5 py-1.5 rounded-xl bg-white/10 text-white font-mono text-center"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 text-xs flex flex-wrap items-center gap-2">
                <CloudSun className="w-4 h-4 text-[#C5A46D] shrink-0" />
                <span>
                  <strong>{destination} Layering Note:</strong> {DESTINATION_WEATHER_TIPS[destination]}
                  {destination === 'Bengaluru' && liveWeather?.live && liveWeather.temperatureC !== null
                    ? ` (Live right now: ${liveWeather.temperatureC}°C · ${liveWeather.condition})`
                    : ''}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {packingCapsule.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl overflow-hidden bg-black/25 border border-white/12"
                  >
                    <FashionImage src={item.image} alt={item.name} className="w-full h-32 object-cover" />
                    <div className="p-2.5">
                      <p className="text-[10px] text-[#C5A46D]">{item.category}</p>
                      <p className="text-xs font-semibold truncate">{item.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* AI STYLE CHALLENGES & COMMUNITY DISCOVERY */
          <div className="space-y-6">
            {/* Voluntary Style Challenge Privacy Banner */}
            <section className="p-5 rounded-3xl bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#176B4D]/12 text-[#176B4D] dark:text-[#C5A46D] flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-editorial text-xl font-medium">
                    Weekly Voluntary AI Style Challenge: “3-Piece Monsoon Capsule Under ₹1,200”
                  </h2>
                  <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] mt-0.5">
                    Participation is 100% optional. Your wardrobe stays private unless you explicitly enable public challenge sharing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !publicChallengesOptIn;
                  setPublicChallengesOptIn(next);
                  notify(
                    next ? 'Challenge Sharing Enabled' : 'Private Closet Mode Restored',
                    next
                      ? 'You can now submit voluntary looks to community challenges.'
                      : 'All your looks remain strictly private to your account.',
                  );
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                  publicChallengesOptIn
                    ? 'bg-[#176B4D] text-white'
                    : 'bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {publicChallengesOptIn ? 'Opted In (Click to Keep Private)' : 'Private by Default · Opt In'}
              </button>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {SOCIAL_TABS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSocialFilter(t)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      socialFilter === t
                        ? 'bg-[#176B4D] text-white'
                        : 'bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] text-[#5F5F5F] dark:text-[#A3A3A3]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                Curated demonstration lookbook
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="bg-white dark:bg-[#1A1A1A] rounded-2xl overflow-hidden border border-[#111111]/8 dark:border-[#2E2E2E] flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[3/4] overflow-hidden bg-[#EFECE4] dark:bg-[#222222]">
                      <FashionImage
                        src={post.image}
                        alt={post.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 space-y-2">
                      <p className="text-[11px] text-[#176B4D] dark:text-[#C5A46D] font-semibold">
                        {post.collection} · {post.budgetLabel}
                      </p>
                      <h2 className="text-sm font-bold leading-snug">{post.title}</h2>
                      <p className="text-xs opacity-60">
                        {post.creator} ({post.handle}) · {post.location}
                      </p>
                      <p className="text-[11px] opacity-70">
                        Key pieces: {post.keyPieces.join(', ')}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-[#111111]/8 dark:border-[#2E2E2E] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => toggleLikePost(post.id)}
                        className="inline-flex items-center gap-1.5 font-mono font-semibold"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            post.liked ? 'fill-red-600 text-red-600' : 'opacity-55'
                          }`}
                        />
                        {post.likes}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSavePost(post.id)}
                        aria-label={`Save look ${post.title}`}
                        className="inline-flex items-center gap-1 opacity-75 hover:opacity-100"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${post.saved ? 'fill-current text-[#176B4D] dark:text-[#C5A46D]' : ''}`}
                        />
                        {post.saved ? 'Saved' : 'Save'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openStyleLabWithPreset({
                          occasion: post.inspiredOccasion,
                          style: post.inspiredStyle,
                          autoGenerate: true,
                        })
                      }
                      className="w-full py-2 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40] inline-flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Style Similar From My Closet
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
