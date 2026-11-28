import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { AppView } from '../types/rewear';
import { analyzeWardrobeGaps, generateOutfitsFromWardrobe } from '../services/fashionEngine';
import { sendLocalStylistAdvice } from '../services/geminiService';
import { getLocalAiStatus, rankItemsSemantically } from '../services/localAiEngine';
import { FashionImage } from './BrandLogo';

type AssistantLanguage = 'en' | 'hi' | 'kn' | 'mr';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'transformers' | 'rule-based';
  imagePreview?: string;
  wardrobeIds?: string[];
  thriftIds?: string[];
  rentalIds?: string[];
  suggestedView?: AppView;
  quickReplies?: string[];
  proposedAction?: {
    type?: string;
    label?: string;
    targetId?: string;
  };
  actionConfirmed?: boolean;
}

const LANGUAGES: Array<{ code: AssistantLanguage; label: string; speechLocale: string }> = [
  { code: 'en', label: 'English', speechLocale: 'en-IN' },
  { code: 'hi', label: 'हिन्दी', speechLocale: 'hi-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ', speechLocale: 'kn-IN' },
  { code: 'mr', label: 'मराठी', speechLocale: 'mr-IN' },
];

const SUGGESTED_QUESTIONS = [
  'What should I wear to college tomorrow?',
  'Style my black trousers.',
  'Find me an outfit under ₹1,000.',
  'What should I wear for an interview?',
  'Which colours complement my selected undertone?',
  'What clothes am I missing?',
  'Can I rent a blazer for my farewell?',
  'Suggest an Old Money outfit.',
];

