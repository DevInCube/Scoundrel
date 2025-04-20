import { CardMesh } from './types';
import { CARD_RANKS } from './CardConstants';

export enum PokerHandType {
  Unknown = 'Unknown',
  HighCard = 'HighCard',
  OnePair = 'OnePair',
  TwoPair = 'TwoPair',
  ThreeOfAKind = 'ThreeOfAKind',
  Straight = 'Straight',
  Flush = 'Flush',
  FullHouse = 'FullHouse',
  FourOfAKind = 'FourOfAKind',
  StraightFlush = 'StraightFlush',
  RoyalFlush = 'RoyalFlush'
}

const HAND_DISPLAY_NAMES: { [key in PokerHandType]: string } = {
  [PokerHandType.Unknown]: '???',
  [PokerHandType.HighCard]: 'High Card',
  [PokerHandType.OnePair]: 'One Pair',
  [PokerHandType.TwoPair]: 'Two Pair',
  [PokerHandType.ThreeOfAKind]: 'Three of a Kind',
  [PokerHandType.Straight]: 'Straight',
  [PokerHandType.Flush]: 'Flush',
  [PokerHandType.FullHouse]: 'Full House',
  [PokerHandType.FourOfAKind]: 'Four of a Kind',
  [PokerHandType.StraightFlush]: 'Straight Flush',
  [PokerHandType.RoyalFlush]: 'Royal Flush'
};

export interface HandResult {
  type: PokerHandType;
  scoringCards: number[]; // Indices of cards that form the hand
}

export class PokerHand {
  /**
   * Detects the poker hand from a given array of cards
   * @param cards Array of CardMesh objects to evaluate
   * @returns The hand result containing type and scoring card indices, or undefined if no cards
   */
  static detect(cards: CardMesh[]): HandResult | undefined {
    if (cards.length === 0) return undefined;
    
    // If any card is face down, return Unknown
    if (cards.some(card => card.isFaceDown)) {
      return { type: PokerHandType.Unknown, scoringCards: [] };
    }

    // Convert cards to ranks and suits
    const ranks = cards.map(card => CARD_RANKS[card.number as keyof typeof CARD_RANKS]);
    const suits = cards.map(card => card.suit);
    
    // Sort ranks in descending order and keep track of original indices
    const ranksWithIndices = ranks.map((rank, index) => ({ rank, index }));
    ranksWithIndices.sort((a, b) => b.rank - a.rank);
    ranks.sort((a, b) => b - a);
    
    // Check for each hand type from highest to lowest
    if (this.isRoyalFlush(ranks, suits)) {
      return { type: PokerHandType.RoyalFlush, scoringCards: ranksWithIndices.slice(0, 5).map(r => r.index) };
    }
    if (this.isStraightFlush(ranks, suits)) {
      return { type: PokerHandType.StraightFlush, scoringCards: ranksWithIndices.slice(0, 5).map(r => r.index) };
    }
    
    // For four of a kind, find the rank that appears 4 times
    const rankCounts = this.getRankCounts(ranks);
    if (this.isFourOfAKind(ranks)) {
      const fourRank = Number(Object.entries(rankCounts).find(([_, count]) => count === 4)![0]);
      const scoringIndices = ranksWithIndices.filter(r => r.rank === fourRank).map(r => r.index);
      return { type: PokerHandType.FourOfAKind, scoringCards: scoringIndices };
    }
    
    if (this.isFullHouse(ranks)) {
      const threeRank = Number(Object.entries(rankCounts).find(([_, count]) => count === 3)![0]);
      const twoRank = Number(Object.entries(rankCounts).find(([_, count]) => count === 2)![0]);
      const scoringIndices = ranksWithIndices
        .filter(r => r.rank === threeRank || r.rank === twoRank)
        .map(r => r.index);
      return { type: PokerHandType.FullHouse, scoringCards: scoringIndices };
    }
    
    if (this.isFlush(suits)) {
      const flushSuit = suits[0];
      const scoringIndices = cards.map((_, index) => index).filter(i => suits[i] === flushSuit).slice(0, 5);
      return { type: PokerHandType.Flush, scoringCards: scoringIndices };
    }
    
    if (this.isStraight(ranks)) {
      // Handle Ace-low straight specially
      if (ranks[0] === 14 && ranks[1] === 5) {
        return { type: PokerHandType.Straight, scoringCards: ranksWithIndices.slice(1, 5).concat(ranksWithIndices.slice(0, 1)).map(r => r.index) };
      }
      return { type: PokerHandType.Straight, scoringCards: ranksWithIndices.slice(0, 5).map(r => r.index) };
    }
    
    if (this.isThreeOfAKind(ranks)) {
      const threeRank = Number(Object.entries(rankCounts).find(([_, count]) => count === 3)![0]);
      const scoringIndices = ranksWithIndices.filter(r => r.rank === threeRank).map(r => r.index);
      return { type: PokerHandType.ThreeOfAKind, scoringCards: scoringIndices };
    }
    
    if (this.isTwoPair(ranks)) {
      const pairRanks = Object.entries(rankCounts)
        .filter(([_, count]) => count === 2)
        .map(([rank, _]) => Number(rank));
      const scoringIndices = ranksWithIndices
        .filter(r => pairRanks.includes(r.rank))
        .map(r => r.index);
      return { type: PokerHandType.TwoPair, scoringCards: scoringIndices };
    }
    
    if (this.isOnePair(ranks)) {
      const pairRank = Number(Object.entries(rankCounts).find(([_, count]) => count === 2)![0]);
      const scoringIndices = ranksWithIndices.filter(r => r.rank === pairRank).map(r => r.index);
      return { type: PokerHandType.OnePair, scoringCards: scoringIndices };
    }
    
    // For high card, just return the highest card
    return { type: PokerHandType.HighCard, scoringCards: [ranksWithIndices[0].index] };
  }

