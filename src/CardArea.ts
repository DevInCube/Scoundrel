import * as THREE from 'three';
import { Card } from './Card';
import { SeedUtils } from './SeedUtils';
import { Debugging } from './Debugging';

// Constants
const CARD_WIDTH = 2;
const CARD_HEIGHT = 3;
const SLOT_HEIGHT = CARD_HEIGHT + 0.4;
const INDICATOR_SIZE = 0.2;
const INDICATOR_OFFSET = -CARD_HEIGHT / 2 - INDICATOR_SIZE; // Below cards
const SELECTED_ELEVATION_Y = CARD_HEIGHT * 0.2;
const MIN_CARD_SPACING = 0.2; // Minimum space between cards

// Card materials
const occupiedMaterial = new THREE.MeshBasicMaterial({ color: 0xFF5252 });
const emptyMaterial = new THREE.MeshBasicMaterial({ color: 0x4CAF50 });

// Alignment options
type CardAlignment = 'left' | 'center' | 'stretched';

interface SlotMesh extends THREE.Mesh {
  index: number;
  indicator: THREE.Mesh;
}

export interface CardAreaCallbacks {
  onActionAreaVisibilityChange?: (card: Card | null) => void;
}

export class CardArea {
  private cards: Card[] = [];
  private slots: THREE.Vector3[] = [];
  private slotMeshes: SlotMesh[] = [];
  private maxCards: number;
  private yPosition: number;
  private xPosition: number;
  private areaWidth: number;
  private isVisible: boolean = false;
  private backgroundPanel: THREE.Mesh;
  private scene: THREE.Scene;
  private dragState: { isDragging: boolean; card?: Card } | null = null;
  private hoveredCard: Card | null = null;
  private readonly MAX_SELECTED_CARDS = 5;
  private slotIndicators: THREE.Mesh[] = [];
  private callbacks: CardAreaCallbacks;
  private alignment: CardAlignment;
  private debugListener: ((enabled: boolean) => void);

  constructor(
    scene: THREE.Scene, 
    maxCards: number = 10, 
    yPosition: number = 0, 
    areaWidth: number = 15, 
    xPosition: number = 0,
    alignment: CardAlignment = 'center',
    callbacks: CardAreaCallbacks = {}
  ) {
    this.scene = scene;
    this.maxCards = maxCards;
    this.yPosition = yPosition;
    this.xPosition = xPosition;
    this.areaWidth = areaWidth;
    this.alignment = alignment;
    this.callbacks = callbacks;

    // Create debug mode listener
    this.debugListener = (enabled: boolean) => {
      if (this.isVisible) {
        // Update slot visuals based on debug mode
        this.slotMeshes.forEach(slotMesh => {
          if (enabled) {
            this.scene.add(slotMesh);
            this.scene.add(slotMesh.indicator);
          } else {
            this.scene.remove(slotMesh);
            this.scene.remove(slotMesh.indicator);
          }
          slotMesh.visible = enabled;
          slotMesh.indicator.visible = enabled;
        });
      }
      this.updateSlotIndicators();
    };

    // Subscribe to debug mode changes
    Debugging.getInstance().subscribe(this.debugListener);

    this.createSlots(0); // Start with no slots
    this.backgroundPanel = this.createBackgroundPanel();
    if (this.isVisible) {
      this.scene.add(this.backgroundPanel);
    }
  }

