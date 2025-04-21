import * as THREE from 'three';
import { Card } from './Card';
import { Suit } from './CardConstants';

export interface CardMesh extends THREE.Mesh {
  suit: Suit;
  number: string;
  isSelected: boolean;
  isFaceDown: boolean;
  isNegative: boolean;
  isFoiled: boolean;
  isCorrupted: boolean;
  isCharged: boolean;
  originalIndex: number;
  initialY: number;
  flipCard: () => void;
  update: () => void;
  updateAppearance: (isDragging: boolean, isHovered: boolean) => void;
} 