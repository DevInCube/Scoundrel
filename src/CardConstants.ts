export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds' | 'arcana' | 'zodiac' | 'pack';

export const CARD_VALUES = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

export const MAJOR_ARCANA_VALUES = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'
];

export const MAJOR_ARCANA_NAMES: { [key: string]: string } = {
  '0': 'FOOL',
  'I': 'MAGICIAN',
  'II': 'HIGH PRIESTESS',
  'III': 'EMPRESS',
  'IV': 'EMPEROR',
  'V': 'HIEROPHANT',
  'VI': 'LOVERS',
  'VII': 'CHARIOT',
  'VIII': 'STRENGTH',
  'IX': 'HERMIT',
  'X': 'WHEEL OF FORTUNE',
  'XI': 'JUSTICE',
  'XII': 'HANGED MAN',
  'XIII': 'DEATH',
  'XIV': 'TEMPERANCE',
  'XV': 'DEVIL',
  'XVI': 'TOWER',
  'XVII': 'STAR',
  'XVIII': 'MOON',
  'XIX': 'SUN',
  'XX': 'JUDGEMENT',
  'XXI': 'WORLD'
};

export const CARD_RANKS: { [key: string]: number } = {
  'A': 14,
  'K': 13,
  'Q': 12,
  'J': 11,
  '10': 10,
  '9': 9,
  '8': 8,
  '7': 7,
  '6': 6,
  '5': 5,
  '4': 4,
  '3': 3,
  '2': 2,
  // Major Arcana ranks
  '0': 0,
  'I': 1,
  'II': 2,
  'III': 3,
  'IV': 4,
  'V': 5,
  'VI': 6,
  'VII': 7,
  'VIII': 8,
  'IX': 9,
  'X': 10,
  'XI': 11,
  'XII': 12,
  'XIII': 13,
  'XIV': 14,
  'XV': 15,
  'XVI': 16,
  'XVII': 17,
  'XVIII': 18,
  'XIX': 19,
  'XX': 20,
  'XXI': 21
};

export const ZODIAC_VALUES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

export const ZODIAC_NAMES: { [key: string]: string } = {
  '1': 'ARIES',
  '2': 'TAURUS',
  '3': 'GEMINI',
  '4': 'CANCER',
  '5': 'LEO',
  '6': 'VIRGO',
  '7': 'LIBRA',
  '8': 'SCORPIO',
  '9': 'SAGITTARIUS',
  '10': 'CAPRICORN',
  '11': 'AQUARIUS',
  '12': 'PISCES'
};

export const PACK_SUITS = ['red', 'green', 'blue', 'yellow'];

export const SUIT_COLORS: { [key in Suit]: string } = {
  spades: '#000000',
  hearts: '#FF0000',
  clubs: '#0D47A1',
  diamonds: '#E65100',
  arcana: '#3F3F3F',
  zodiac: '#FFFFFF',
  pack: '#4A148C' // Deep purple for pack cards
};

export const SUIT_ORDER: { [key in Suit]: number } = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
  arcana: 4,
  zodiac: 5,
  pack: 6
}; 