  private createSlots(count: number) {
    // Remove old slots and indicators from scene
    this.slotMeshes.forEach(slotMesh => {
      this.scene.remove(slotMesh);
      this.scene.remove(slotMesh.indicator);
    });
    
    this.slots = [];
    this.slotMeshes = [];

    if (count === 0) return;
    
    // Calculate spacing based on alignment and count
    let spacing: number;
    let startX: number;

    if (this.alignment === 'stretched') {
      // Calculate maximum available space
      const availableWidth = this.areaWidth - CARD_WIDTH;
      if (count > 1) {
        // Distribute cards evenly within available space
        spacing = Math.min(CARD_WIDTH + 0.4, availableWidth / (count - 1));
      } else {
        spacing = 0;
      }
      startX = this.xPosition - this.areaWidth / 2 + CARD_WIDTH / 2;
    } else {
      // For left or center alignment, calculate spacing based on maxCards
      const maxSpacing = CARD_WIDTH + 0.4; // Desired spacing
      const totalWidthForMaxCards = (this.maxCards - 1) * maxSpacing + CARD_WIDTH;
      
      if (totalWidthForMaxCards <= this.areaWidth) {
        // We can use maximum spacing
        spacing = maxSpacing;
      } else {
        // Calculate minimum spacing needed to fit maxCards
        spacing = (this.areaWidth - CARD_WIDTH) / (this.maxCards - 1);
        spacing = Math.max(spacing, MIN_CARD_SPACING); // Ensure minimum spacing
      }

      if (this.alignment === 'center') {
        // For center alignment, we still center the current cards within the allocated space
        const totalWidthForCurrentCards = (count - 1) * spacing + CARD_WIDTH;
        const maxAreaWidth = (this.maxCards - 1) * spacing + CARD_WIDTH;
        const leftOffset = (maxAreaWidth - totalWidthForCurrentCards) / 2;
        startX = this.xPosition - maxAreaWidth / 2 + leftOffset + CARD_WIDTH / 2;
      } else { // left alignment
        startX = this.xPosition - this.areaWidth / 2 + CARD_WIDTH / 2;
      }
    }

    const slotGeometry = new THREE.PlaneGeometry(CARD_WIDTH + 0.1, SLOT_HEIGHT);
    const slotMaterial = new THREE.MeshBasicMaterial({ 
      color: 0x333333, 
      transparent: true, 
      opacity: 0.2,
      side: THREE.DoubleSide 
    });
    const indicatorGeometry = new THREE.CircleGeometry(INDICATOR_SIZE / 2, 32);
    const debugEnabled = Debugging.getInstance().isDebugEnabled();

    for (let i = 0; i < count; i++) {
      const position = new THREE.Vector3(
        startX + i * spacing,
        this.yPosition,
        -0.1
      );
      this.slots.push(position);
      
      const slotMesh = new THREE.Mesh(slotGeometry, slotMaterial) as unknown as SlotMesh;
      slotMesh.position.copy(position);
      slotMesh.index = i;
      slotMesh.visible = debugEnabled;
      
      const indicator = new THREE.Mesh(indicatorGeometry, occupiedMaterial);
      indicator.position.set(position.x, position.y + INDICATOR_OFFSET, 0);
      indicator.visible = debugEnabled;
      slotMesh.indicator = indicator;
      
      // Only add to scene if the area is visible and debug mode is enabled
      if (this.isVisible && debugEnabled) {
        this.scene.add(slotMesh);
        this.scene.add(indicator);
      }
      
      this.slotMeshes.push(slotMesh);
    }
  }

  private ensureEnoughSlots() {
    const numSlots = Math.min(this.cards.length, this.maxCards);
    if (this.slots.length !== numSlots) {
      // Create exactly as many slots as needed
      this.createSlots(numSlots);
      
      // Update positions of existing cards
      this.cards.forEach((card, index) => {
        if (index < numSlots) {
          card.position.x = this.slots[index].x;
          card.originalIndex = index;
        }
      });
    }
  }

  private updateCardReferences() {
    // Sort cards array by originalIndex to ensure correct order
    this.cards.sort((a, b) => a.originalIndex - b.originalIndex);
    
    // If we have a hovered card, just update its state
    if (this.hoveredCard) {
      const hoveredIndex = this.cards.findIndex(card => card === this.hoveredCard);
      if (hoveredIndex === -1) {
        // If hovered card is no longer in this area, clear hover state
        this.hoveredCard = null;
      }
    }
  }

  addCard(card: Card) {
    this.cards.push(card);
    this.ensureEnoughSlots();
    const index = this.cards.length - 1;
    card.position.copy(this.slots[index]);
    card.originalIndex = index;
    card.initialY = card.position.y;
    card.initialX = card.position.x;
    card.position.z = 0;  // Reset z position
    card.renderOrder = index;
    if (this.isVisible) {
      this.scene.add(card);
    }
    
    // Update render order for all cards to ensure proper layering
    this.cards.forEach((c, i) => {
      c.renderOrder = i;
      c.position.z = 0;
    });
    
    this.updateCardReferences(); // Update references after adding card
  }

  removeCard(card: Card): Card | undefined {
    const index = this.cards.indexOf(card);
    if (index === -1) {
      return undefined;
    }

    // Remove the card from the array
    const removedCard = this.cards.splice(index, 1)[0];
    this.scene.remove(removedCard);

    // Reset hover state since card is being removed from area
    removedCard.setHovered(false);

    // Update slots to match new card count
    this.ensureEnoughSlots();

    // Update positions and indices of remaining cards
    for (let i = index; i < this.cards.length; i++) {
      const card = this.cards[i];
      card.originalIndex = i;
      card.position.x = this.slots[i].x;
      card.position.y = card.initialY + (card.isSelected ? SELECTED_ELEVATION_Y : 0);
      card.renderOrder = i;
      this.updateCardAppearance(card);
    }

    // Update displays
    this.updateSlotIndicators();
    this.updateCardReferences(); // Update references after removing card

    return removedCard;
  }

  getCards(): Card[] {
    return this.cards;
  }

  getCount(): number {
    return this.cards.length;
  }

  getSlots(): THREE.Vector3[] {
    return this.slots;
  }