  /**
   * Gets the display name for a poker hand type
   */
  static getDisplayName(handType: PokerHandType): string {
    return HAND_DISPLAY_NAMES[handType];
  }

  private static getRankCounts(ranks: number[]): Record<number, number> {
    return ranks.reduce((acc, rank) => {
      acc[rank] = (acc[rank] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);
  }

  private static isRoyalFlush(ranks: number[], suits: string[]): boolean {
    if (ranks.length !== 5) return false;
    return this.isStraightFlush(ranks, suits) && ranks[0] === 14;
  }

  private static isStraightFlush(ranks: number[], suits: string[]): boolean {
    if (ranks.length !== 5) return false;
    return this.isFlush(suits) && this.isStraight(ranks);
  }

  private static isFourOfAKind(ranks: number[]): boolean {
    const rankCounts = this.getRankCounts(ranks);
    return Math.max(...Object.values(rankCounts)) === 4;
  }

  private static isFullHouse(ranks: number[]): boolean {
    const rankCounts = this.getRankCounts(ranks);
    const values = Object.values(rankCounts).sort((a, b) => b - a);
    return values[0] === 3 && values[1] === 2;
  }

  private static isFlush(suits: string[]): boolean {
    return suits.length === 5 && suits.every(suit => suit === suits[0]);
  }

  private static isStraight(ranks: number[]): boolean {
    if (ranks.length !== 5) return false;

    // Check normal straight (consecutive ranks)
    const isConsecutive = ranks.every((rank, i) => 
      i === 0 || rank === ranks[i - 1] - 1
    );
    if (isConsecutive) return true;

    // Check Ace-low straight (A,2,3,4,5)
    if (ranks[0] === 14 && ranks[1] === 5 && ranks[2] === 4 && 
        ranks[3] === 3 && ranks[4] === 2) {
      return true;
    }

    return false;
  }

  private static isThreeOfAKind(ranks: number[]): boolean {
    const rankCounts = this.getRankCounts(ranks);
    return Math.max(...Object.values(rankCounts)) === 3;
  }

  private static isTwoPair(ranks: number[]): boolean {
    const rankCounts = this.getRankCounts(ranks);
    const values = Object.values(rankCounts).sort((a, b) => b - a);
    return values[0] === 2 && values[1] === 2;
  }

  private static isOnePair(ranks: number[]): boolean {
    const rankCounts = this.getRankCounts(ranks);
    return Math.max(...Object.values(rankCounts)) === 2;
  }
} 