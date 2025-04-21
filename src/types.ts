import * as THREE from 'three';
import { Card } from './Card';
import { Suit } from './CardConstants';

export interface CardMesh extends Card {
  isSelected: boolean;
  initialY: number;
  initialX: number;
  originalIndex: number;
  number: string;
  renderOrder: number;
  suit: Suit;
  stickers?: Array<{ type: string }>;
  updateAppearance: (isDragging: boolean, isHovered: boolean) => void;
} 