export const ReWearAssistant: React.FC = () => {
  const {
    wardrobe,
    thriftProducts,
    rentalProducts,
    profile,
    fitProfile,
    geminiConfigured,
    setView,
    addToCart,
    openStyleLabWithPreset,
    notify,
  } = useReWear();

  const buildWelcomeTurn = (): ChatTurn => ({
    id: `welcome-${Date.now()}`,
    role: 'assistant',
    source: getLocalAiStatus() === 'ready' ? 'transformers' : 'rule-based',
    content: `Welcome to ReWear Local Intelligence, ${profile.name.split(' ')[0]}. I run 100% locally in your browser (zero API keys) with full visibility into your ${wardrobe.length}-item digital wardrobe, ${fitProfile.preferredSize} Fit Profile, and local marketplace.`,
    quickReplies: [
      'What should I wear for an interview?',
      'What clothes am I missing?',
      'Find me an outfit under ₹1,000.',
    ],
  });

  const [language, setLanguage] = useState<AssistantLanguage>('en');
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>(() => [buildWelcomeTurn()]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{ dataUrl: string; mime: string } | null>(null);
  const [listening, setListening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const speakReply = (text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const langMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
      utter.lang = langMeta.speechLocale;
      utter.rate = 1;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore browser TTS restrictions
    }
  };

  const buildRuleBasedReply = (query: string): Omit<ChatTurn, 'id' | 'role'> => {
    const q = query.toLowerCase();

    if (q.includes('missing') || q.includes('gap')) {
      const gaps = analyzeWardrobeGaps(wardrobe, thriftProducts, rentalProducts);
      const top = gaps[0];
      return {
        source: 'rule-based',
        content: top
          ? `Based on your current closet, your highest-leverage missing staple is a ${top.missingItemName}. Adding it connects with ${top.compatibleWardrobeItems.length} owned pieces and unlocks +${top.outfitsUnlocked} new outfit combinations.`
          : 'Your core capsule staples are well covered! Explore seasonal statement pieces in The Thrift Edit.',
        thriftIds: top?.matchingThriftIds.slice(0, 2) || [],
        wardrobeIds: top?.compatibleWardrobeItems.slice(0, 2).map((w) => w.id) || [],
        suggestedView: 'gap-finder',
        proposedAction: top?.matchingThriftIds[0]
          ? {
              type: 'add_to_cart',
              label: 'Add top matching thrift find to your Bag',
              targetId: top.matchingThriftIds[0],
            }
          : undefined,
        quickReplies: ['Find me an outfit under ₹1,000.', 'Style my black trousers.', 'Suggest an Old Money outfit.'],
      };
    }

    if (q.includes('rent') || q.includes('farewell') || q.includes('blazer')) {
      const farewellRentals = rentalProducts
        .filter((r) => r.occasion === 'Farewell' || r.category === 'Blazers' || r.category === 'Formal suits')
        .slice(0, 2);
      return {
        source: 'rule-based',
        content: `Renting for your farewell saves over 90% versus buying retail. We have tailored blazers and formal suits in Bengaluru with transparent refundable deposits.`,
        rentalIds: farewellRentals.map((r) => r.id),
        suggestedView: 'rent',
        proposedAction: {
          type: 'open_view',
          label: 'Open Rent The Look to reserve dates',
          targetId: 'rent',
        },
        quickReplies: ['What should I wear for an interview?', 'Suggest an Old Money outfit.', 'What clothes am I missing?'],
      };
    }

    if (q.includes('1,000') || q.includes('1000') || q.includes('budget') || q.includes('thrift')) {
      const budgetFinds = thriftProducts.filter((t) => t.price <= 700).slice(0, 3);
      const sum = budgetFinds.slice(0, 2).reduce((s, p) => s + p.price, 0);
      return {
        source: 'rule-based',
        content: `You can build a sharp Chickpet thrift combination under ₹1,000 right now for ₹${sum || 950} total — over 80% below retail.`,
        thriftIds: budgetFinds.slice(0, 2).map((t) => t.id),
        suggestedView: 'thrift',
        proposedAction: budgetFinds[0]
          ? {
              type: 'add_to_cart',
              label: `Add "${budgetFinds[0].name}" (₹${budgetFinds[0].price}) to Bag`,
              targetId: budgetFinds[0].id,
            }
          : undefined,
        quickReplies: ['What should I wear to college tomorrow?', 'Style my black trousers.', 'Can I rent a blazer for my farewell?'],
      };
    }

    const occasion = q.includes('interview')
      ? 'Interview'
      : q.includes('college')
        ? 'College'
        : q.includes('wedding')
          ? 'Wedding'
          : 'Office';
    const style = q.includes('old money')
      ? 'Old Money'
      : q.includes('street')
        ? 'Streetwear'
        : occasion === 'College'
          ? 'Smart Casual'
          : 'Old Money';

    const generated = generateOutfitsFromWardrobe(wardrobe, {
      occasion,
      style,
      weather: 'Pleasant Bengaluru',
      mood: 'Confident',
      budget: profile.monthlyBudget,
      preferredColor: 'Any',
      comfort: 'Balanced',
      includeAccessories: true,
    })[0];

    const ids = generated
      ? [generated.fullBody, generated.top, generated.bottom, generated.outerwear, generated.shoes, generated.accessory]
          .filter(Boolean)
          .map((x) => x!.id)
      : [];

    return {
      source: 'rule-based',
      content: generated
        ? `For ${occasion} in a ${style} direction, I recommend "${generated.title}" (${generated.rubric.total}/100 rubric match). ${generated.explanation}`
        : 'Open The AI Style Lab to generate custom compositions from your wardrobe.',
      wardrobeIds: ids.slice(0, 4),
      suggestedView: 'style-lab',
      quickReplies: ['What clothes am I missing?', 'Can I rent a blazer for my farewell?', 'Find me an outfit under ₹1,000.'],
    };
  };

  const handleConfirmProposedAction = (turnId: string, action: NonNullable<ChatTurn['proposedAction']>) => {
    if (action.type === 'add_to_cart' && action.targetId) {
      const target = thriftProducts.find((t) => t.id === action.targetId);
      if (target) {
        addToCart(target);
      } else {
        notify('Item unavailable', 'Could not locate that listing in current inventory.', 'warning');
      }
    } else if (action.type === 'open_view' && action.targetId) {
      setView(action.targetId as AppView);
    } else {
      notify('Action confirmed', action.label || 'Completed requested action.', 'success');
    }

    setMessages((prev) =>
      prev.map((m) => (m.id === turnId ? { ...m, actionConfirmed: true } : m)),
    );
  };

  const handleClearHistory = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setMessages([buildWelcomeTurn()]);
    notify('Conversation cleared', 'Your stylist chat history has been reset.');
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text && !attachedImage) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text || 'Please style this uploaded garment photo.',
      imagePreview: attachedImage?.dataUrl,
    };

    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setInput('');
    setAttachedImage(null);
    setLoading(true);

    const semantic = await rankItemsSemantically(
      userTurn.content,
      thriftProducts,
      (t) => `${t.name} ${t.brand} ${t.category} ${t.color} ${t.description}`,
    );

    const localAdvice = await sendLocalStylistAdvice({
      message: userTurn.content,
      wardrobe,
      thrift: thriftProducts,
      rentals: rentalProducts,
      profile,
      fitProfile,
      semanticRankIds: semantic.rankedIds,
      engineLabel:
        semantic.engine === 'transformers'
          ? 'Transformers.js Local AI'
          : 'Lightweight Rule-Based Engine',
    });

    const ruleFallback = buildRuleBasedReply(userTurn.content);
    const mergedReply =
      userTurn.content.toLowerCase().includes('missing') ||
      userTurn.content.toLowerCase().includes('rent') ||
      userTurn.content.toLowerCase().includes('farewell')
        ? ruleFallback
        : {
            source: semantic.engine,
            content: `${localAdvice.headline}. ${localAdvice.summary} ${localAdvice.sizeTip} ${localAdvice.budgetTip}`,
            wardrobeIds: localAdvice.recommendedWardrobeIds.slice(0, 4),
            thriftIds: localAdvice.recommendedThriftIds.slice(0, 2),
            suggestedView: 'style-lab' as AppView,
            quickReplies: ruleFallback.quickReplies,
            proposedAction: localAdvice.recommendedThriftIds[0]
              ? {
                  type: 'add_to_cart',
                  label: 'Add top matched pre-loved piece to your Bag',
                  targetId: localAdvice.recommendedThriftIds[0],
                }
              : undefined,
          };

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        ...mergedReply,
      },
    ]);
    speakReply(mergedReply.content);
    setLoading(false);
  };

  const handleVoiceToggle = () => {
    const SpeechRecognition =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      notify('Microphone input unavailable', 'Your browser does not support Web Speech recognition.');
      return;
    }

    if (listening) {
      setListening(false);
      return;
    }

    try {
      const recog = new (SpeechRecognition as new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      })();
      const langMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
      recog.lang = langMeta.speechLocale;
      setListening(true);
      recog.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        if (transcript) setInput(transcript);
      };
      recog.onend = () => setListening(false);
      recog.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#121212] text-[#F5F5F5] pt-20 pb-24 lg:pb-14">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Studio Panel */}
        <aside className="lg:col-span-4 rounded-3xl bg-[#1A1A1A] border border-white/10 p-6 space-y-5 lg:sticky lg:top-20">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-[#C5A46D]/50 border-dashed"
              />
              <motion.div
                animate={{ scale: loading ? [1, 1.18, 1] : [1, 1.06, 1] }}
                transition={{ duration: loading ? 0.9 : 3.2, repeat: Infinity }}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-[#C5A46D] via-[#176B4D] to-[#0E2E26] shadow-lg"
              />
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#C5A46D]">
                {getLocalAiStatus() === 'ready' ? 'Transformers.js Local AI' : 'Keyless Local Stylist'}
              </p>
              <h1 className="font-editorial text-2xl font-normal">ReWear Intelligence</h1>
            </div>
          </div>

          {/* Language Switcher EN / HI / KN / MR */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-white/60">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <Globe className="w-3.5 h-3.5 text-[#C5A46D]" />
                Assistant Language
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !ttsEnabled;
                  setTtsEnabled(next);
                  if (!next && 'speechSynthesis' in window) window.speechSynthesis.cancel();
                }}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                  ttsEnabled ? 'bg-[#176B4D] text-white' : 'bg-white/8 text-white/65'
                }`}
              >
                {ttsEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                {ttsEnabled ? 'Voice On' : 'Voice Off'}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLanguage(l.code);
                    notify('Language updated', `ReWear Intelligence set to ${l.label}.`);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    language === l.code
                      ? 'bg-[#C5A46D] text-[#111111]'
                      : 'bg-white/6 text-white/75 hover:bg-white/12'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-white/65 leading-relaxed">
            Grounded in your closet ({wardrobe.length} items), {fitProfile.fitPreference} Fit Profile, and Chickpet catalog. Actions like adding items to bag always ask for your explicit confirmation first.
          </p>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                Suggested Prompts
              </p>
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1 text-[11px] text-white/55 hover:text-red-300"
              >
                <Trash2 className="w-3 h-3" />
                Clear Chat
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="text-left px-3 py-2 rounded-lg bg-white/5 hover:bg-white/12 text-xs text-white/85 transition-colors flex items-center justify-between gap-2"
                >
                  <span className="truncate">{q}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#C5A46D]" />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Conversational Studio */}
        <section className="lg:col-span-8 rounded-3xl bg-[#1A1A1A] border border-white/10 flex flex-col min-h-[70vh] max-h-[82vh]">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {messages.map((msg) => {
              const matchedWardrobe = (msg.wardrobeIds || [])
                .map((id) => wardrobe.find((w) => w.id === id))
                .filter((x): x is NonNullable<typeof x> => Boolean(x));
              const matchedThrift = (msg.thriftIds || [])
                .map((id) => thriftProducts.find((t) => t.id === id))
                .filter((x): x is NonNullable<typeof x> => Boolean(x));
              const matchedRentals = (msg.rentalIds || [])
                .map((id) => rentalProducts.find((r) => r.id === id))
                .filter((x): x is NonNullable<typeof x> => Boolean(x));

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl p-4 text-sm leading-relaxed space-y-3 ${
                      msg.role === 'user'
                        ? 'bg-[#C5A46D] text-[#111111] font-medium'
                        : 'bg-[#222222] border border-white/10 text-[#F5F5F5]'
                    }`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="text-[10px] font-mono uppercase tracking-wider text-white/50 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-[#C5A46D]" />
                        {msg.source === 'transformers' ? 'Transformers.js Local AI' : 'ReWear Local Fashion Engine'}
                      </div>
                    )}

                    {msg.imagePreview && (
                      <img
                        src={msg.imagePreview}
                        alt="Uploaded style reference"
                        className="w-36 h-44 object-cover rounded-lg"
                      />
                    )}

                    <p>{msg.content}</p>

                    {/* Explicit User Confirmation Gate for Proposed Action */}
                    {msg.proposedAction?.label && (
                      <div className="p-3 rounded-xl bg-[#176B4D]/20 border border-[#176B4D]/45 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>{msg.proposedAction.label}</span>
                        {msg.actionConfirmed ? (
                          <span className="inline-flex items-center gap-1 text-[#9BE3C6] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirmed
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleConfirmProposedAction(msg.id, msg.proposedAction!)}
                            className="px-3 py-1.5 rounded-lg bg-[#176B4D] text-white font-semibold hover:bg-[#135A40]"
                          >
                            Confirm Action
                          </button>
                        )}
                      </div>
                    )}

                    {/* Interactive Wardrobe Cards */}
                    {matchedWardrobe.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <p className="text-[11px] font-semibold text-[#C5A46D]">
                          From Your Owned Wardrobe
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {matchedWardrobe.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setView('wardrobe')}
                              className="text-left rounded-lg overflow-hidden bg-black/40 border border-white/10 hover:border-[#C5A46D]/60"
                            >
                              <FashionImage
                                src={item.image}
                                alt={item.name}
                                className="w-full h-24 object-cover"
                              />
                              <div className="p-2">
                                <p className="text-[10px] text-white/50">{item.category}</p>
                                <p className="text-[11px] font-semibold truncate">{item.name}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Interactive Thrift Cards */}
                    {matchedThrift.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <p className="text-[11px] font-semibold text-[#C5A46D]">
                          Chickpet Thrift Edit Matches
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {matchedThrift.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-2.5 p-2 rounded-lg bg-black/40 border border-white/10"
                            >
                              <FashionImage
                                src={item.image}
                                alt={item.name}
                                className="w-12 h-14 rounded object-cover shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold truncate">{item.name}</p>
                                <p className="text-[11px] font-mono text-[#C5A46D]">
                                  ₹{item.price} <span className="line-through text-white/40">₹{item.originalPrice}</span>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => addToCart(item)}
                                className="px-2.5 py-1 rounded bg-[#176B4D] text-white text-[11px] font-bold"
                              >
                                Bag
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Interactive Rental Cards */}
                    {matchedRentals.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <p className="text-[11px] font-semibold text-[#C5A46D]">
                          Rent The Look Matches
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {matchedRentals.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setView('rent')}
                              className="flex items-center gap-2.5 p-2 rounded-lg bg-black/40 border border-white/10 hover:border-[#C5A46D]/40 text-left"
                            >
                              <FashionImage
                                src={item.image}
                                alt={item.name}
                                className="w-12 h-14 rounded object-cover shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold truncate">{item.name}</p>
                                <p className="text-[11px] font-mono text-[#C5A46D]">
                                  ₹{item.pricePerDay}/day · {item.occasion}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.suggestedView && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (msg.suggestedView === 'style-lab') {
                              openStyleLabWithPreset({ occasion: 'Interview', style: 'Old Money' });
                            } else {
                              setView(msg.suggestedView!);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C5A46D] hover:underline"
                        >
                          Open in {msg.suggestedView.replace('-', ' ')} →
                        </button>
                      </div>
                    )}
                  </div>

                  {msg.role === 'assistant' && msg.quickReplies && msg.quickReplies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {msg.quickReplies.map((qr) => (
                        <button
                          key={qr}
                          type="button"
                          onClick={() => handleSend(qr)}
                          className="px-3 py-1 rounded-lg bg-white/6 hover:bg-white/14 text-[11px] text-white/80 transition-colors"
                        >
                          {qr}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2.5 text-xs text-white/65">
                <Loader2 className="w-4 h-4 animate-spin text-[#C5A46D]" />
                <span>ReWear Intelligence is curating your response...</span>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-white/10 space-y-2"
          >
            {attachedImage && (
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/10 text-xs">
                <img
                  src={attachedImage.dataUrl}
                  alt="Attached garment"
                  className="w-7 h-7 rounded object-cover"
                />
                <span>Photo attached</span>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  aria-label="Remove attached photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () =>
                    setAttachedImage({
                      dataUrl: String(reader.result || ''),
                      mime: file.type || 'image/jpeg',
                    });
                  reader.readAsDataURL(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Attach fashion image"
                className="p-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-white/80"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleVoiceToggle}
                aria-label="Toggle voice input"
                className={`p-2.5 rounded-xl transition-colors ${
                  listening ? 'bg-[#C5A46D] text-[#111111]' : 'bg-white/8 hover:bg-white/14 text-white/80'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask ReWear Intelligence in English, हिन्दी, ಕನ್ನಡ, or मराठी..."
                aria-label="Ask ReWear Intelligence"
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#222222] border border-white/12 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#C5A46D]"
              />
              <button
                type="submit"
                disabled={loading}
                aria-label="Send stylist message"
                className="px-4 py-2.5 rounded-xl bg-[#C5A46D] text-[#111111] font-bold text-xs inline-flex items-center gap-1.5 hover:bg-[#b8955d] disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
