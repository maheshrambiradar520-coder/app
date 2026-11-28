export const ASSETS = {
  heroEditorial: '/src/assets/images/hero_editorial_fashion_1795698155272.jpg',
  boutiqueEditorial: '/src/assets/images/editorial_chickpet_thrift_curated_1795682915447.jpg',
  whiteLinenShirt: '/src/assets/images/garment_white_linen_shirt_1795682902575.jpg',
  blackTrousers: '/src/assets/images/garment_black_tailored_trousers_1795682903282.jpg',
  streetwearHoodie: '/src/assets/images/garment_oversized_streetwear_hoodie_1795682905668.jpg',
  camelBlazer: '/src/assets/images/garment_camel_blazer_1795682906444.jpg',
  rawIndigoDenim: '/src/assets/images/garment_raw_indigo_denim_1795682909670.jpg',
  oliveChinos: '/src/assets/images/garment_olive_chinos_1795682907761.jpg',
  vintageLeatherJacket: '/src/assets/images/garment_vintage_leather_jacket_1795682906344.jpg',
  ivoryKurta: '/src/assets/images/garment_ivory_kurta_ethnic_1795682908556.jpg',
  royalSherwani: '/src/assets/images/garment_royal_sherwani_wedding_1795682910218.jpg',
  crimsonLehenga: '/src/assets/images/garment_crimson_lehenga_festive_1795682909842.jpg',
  navyFormalSuit: '/src/assets/images/garment_navy_formal_suit_1795682909973.jpg',
  whiteSneakers: '/src/assets/images/garment_minimalist_white_sneakers_1795682911557.jpg',
  cognacLoafers: '/src/assets/images/garment_oxford_leather_loafers_1795682913733.jpg',
  luxuryWatch: '/src/assets/images/garment_luxury_chronograph_watch_1795682915624.jpg',
  silkDress: '/src/assets/images/garment_silk_evening_dress_1795698152172.jpg',
  creamKnitPolo: '/src/assets/images/garment_cream_knit_polo_1795698152779.jpg',
  minimalAccessories: '/src/assets/images/garment_minimal_accessories_1795698156458.jpg',
} as const;

export const COLOR_HEX_MAP: Record<string, string> = {
  Black: '#141418',
  Obsidian: '#09090B',
  White: '#FAFAF8',
  Ivory: '#F4EFE6',
  Cream: '#EAE0D0',
  Camel: '#C19A6B',
  Beige: '#D8C7AE',
  Navy: '#1C2A44',
  Indigo: '#24344D',
  Olive: '#3E4C36',
  Emerald: '#123C32',
  Forest: '#123C32',
  Charcoal: '#3A3A40',
  Grey: '#7A7A82',
  Espresso: '#4A3428',
  Cognac: '#8B4F2C',
  Brown: '#5B3E2B',
  Burgundy: '#661D2A',
  Gold: '#C8A97E',
  Champagne: '#D9C3A3',
  Sand: '#CBB99D',
  Slate: '#4A5568',
  Sky: '#9BB7D4',
};

export function getColorHex(colorName: string): string {
  if (COLOR_HEX_MAP[colorName]) return COLOR_HEX_MAP[colorName];
  const key = Object.keys(COLOR_HEX_MAP).find((k) =>
    colorName.toLowerCase().includes(k.toLowerCase()),
  );
  return key ? COLOR_HEX_MAP[key] : '#8A8680';
}
