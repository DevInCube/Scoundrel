import * as THREE from 'three';
import { CardMesh } from './types';
import { SeedUtils } from './SeedUtils';
import { updatePreviewText } from './main';

// Constants
const CARD_WIDTH = 2;
const CARD_HEIGHT = 3;
const SLOT_HEIGHT = CARD_HEIGHT + 0.4;
const INDICATOR_SIZE = 0.2;
const INDICATOR_OFFSET = -CARD_HEIGHT / 2 - INDICATOR_SIZE; // Below cards
const SELECTED_ELEVATION_Y = CARD_HEIGHT * 0.2;

// Card materials
const occupiedMaterial = new THREE.MeshBasicMaterial({ color: 0xFF5252 });
const emptyMaterial = new THREE.MeshBasicMaterial({ color: 0x4CAF50 });

interface SlotMesh extends THREE.Mesh {
  index: number;
  indicator: THREE.Mesh;
}

export class CardArea {
  private cards: CardMesh[] = [];
  private slots: THREE.Vector3[] = [];
  private slotMeshes: SlotMesh[] = [];
  private maxCards: number;
  private yPosition: number;
  private xPosition: number;
  private areaWidth: number;
  private countDisplay!: THREE.Mesh;
  private isVisible: boolean = false;
  private backgroundPanel: THREE.Mesh;
  private scene: THREE.Scene;
  private dragState: { isDragging: boolean; card?: CardMesh } | null = null;
  private hoveredCard: CardMesh | null = null;
  private readonly MAX_SELECTED_CARDS = 5;
  private slotIndicators: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene, maxCards: number = 10, yPosition: number = 0, areaWidth: number = 15, xPosition: number = 0) {
    this.scene = scene;
    this.maxCards = maxCards;
    this.yPosition = yPosition;
    this.xPosition = xPosition;
    this.areaWidth = areaWidth;
    this.createSlots(0); // Start with no slots
    this.createCountDisplay();
    this.backgroundPanel = this.createBackgroundPanel();
    if (this.isVisible) {
      this.scene.add(this.backgroundPanel);
    }
  }

  private createCountDisplay() {
    const displayGeometry = new THREE.PlaneGeometry(2.5, 0.6); // Smaller size
    this.countDisplay = new THREE.Mesh(displayGeometry, this.createCountMaterial(0));
    this.countDisplay.position.set(this.xPosition, this.yPosition - 2, 0.1); // Closer to cards
    this.scene.add(this.countDisplay);
  }

  private createCountMaterial(count: number): THREE.Material {
    const canvas = document.createElement('canvas');
    canvas.width = 256; // Reduced from 512
    canvas.height = 64; // Reduced from 128
    const context = canvas.getContext('2d')!;

    // Clear canvas
    context.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2; // Thinner border

    // Draw rounded rectangle with smaller corner radius
    const cornerRadius = 8; // Smaller corner radius
    context.beginPath();
    context.moveTo(cornerRadius, 0);
    context.lineTo(canvas.width - cornerRadius, 0);
    context.quadraticCurveTo(canvas.width, 0, canvas.width, cornerRadius);
    context.lineTo(canvas.width, canvas.height - cornerRadius);
    context.quadraticCurveTo(canvas.width, canvas.height, canvas.width - cornerRadius, canvas.height);
    context.lineTo(cornerRadius, canvas.height);
    context.quadraticCurveTo(0, canvas.height, 0, canvas.height - cornerRadius);
    context.lineTo(0, cornerRadius);
    context.quadraticCurveTo(0, 0, cornerRadius, 0);
    context.closePath();
    
    context.fill();
    context.stroke();

    // Draw text with smaller font
    context.fillStyle = 'white';
    context.font = 'normal 28px Monospace'; // Smaller font
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(`${count}/${this.maxCards}`, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    });
  }

  private createSlots(count: number) {
    // Remove old slots and indicators from scene
    this.slotMeshes.forEach(slotMesh => {
      this.scene.remove(slotMesh);
      this.scene.remove(slotMesh.indicator);
    });
    
    this.slots = [];
    this.slotMeshes = [];
    
    // Calculate dynamic spacing based on area width and number of slots
    const dynamicSpacing = count > 1 ? (this.areaWidth - CARD_WIDTH) / (count - 1) : 0;
    const slotGeometry = new THREE.PlaneGeometry(CARD_WIDTH + 0.1, SLOT_HEIGHT);
    const slotMaterial = new THREE.MeshBasicMaterial({ 
      color: 0x333333, 
      transparent: true, 
      opacity: 0.2,
      side: THREE.DoubleSide 
    });
    const indicatorGeometry = new THREE.CircleGeometry(INDICATOR_SIZE / 2, 32);

    // Calculate starting position to center slots
    const startX = this.xPosition - (dynamicSpacing * (count - 1)) / 2;

    for (let i = 0; i < count; i++) {
      const position = new THREE.Vector3(
        startX + i * dynamicSpacing,
        this.yPosition,
        -0.1
      );
      this.slots.push(position);
      
      const slotMesh = new THREE.Mesh(slotGeometry, slotMaterial) as unknown as SlotMesh;
      slotMesh.position.copy(position);
      slotMesh.index = i;
      
      const indicator = new THREE.Mesh(indicatorGeometry, occupiedMaterial);
      indicator.position.set(position.x, position.y + INDICATOR_OFFSET, 0);
      slotMesh.indicator = indicator;
      
      // Only add to scene if the area is visible
      if (this.isVisible) {
        this.scene.add(slotMesh);
        this.scene.add(indicator);
      }
      
      this.slotMeshes.push(slotMesh);
    }
  }

  private ensureEnoughSlots() {
    if (this.slots.length !== this.cards.length) {
      // Create exactly as many slots as there are cards
      this.createSlots(this.cards.length);
      
      // Update positions of existing cards
      this.cards.forEach((card, index) => {
        card.position.x = this.slots[index].x;
        card.originalIndex = index;
      });
    }
  }

  private updateCardReferences() {
    // Sort cards array by originalIndex to ensure correct order
    this.cards.sort((a, b) => a.originalIndex - b.originalIndex);
    
    // If we have a hovered card, update its preview text to reflect new adjacent cards
    if (this.hoveredCard) {
      const hoveredIndex = this.cards.findIndex(card => card === this.hoveredCard);
      if (hoveredIndex !== -1) {
        // Force update preview text with current card order
        updatePreviewText(this.hoveredCard);
      } else {
        // If hovered card is no longer in this area, clear hover state
        this.hoveredCard = null;
        updatePreviewText(null);
      }
    }
  }

  addCard(card: CardMesh) {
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
    
    this.updateCountDisplay();
    this.updateCardReferences(); // Update references after adding card
  }

  removeCard(card: CardMesh): CardMesh | undefined {
    const index = this.cards.indexOf(card);
    if (index === -1) {
      return undefined;
    }

    // Remove the card from the array
    const removedCard = this.cards.splice(index, 1)[0];
    this.scene.remove(removedCard);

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
    this.updateCountDisplay();
    this.updateSlotIndicators();
    this.updateCardReferences(); // Update references after removing card

    return removedCard;
  }

  getCards(): CardMesh[] {
    return this.cards;
  }

  getCount(): number {
    return this.cards.length;
  }

  getSlots(): THREE.Vector3[] {
    return this.slots;
  }

  private updateCountDisplay() {
    this.countDisplay.material = this.createCountMaterial(this.cards.length);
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

  updateSlotIndicators() {
    this.slotMeshes.forEach(slotMesh => {
      const isOccupied = this.cards.some(card => 
        card.originalIndex === slotMesh.index && 
        (!this.dragState?.isDragging || this.dragState.card !== card)  // Consider slot empty if its card is being dragged
      );
      slotMesh.indicator.material = isOccupied ? occupiedMaterial : emptyMaterial;
    });
  }

  shiftCardsToFillSlots(hoveredSlotIndex: number, draggedCard: CardMesh) {
    const emptySlotIndex = draggedCard.originalIndex;
    const start = Math.min(hoveredSlotIndex, emptySlotIndex);
    const end = Math.max(hoveredSlotIndex, emptySlotIndex);
    const isMovingRight = hoveredSlotIndex > emptySlotIndex;
  
    // Don't do anything if trying to move to the same slot
    if (hoveredSlotIndex === emptySlotIndex) {
      return;
    }

    const cardsToMove = new Map<number, CardMesh>();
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
    
    // Force update preview text for currently hovered card
    if (this.hoveredCard) {
      updatePreviewText(this.hoveredCard);
    }
  }

  setCountDisplayVisible(visible: boolean) {
    this.countDisplay.visible = visible;
  }

  setVisible(visible: boolean) {
    this.isVisible = visible;
    
    if (visible) {
      this.scene.add(this.backgroundPanel);
      this.cards.forEach(card => this.scene.add(card));
      this.slotMeshes.forEach(slotMesh => {
        this.scene.add(slotMesh);
        this.scene.add(slotMesh.indicator);
      });
      this.countDisplay.visible = true;
      this.slotIndicators.forEach(indicator => {
        indicator.visible = this.dragState?.isDragging ?? false;
      });
    } else {
      this.scene.remove(this.backgroundPanel);
      this.cards.forEach(card => this.scene.remove(card));
      this.slotMeshes.forEach(slotMesh => {
        this.scene.remove(slotMesh);
        this.scene.remove(slotMesh.indicator);
      });
      this.countDisplay.visible = false;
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

  private updateCardPositions(cards: CardMesh[]) {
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

  updateCards(newOrder: CardMesh[]) {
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

  private updateCardAppearance(card: CardMesh, preserveHover: boolean = true) {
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

  getSelectedCards(): CardMesh[] {
    return this.cards.filter(card => card.isSelected);
  }

  setDragState(state: { isDragging: boolean; card?: CardMesh }) {
    this.dragState = state;
  }

  clearDragState() {
    this.dragState = null;
  }

  handleMouseMove(raycaster: THREE.Raycaster): CardMesh | null {
    if (!this.isVisible) return null;

    const intersects = raycaster.intersectObjects(this.cards)
      .map(intersect => ({
        card: intersect.object as CardMesh,
        distance: intersect.distance
      }))
      .sort((a, b) => b.card.renderOrder - a.card.renderOrder);

    let newHoveredCard: CardMesh | null = null;
    
    // Don't update hover states while dragging
    if (!this.dragState?.isDragging) {
      this.cards.forEach(card => {
        const isHovered = intersects.length > 0 && intersects[0].card === card;
        if (isHovered) {
          newHoveredCard = card;
        }
        card.updateAppearance(false, isHovered);
      });

      // Update hoveredCard reference and preview text if the hover state changed
      if (this.hoveredCard !== newHoveredCard) {
        this.hoveredCard = newHoveredCard;
        if (newHoveredCard) {
          updatePreviewText(newHoveredCard);
        }
      }
    }

    return newHoveredCard;
  }

  handleCardClick(raycaster: THREE.Raycaster, shiftKey: boolean): boolean {
    const intersects = raycaster.intersectObjects(this.cards)
      .map(intersect => ({
        card: intersect.object as CardMesh,
        distance: intersect.distance
      }))
      .sort((a, b) => b.card.renderOrder - a.card.renderOrder);

    if (intersects.length > 0) {
      const clickedCard = intersects[0].card;
      
      if (shiftKey) { // Shift + Click to select/deselect
        const selectedCount = this.cards.filter(card => card.isSelected).length;
        if (!clickedCard.isSelected && selectedCount >= this.MAX_SELECTED_CARDS) {
          return true; // Don't allow selecting more than MAX_SELECTED_CARDS
        }
        clickedCard.isSelected = !clickedCard.isSelected;
        clickedCard.updateAppearance(false, false);
      }
      return true;
    }
    return false;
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
    this.updateCountDisplay();
    this.updateSlotIndicators();
    
    // Reset state
    this.dragState = null;
    this.hoveredCard = null;
  }

  public isAreaVisible(): boolean {
    return this.isVisible;
  }
} 