  findNearestSlot(position: THREE.Vector3): number {
    let nearestIndex = 0;
    let minDistance = Infinity;
    
    this.slots.forEach((slot, index) => {
      const distance = Math.abs(position.x - slot.x);
      if (distance < minDistance) {
        minDistance = distance;
        nearestIndex = index;
      }
    });
    
    return nearestIndex;
  }

  findNearestEmptySlot(position: THREE.Vector3): number {
    const nearestSlot = this.findNearestSlot(position);
    
    if (!this.cards.some(card => card.originalIndex === nearestSlot)) {
      return nearestSlot;
    }
    
    for (let i = 0; i < this.slots.length; i++) {
      if (!this.cards.some(card => card.originalIndex === i)) {
        return i;
      }
    }
    
    return nearestSlot;
  }

  public updateSlotIndicators() {
    // Only show slot indicators and slot meshes if debug mode is enabled
    const debugEnabled = Debugging.getInstance().isDebugEnabled();
    
    // Hide/show slot meshes
    this.slotMeshes.forEach(slotMesh => {
      slotMesh.visible = debugEnabled && this.isVisible;
      slotMesh.indicator.visible = debugEnabled && this.isVisible;
    });

    // Hide/show slot indicators
    this.slotIndicators.forEach((indicator, index) => {
      indicator.visible = debugEnabled && this.isVisible;
      if (debugEnabled) {
        indicator.position.x = this.slots[index].x;
        indicator.position.y = this.slots[index].y;
        indicator.position.z = -0.1; // Slightly behind cards
      }
    });
  }

  shiftCardsToFillSlots(hoveredSlotIndex: number, draggedCard: Card) {
    const emptySlotIndex = draggedCard.originalIndex;
    const start = Math.min(hoveredSlotIndex, emptySlotIndex);
    const end = Math.max(hoveredSlotIndex, emptySlotIndex);
    const isMovingRight = hoveredSlotIndex > emptySlotIndex;
  
    // Don't do anything if trying to move to the same slot
    if (hoveredSlotIndex === emptySlotIndex) {
      return;
    }

    const cardsToMove = new Map<number, Card>();
    this.cards.forEach(card => {
      if (card !== draggedCard && 
          card.originalIndex >= start && 
          card.originalIndex <= end) {
        cardsToMove.set(card.originalIndex, card);
      }
    });
  
    if (isMovingRight) {
      for (let i = start; i < end; i++) {
        const card = cardsToMove.get(i + 1);
        if (card) {
          card.originalIndex = i;
          card.position.x = this.slots[i].x;
          card.renderOrder = i;
          this.updateCardAppearance(card, true);
        }
      }
    } else {
      for (let i = end; i > start; i--) {
        const card = cardsToMove.get(i - 1);
        if (card) {
          card.originalIndex = i;
          card.position.x = this.slots[i].x;
          card.renderOrder = i;
          this.updateCardAppearance(card, true);
        }
      }
    }
  
    // Only update the index and render order of the dragged card
    draggedCard.originalIndex = hoveredSlotIndex;
    draggedCard.renderOrder = hoveredSlotIndex;
  
    // Update the cards array to match the new order
    const newCards = [...this.cards];
    newCards.sort((a, b) => a.originalIndex - b.originalIndex);
    this.cards = newCards;
  
    this.updateSlotIndicators();
    
    // Update card references for all cards in the area
    this.updateCardReferences();
  }

  setVisible(visible: boolean) {
    this.isVisible = visible;
    const debugEnabled = Debugging.getInstance().isDebugEnabled();
    
    if (visible) {
      this.scene.add(this.backgroundPanel);
      this.cards.forEach(card => this.scene.add(card));
      
      // Only add slot visuals if debug mode is enabled
      if (debugEnabled) {
        this.slotMeshes.forEach(slotMesh => {
          this.scene.add(slotMesh);
          this.scene.add(slotMesh.indicator);
          slotMesh.visible = true;
          slotMesh.indicator.visible = true;
        });
      }
      
      // Update slot indicators visibility based on debug mode
      this.updateSlotIndicators();
    } else {
      this.scene.remove(this.backgroundPanel);
      this.cards.forEach(card => this.scene.remove(card));
      
      // Remove slot visuals
      this.slotMeshes.forEach(slotMesh => {
        this.scene.remove(slotMesh);
        this.scene.remove(slotMesh.indicator);
      });
      this.slotIndicators.forEach(indicator => indicator.visible = false);
    }
  }

