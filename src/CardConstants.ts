export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds';

export const CARD_VALUES = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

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
  '2': 2
};

export const SUIT_COLORS: { [key: string]: string } = {
  spades: '#000000',
  hearts: '#FF0000',
  clubs: '#000080',
  diamonds: '#FF4500'
};

export const SUIT_ORDER: { [key: string]: number } = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3
}; 