  private createBackgroundPanel() {
    const panelGeometry = new THREE.PlaneGeometry(this.areaWidth, SLOT_HEIGHT + 0.5);
    const panelMaterial = new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.5 });
    const panel = new THREE.Mesh(panelGeometry, panelMaterial);
    panel.position.set(this.xPosition, this.yPosition, -0.2); // Slightly behind cards
    return panel;
  }

  private updateCardPositions(cards: Card[]) {
    cards.forEach((card, index) => {
      card.originalIndex = index;
      card.position.x = this.slots[index].x;
      card.position.y = card.initialY + (card.isSelected ? SELECTED_ELEVATION_Y : 0);
      card.position.z = 0;
      card.rotation.z = 0;
      card.renderOrder = index;
      this.updateCardAppearance(card, true);
    });

    // Update the cards array and ensure slots match
    this.cards = cards;
    this.ensureEnoughSlots();

    // Update displays
    this.updateSlotIndicators();
    this.updateCardReferences(); // Update references after reordering
  }

  updateCards(newOrder: Card[]) {
    this.updateCardPositions(newOrder);
  }

  shuffleCards() {
    const shuffledCards = SeedUtils.seededShuffle([...this.cards]);
    this.updateCardPositions(shuffledCards);
  }

  reorderCards(sortedIndices: { oldIndex: number, newIndex: number }[]) {
    // Create a map for quick index lookup
    const indexMap = new Map(sortedIndices.map(item => [item.oldIndex, item.newIndex]));
    
    // Create new array with sorted cards
    const sortedCards = [...this.cards].sort((a, b) => {
      const newIndexA = indexMap.get(a.originalIndex)!;
      const newIndexB = indexMap.get(b.originalIndex)!;
      return newIndexA - newIndexB;
    });

    this.updateCardPositions(sortedCards);
  }

  private updateCardAppearance(card: Card, preserveHover: boolean = true) {
    // Don't update appearance of dragged card
    if (this.dragState?.isDragging && this.dragState.card === card) {
      return;
    }
    const isHovered = preserveHover && card === this.hoveredCard;
    card.updateAppearance(false, isHovered);
  }

  handleRightClick(): void {
    this.deselectAllCards();
  }

  deselectAllCards(): void {
    this.cards.forEach(card => {
      card.isSelected = false;
      card.updateAppearance(false, false);
    });
  }

  getSelectedCards(): Card[] {
    return this.cards.filter(card => card.isSelected);
  }

  setDragState(state: { isDragging: boolean; card?: Card }) {
    this.dragState = state;
  }

  clearDragState() {
    this.dragState = null;
  }

  handleMouseMove(raycaster: THREE.Raycaster): Card | null {
    if (!this.isVisible) return null;

    const intersects = raycaster.intersectObjects(this.cards)
      .map(intersect => ({
        card: intersect.object as Card,
        distance: intersect.distance
      }))
      .sort((a, b) => b.card.renderOrder - a.card.renderOrder);

    let newHoveredCard: Card | null = null;
    
    // Don't update hover states while dragging
    if (!this.dragState?.isDragging) {
      this.cards.forEach(card => {
        const isHovered = intersects.length > 0 && intersects[0].card === card;
        if (isHovered) {
          newHoveredCard = card;
        }
        card.updateAppearance(false, isHovered);
      });

      // Update hoveredCard reference if the hover state changed
      if (this.hoveredCard !== newHoveredCard) {
        this.hoveredCard = newHoveredCard;
      }
    }

    return newHoveredCard;
  }

  handleCardClick(raycaster: THREE.Raycaster, isShiftKey: boolean): boolean {
    const intersects = raycaster.intersectObjects(this.cards)
      .map(intersect => ({
        card: intersect.object as Card,
        distance: intersect.distance
      }))
      .sort((a, b) => b.card.renderOrder - a.card.renderOrder);

    // If no card was clicked, deselect all cards
    if (intersects.length === 0) {
      this.deselectAllCards();
      this.callbacks.onActionAreaVisibilityChange?.(null);
      return false;
    }

    const clickedCard = intersects[0].card;
    
    // Don't select the card if we're about to start dragging
    // The drag operation will be handled by the mousemove event
    return true;
  }

  clearHoverState(): void {
    if (this.hoveredCard) {
      this.hoveredCard.updateAppearance(false, false);
      this.hoveredCard = null;
    }
  }

  clear(): void {
    // Remove all cards from the scene
    this.cards.forEach(card => {
      this.scene.remove(card);
    });
    
    // Clear the cards array
    this.cards = [];
    
    // Reset slots
    this.createSlots(0);
    
    // Update displays
    this.updateSlotIndicators();
    
    // Reset state
    this.dragState = null;
    this.hoveredCard = null;
  }

  public isAreaVisible(): boolean {
    return this.isVisible;
  }

  dispose(): void {
    // Unsubscribe from debug mode changes
    Debugging.getInstance().unsubscribe(this.debugListener);
    
    // Clear all cards and slots
    this.clear();
    
    // Remove background panel
    if (this.backgroundPanel) {
      this.scene.remove(this.backgroundPanel);
    }
  }
} 