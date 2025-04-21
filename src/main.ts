import * as THREE from 'three';
import { Button } from './Button';
import { Card } from './Card';
import { 
  Suit, 
  CARD_VALUES, 
  SUIT_COLORS 
} from './CardConstants';
import { PokerHand } from './PokerHand';
import { CardArea } from './CardArea';
import { CardMesh } from './types';
import { Label } from './Label';
import { SeedUtils } from './SeedUtils';
import { CardBack } from './CardBack';
import { Deck } from './Deck';

// Create seed display
const seedDisplay = new Label({
  position: { top: '20px', left: '20px' },
  style: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    transform: 'none'
  }
});

// Create hands and discards counter labels
let remainingHands = 5;
let remainingDiscards = 3;
let playerMoney = 10;

const handsLabel = new Label({
  position: { bottom: '20px', left: '20px' },
  style: {
    backgroundColor: 'rgba(0, 100, 0, 0.7)',  // Dark green background
    color: '#90EE90',  // Light green text
    padding: '8px 16px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    transform: 'none'
  }
});
handsLabel.setText(`Hands: ${remainingHands}`);
handsLabel.show();

const discardsLabel = new Label({
  position: { bottom: '60px', left: '20px' },
  style: {
    backgroundColor: 'rgba(139, 0, 0, 0.7)',  // Dark red background
    color: '#FFB6C1',  // Light red text
    padding: '8px 16px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    transform: 'none'
  }
});
discardsLabel.setText(`Discards: ${remainingDiscards}`);
discardsLabel.show();

const moneyLabel = new Label({
  position: { bottom: '100px', left: '20px' },
  style: {
    backgroundColor: 'rgba(184, 134, 11, 0.7)',  // Dark gold background
    color: '#FFD700',  // Gold text
    padding: '8px 16px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    transform: 'none'
  }
});
moneyLabel.setText(`Money: $${playerMoney}`);
moneyLabel.show();

// Register seed change callback
SeedUtils.onSeedChange((seed: string) => {
  seedDisplay.setText(`Seed: ${seed}`);
  seedDisplay.show();
});

// Initialize random seed
SeedUtils.setSeed("Card123456");

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color('steelblue');

// Update renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Fixed camera position with orthographic projection
const aspectRatio = window.innerWidth / window.innerHeight;
const viewSize = 7; // Controls how much of the scene is visible
const camera = new THREE.OrthographicCamera(
  -viewSize * aspectRatio, // left
  viewSize * aspectRatio,  // right
  viewSize,                // top
  -viewSize,               // bottom
  0.1,                     // near
  1000                     // far
);
camera.position.z = 10;

// Constants
const CARD_WIDTH = 2;
const CARD_HEIGHT = 3;
const CARD_SPACING = 0.4;
const DRAG_ELEVATION_Z = 1;
const DRAG_THRESHOLD = 0.1;
const MAX_SELECTED_CARDS = 4;
const BUTTON_WIDTH = 3;
const BUTTON_HEIGHT = 0.8;
const BUTTON_Y_POSITION = -6.5;
const ACTION_BUTTON_Y_POSITION = -5.5;
const BUTTON_SPACING = 3.2;
const DECK_WIDTH = CARD_WIDTH;
const DECK_HEIGHT = CARD_HEIGHT;
const DECK_Y_POSITION = 0;
const DECK_X_OFFSET = 6;
const HAND_AREA_Y = 0;
const HAND_AREA_X = 0;
const HAND_AREA_WIDTH = 8;

// Click state tracking
let clickedCard: CardMesh | null = null;
let initialClickPosition = new THREE.Vector2();

// Interfaces
interface DragState {
  isDragging: boolean;
  card: CardMesh | null;
  offset: THREE.Vector3;
}

// Create card area instances
const handCardArea = new CardArea(scene, 4, HAND_AREA_Y, HAND_AREA_WIDTH, HAND_AREA_X);

// Create draw and discard decks
const drawDeck = new Deck(scene, 'Draw', { x: -DECK_X_OFFSET, y: DECK_Y_POSITION }); // Further left
const discardDeck = new Deck(scene, 'Discard', { x: DECK_X_OFFSET, y: DECK_Y_POSITION }); // Further right

// Track if decks are being shown
let isShowingDrawDeck = false;
let isShowingDiscardDeck = false;

// Function to hide all card areas
function hideAllCardAreas() {
  handCardArea.setVisible(true); // Always keep hand area visible
  drawDeck.hideCards();
  discardDeck.hideCards();
  isShowingDrawDeck = false;
  isShowingDiscardDeck = false;
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount()); // Update highlights
}

// Function to show draw deck cards
function showDrawDeckCards() {
  if (isShowingDrawDeck) {
    hideAllCardAreas();
    return;
  }
  hideAllCardAreas();
  isShowingDrawDeck = true;
  const cardArea = new CardArea(scene, drawDeck.getCount(), 0.5, 15); // Create centered card area
  drawDeck.updateCardArea(cardArea); // Update the card area
  drawDeck.toggleShowCards();
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount()); // Update highlights
}

// Function to show discard deck cards
function showDiscardDeckCards() {
  if (isShowingDiscardDeck) {
    hideAllCardAreas();
    return;
  }
  hideAllCardAreas();
  isShowingDiscardDeck = true;
  const cardArea = new CardArea(scene, discardDeck.getCount(), 0.5, 15); // Create centered card area
  discardDeck.updateCardArea(cardArea); // Update the card area
  discardDeck.toggleShowCards();
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount()); // Update highlights
}

// Function to hide all deck cards (now just uses hideAllCardAreas)
function hideAllDeckCards() {
  hideAllCardAreas();
}

// Function to initialize all cards and decks
function initializeCards() {
  // Create initial Minor Arcana cards and add them to the draw deck
  const initialCards: CardMesh[] = [];
  for (let i = 0; i < CARD_VALUES.length * 4; i++) {
    const valueIndex = i % CARD_VALUES.length;
    const number = CARD_VALUES[valueIndex];
    const suit = i < CARD_VALUES.length ? 'spades' : 
                i < CARD_VALUES.length * 2 ? 'hearts' :
                i < CARD_VALUES.length * 3 ? 'clubs' : 'diamonds';
    
    const isFaceDown = false; // Always face up
    const isNegative = SeedUtils.seededRandom() < 0.2; // 20% chance of being negative
    const isFoiled = SeedUtils.seededRandom() < 0.1; // 10% chance of being foiled
    const isCorrupted = SeedUtils.seededRandom() < 0.15; // 15% chance of being corrupted
    const isCharged = SeedUtils.seededRandom() < 0.12; // 12% chance of being charged
    
    // Create effect order array based on active effects
    const activeEffects: ('negative' | 'foiled' | 'corrupted' | 'charged')[] = [];
    if (isNegative) activeEffects.push('negative');
    if (isCorrupted) activeEffects.push('corrupted');
    if (isCharged) activeEffects.push('charged');
    if (isFoiled) activeEffects.push('foiled');
    // Randomly shuffle the effect order
    for (let i = activeEffects.length - 1; i > 0; i--) {
      const j = Math.floor(SeedUtils.seededRandom() * (i + 1));
      [activeEffects[i], activeEffects[j]] = [activeEffects[j], activeEffects[i]];
    }
    
    const card = new Card(number, suit, CARD_WIDTH, CARD_HEIGHT, isFaceDown, isNegative, isFoiled, isCorrupted, isCharged, activeEffects, false) as unknown as CardMesh;
    initialCards.push(card);
  }

  // Randomly disable one card
  const randomIndex = Math.floor(SeedUtils.seededRandom() * initialCards.length);
  initialCards[randomIndex].setDisabled(true);

  // Add 10 extra random cards to bottom of draw deck first
  addCardsToDrawDeck(10);

  // Add all regular cards on top of the extra cards
  initialCards.forEach(card => drawDeck.addCard(card));

  // Show only hand area initially
  hideAllCardAreas();
  drawDeck.getCardArea().setVisible(false);
  handCardArea.setVisible(true);

  // Update initial deck counts
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
}

// Drag state
const dragState: DragState = {
  isDragging: false,
  card: null,
  offset: new THREE.Vector3()
};

// Raycaster and mouse position
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const mouseWorld = new THREE.Vector3();

// Create hand display element
const handDisplay = new Label({
  position: { top: '35%', left: '50%' },
  style: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    transform: 'translateX(-50%)'
  }
});

// Function to update hand display
function updateHandDisplay() {
  // Check player's hand
  const selectedCards = handCardArea.getCards().filter(card => card.isSelected);
  const handResult = PokerHand.detect(selectedCards);
  
  if (handResult !== undefined) {
    handDisplay.setText(PokerHand.getDisplayName(handResult.type));
    handDisplay.show();
  } else {
    handDisplay.hide();
  }
}

// Function to order cards by rank
function orderByRank() {
  // Sort cards by rank first, then by suit
  const cards = handCardArea.getCards();
  
  const sortedIndices = cards
    .map((card, index) => ({ card, index }))
    .sort((a, b) => {
      // Convert face cards to numeric values for sorting
      const rankA = getRankValue(a.card.number);
      const rankB = getRankValue(b.card.number);
      
      if (rankA !== rankB) {
        return rankB - rankA;
      }
      
      // If ranks are equal, sort by suit
      const suitOrder = { spades: 1, hearts: 2, clubs: 3, diamonds: 4 };
      return suitOrder[a.card.suit as keyof typeof suitOrder] - suitOrder[b.card.suit as keyof typeof suitOrder];
    })
    .map((item, index) => ({ oldIndex: item.index, newIndex: index }));

  // Update card positions
  handCardArea.reorderCards(sortedIndices);
  updateHandDisplay();
  updateButtonStates();
}

// Function to order cards by suit
function orderBySuit() {
  // Sort cards by suit first, then by rank
  const cards = handCardArea.getCards();
  
  const sortedIndices = cards
    .map((card, index) => ({ card, index }))
    .sort((a, b) => {
      // First sort by suit
      const suitOrder = { spades: 1, hearts: 2, clubs: 3, diamonds: 4 };
      const suitCompare = suitOrder[a.card.suit as keyof typeof suitOrder] - suitOrder[b.card.suit as keyof typeof suitOrder];
      
      if (suitCompare !== 0) {
        return suitCompare;
      }
      
      // If suits are equal, sort by rank (descending)
      const rankA = getRankValue(a.card.number);
      const rankB = getRankValue(b.card.number);
      return rankB - rankA;
    })
    .map((item, index) => ({ oldIndex: item.index, newIndex: index }));

  // Update card positions
  handCardArea.reorderCards(sortedIndices);
  updateHandDisplay();
  updateButtonStates();
}

// Helper function to convert card ranks to numeric values
function getRankValue(rank: string): number {
  switch (rank) {
    case 'A': return 14;
    case 'K': return 13;
    case 'Q': return 12;
    case 'J': return 11;
    default: return parseInt(rank) || 0;
  }
}

// Function to shuffle cards
function shuffleCards() {
  handCardArea.shuffleCards();
  updateHandDisplay();
  updateButtonStates();
}

// Function to move selected cards to playing hand
function moveSelectedCardsToPlayingHand() {
  // Get selected cards in their left-to-right order based on current x position
  const selectedCards = handCardArea.getCards()
    .filter(card => card.isSelected)
    .sort((a, b) => a.position.x - b.position.x);

  if (selectedCards.length === 0) return;
  
  // Check if there's room in the playing hand
  if (handCardArea.getCount() + selectedCards.length > 4) {
    // Could add some visual feedback here
    return;
  }

  // Check if any selected card is corrupted
  const hasCorruptedCard = selectedCards.some(card => card.isCorrupted);
  
  // Move selected cards to playing hand in their left-to-right order
  selectedCards.forEach(card => {
    handCardArea.deselectAllCards();
    handCardArea.removeCard(card);
    if (card.isFaceDown) {
      card.flipCard(); // Flip the card face up if it was face down
    }
    // If any card was corrupted, make this card corrupted too
    if (hasCorruptedCard && !card.isCorrupted) {
      card.setCorrupted(true);
    }
    handCardArea.addCard(card);
  });
  
  // Update displays
  updateHandDisplay();
  updateButtonStates();
}

// Helper function to check if drawn card should be face down
function shouldDrawFaceDown(): boolean {
  const hasDrawFaceDownSticker = handCardArea.getCards().some(card => 
    card.stickers?.some(sticker => sticker.type === 'drawFaceDownRandom')
  );
  
  if (hasDrawFaceDownSticker) {
    return SeedUtils.seededRandom() < 0.2; // 20% chance (1 in 5)
  }
  return false;
}

// Function to draw a card from draw deck to hand area with face down check
function drawCardToHand(card: CardMesh) {
  const shouldBeFaceDown = shouldDrawFaceDown();
  if (shouldBeFaceDown && !card.isFaceDown) {
    card.flipCard(); // Make the card face down
  }
  handCardArea.addCard(card);
}

// Function to move selected cards to discard
function moveSelectedCardsToDiscard() {
  const selectedCards = handCardArea.getSelectedCards();
  if (selectedCards.length === 0) return;
  
  // Check if we have discards remaining
  if (remainingDiscards <= 0) return;
  
  // Move selected cards directly to discard
  selectedCards.forEach(card => {
    card.isSelected = false;
    handCardArea.deselectAllCards();
    handCardArea.removeCard(card);
    if (card.isFaceDown) {
      card.flipCard(); // Flip the card face up if it was face down
    }
    discardDeck.addCard(card);
  });
  
  // Decrease remaining discards counter
  remainingDiscards--;
  discardsLabel.setText(`Discards: ${remainingDiscards}`);
  
  // Draw the same number of cards from the draw deck if available
  const drawDeckCards = drawDeck.getCards();
  for (let i = 0; i < selectedCards.length && drawDeckCards.length > 0; i++) {
    const drawnCard = drawDeckCards[drawDeckCards.length - 1];
    drawDeck.removeCard(drawnCard);
    drawCardToHand(drawnCard);
  }
  
  // Update displays
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  updateHandDisplay();
  updateButtonStates();
}

// Track button hover state
let hoveredButton: Button | null = null;

// Create buttons
const shuffleButton = new Button('SHUFFLE', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, undefined, () => {
  shuffleCards();
});
shuffleButton.setPosition(-BUTTON_SPACING * 1.2, BUTTON_Y_POSITION);

const rankButton = new Button('BY RANK', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, undefined, () => {
  orderByRank();
});
rankButton.setPosition(-BUTTON_SPACING * 0.6, BUTTON_Y_POSITION);

const suitButton = new Button('BY SUIT', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, undefined, () => {
  orderBySuit();
});
suitButton.setPosition(0, BUTTON_Y_POSITION);

const discardButton = new Button('DISCARD', BUTTON_WIDTH, BUTTON_HEIGHT, '#F44336', () => {
  moveSelectedCardsToDiscard();
}, () => handCardArea.getCards().some(card => card.isSelected) && remainingDiscards > 0);
discardButton.setPosition(BUTTON_SPACING, ACTION_BUTTON_Y_POSITION);

const drawOneButton = new Button('DRAW ONE', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, '#FF9800', () => {
  const drawDeckCards = drawDeck.getCards();
  if (drawDeckCards.length > 0) {
    const drawnCard = drawDeckCards[drawDeckCards.length - 1];
    drawDeck.removeCard(drawnCard);
    drawCardToHand(drawnCard);
    updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  }
});
drawOneButton.setPosition(-DECK_X_OFFSET, DECK_Y_POSITION - DECK_HEIGHT + BUTTON_HEIGHT);

const discardAllButton = new Button('DISCARD ALL', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, '#F44336', () => {
  discardAllCards();
}, () => remainingDiscards > 0);
discardAllButton.setPosition(DECK_X_OFFSET, DECK_Y_POSITION - DECK_HEIGHT + BUTTON_HEIGHT);

// Create randomize seed button
const randomizeButton = new Button('🎲 NEW SEED', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, '#2196F3', () => {
  // Clear all card areas
  handCardArea.clear();
  drawDeck.clear();
  discardDeck.clear();
  
  // Reset counters
  remainingHands = 5;
  remainingDiscards = 3;
  playerMoney = 10;
  handsLabel.setText(`Hands: ${remainingHands}`);
  discardsLabel.setText(`Discards: ${remainingDiscards}`);
  moneyLabel.setText(`Money: $${playerMoney}`);
  
  // Generate new seed and re-initialize
  SeedUtils.randomizeSeed();
  initializeCards();
});
randomizeButton.setPosition(-viewSize * aspectRatio + 1.0, viewSize - 1.2); // Position under seed label
scene.add(randomizeButton);

// Create buttons array for tracking
const buttons = [shuffleButton, rankButton, suitButton, discardButton, drawOneButton, discardAllButton, randomizeButton];
buttons.forEach(button => scene.add(button));

// Update button states
function updateButtonStates() {
  buttons.forEach(button => button.updateState(hoveredButton === button));
}

function deselectAllCards() {
  handCardArea.deselectAllCards();
  drawDeck.getCardArea().deselectAllCards();
  discardDeck.getCardArea().deselectAllCards();
  updateHandDisplay();
  updateButtonStates();
}

// Update mousemove handler
window.addEventListener('mousemove', (event) => {
  if (clickedCard && !dragState.isDragging) {
    // Calculate distance moved
    const dx = event.clientX - initialClickPosition.x;
    const dy = event.clientY - initialClickPosition.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Convert to world units (approximate)
    const worldDistance = distance * (viewSize / window.innerHeight);
    
    if (worldDistance > DRAG_THRESHOLD) {
      // Start dragging
      dragState.isDragging = true;
      dragState.card = clickedCard;
      updateMouseWorld(event);
      dragState.offset.copy(mouseWorld).sub(clickedCard.position);
      updateCardAppearance(clickedCard, true);
      handCardArea.setDragState({ isDragging: true, card: clickedCard });
      handCardArea.updateSlotIndicators();
      clickedCard = null; // Reset click state
    }
  } else if (dragState.isDragging && dragState.card) {
    updateMouseWorld(event);
    
    // Apply position with offset, allowing both X and Y movement
    dragState.card.position.x = mouseWorld.x - dragState.offset.x;
    dragState.card.position.y = mouseWorld.y - dragState.offset.y;
    dragState.card.position.z = DRAG_ELEVATION_Z;
    
    // Find nearest slot and check if it's different from current
    const nearestSlotIndex = handCardArea.findNearestSlot(dragState.card.position);
    
    // Only shift if we're close enough to a slot and it's different from the current slot
    const distanceToSlot = Math.abs(dragState.card.position.x - handCardArea.getSlots()[nearestSlotIndex].x);
    if (distanceToSlot < CARD_SPACING / 2 && nearestSlotIndex !== dragState.card.originalIndex) {
      // Check if the nearest slot is empty
      const isSlotEmpty = !handCardArea.getCards().some(card => 
        card !== dragState.card && card.originalIndex === nearestSlotIndex
      );
      
      if (!isSlotEmpty) {
        // If the slot is occupied, shift cards
        handCardArea.shiftCardsToFillSlots(nearestSlotIndex, dragState.card);
      }
      handCardArea.updateSlotIndicators();
    }
  } else {
    updateMouseWorld(event);
    raycaster.setFromCamera(mouse, camera);
    
    // Clear hover states and update for each card area
    handCardArea.clearHoverState();
    drawDeck.getCardArea().clearHoverState();
    discardDeck.getCardArea().clearHoverState();

    // Track if any card is being hovered
    let hoveredCard: CardMesh | null = null;

    // Check each card area for hover
    if (handCardArea.isAreaVisible()) {
      hoveredCard = handCardArea.handleMouseMove(raycaster);
    }
    if (drawDeck.getCardArea().isAreaVisible()) {
      const drawHovered = drawDeck.getCardArea().handleMouseMove(raycaster);
      if (drawHovered) hoveredCard = drawHovered;
    }
    if (discardDeck.getCardArea().isAreaVisible()) {
      const discardHovered = discardDeck.getCardArea().handleMouseMove(raycaster);
      if (discardHovered) hoveredCard = discardHovered;
    }
    
    if (hoveredCard) {
      updatePreviewCard(hoveredCard);
    }

    // Check button hover
    let newHoveredButton: Button | null = null;
    for (const button of buttons) {
      if (button.isIntersecting(raycaster)) {
        newHoveredButton = button;
        break;
      }
    }
    
    if (newHoveredButton !== hoveredButton) {
      hoveredButton = newHoveredButton;
      updateButtonStates();
    }
  }
});

// Update mousedown handler
window.addEventListener('mousedown', (event) => {
  if (event.button === 0) { // Left click
    updateMouseWorld(event);
    raycaster.setFromCamera(mouse, camera);
    
    // Check draw deck click
    const drawPileIntersects = raycaster.intersectObject(drawDeck.getMesh());
    if (drawPileIntersects.length > 0) {
      showDrawDeckCards();
      return;
    }

    // Check discard deck click
    const discardPileIntersects = raycaster.intersectObject(discardDeck.getMesh());
    if (discardPileIntersects.length > 0) {
      showDiscardDeckCards();
      return;
    }

    // Check button clicks
    for (const button of buttons) {
      if (button.isIntersecting(raycaster)) {
        button.handleClick();
        return;
      }
    }
    
    // Check card clicks in each area
    const intersects = raycaster.intersectObjects(handCardArea.getCards())
      .map(intersect => ({
        card: intersect.object as CardMesh,
        distance: intersect.distance
      }))
      .sort((a, b) => b.card.renderOrder - a.card.renderOrder);

    if (intersects.length > 0) {
      clickedCard = intersects[0].card;
      initialClickPosition.set(event.clientX, event.clientY);
      if (handCardArea.handleCardClick(raycaster, event.shiftKey)) {
        updateHandDisplay();
        updateButtonStates();
      }
      return;
    }

    if (drawDeck.getCardArea().handleCardClick(raycaster, event.shiftKey)) {
      return;
    }
    if (discardDeck.getCardArea().handleCardClick(raycaster, event.shiftKey)) {
      return;
    }
  } else if (event.button === 2) { // Right click
    deselectAllCards();
  }
});

// Prevent context menu on right click
window.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});

window.addEventListener('mouseup', (_) => {
  // Hide preview card
  updatePreviewCard(null);

  // Hide all deck cards
  hideAllDeckCards();

  if (clickedCard && !dragState.isDragging) {
    const selectedCount = handCardArea.getCards().filter(card => card.isSelected).length;
    if (!clickedCard.isSelected && selectedCount >= MAX_SELECTED_CARDS) {
      clickedCard = null;
      return;
    }
    clickedCard.isSelected = !clickedCard.isSelected;
    updateCardAppearance(clickedCard, false, true);
    updateHandDisplay();
    updateButtonStates();
  }
  
  if (dragState.isDragging && dragState.card) {
    const nearestEmptySlotIndex = handCardArea.findNearestEmptySlot(dragState.card.position);
    const originalIndex = dragState.card.originalIndex;
    
    // Check if we found a valid empty slot that's different from the original position
    const isDifferentSlot = nearestEmptySlotIndex !== originalIndex;
    const isSlotAvailable = !handCardArea.getCards().some(card => 
      card !== dragState.card && card.originalIndex === nearestEmptySlotIndex
    );
    if (isDifferentSlot && isSlotAvailable) {
      // Move to the empty slot
      dragState.card.originalIndex = nearestEmptySlotIndex;
      dragState.card.position.x = handCardArea.getSlots()[nearestEmptySlotIndex].x;
    } else {
      // Return to original position
      dragState.card.position.x = handCardArea.getSlots()[originalIndex].x;
    }
    
    dragState.card.position.y = dragState.card.initialY;
    dragState.card.rotation.z = 0;
    updateCardAppearance(dragState.card);
    
    dragState.isDragging = false;
    dragState.card = null;
    handCardArea.clearDragState();
    handCardArea.updateSlotIndicators();
  }
  
  clickedCard = null;
});

// Handle window resize
window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspectRatio = width / height;
  
  camera.left = -viewSize * aspectRatio;
  camera.right = viewSize * aspectRatio;
  camera.top = viewSize;
  camera.bottom = -viewSize;
  camera.updateProjectionMatrix();
  
  renderer.setSize(width, height);
});

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  
  // Update all cards in each area
  handCardArea.getCards().forEach(card => card.update());
  drawDeck.getCards().forEach(card => card.update());
  discardDeck.getCards().forEach(card => card.update());
  
  // Update preview card shader uniforms if visible
  const material = previewCard.material as THREE.Material;
  if (currentPreviewCard && 'uniforms' in material) {
    const shaderMaterial = material as THREE.ShaderMaterial;
    if (shaderMaterial.uniforms.time) {
      shaderMaterial.uniforms.time.value = previewClock.getElapsedTime();
    }
    if (shaderMaterial.uniforms.cardId) {
      shaderMaterial.uniforms.cardId.value = currentPreviewCard.cardId;
    }
  }
  
  renderer.render(scene, camera);
}

// Initial update of slot indicators
handCardArea.updateSlotIndicators();

// Function to update deck counts and materials
function updateDeckCounts(drawCount: number, discardCount: number) {
    drawDeck.updateDeckMaterial();
    discardDeck.updateDeckMaterial();
}

// Function to create a random card
function createRandomCard(): CardMesh {
  const number = CARD_VALUES[Math.floor(SeedUtils.seededRandom() * CARD_VALUES.length)];
  const suit = ['spades', 'hearts', 'clubs', 'diamonds'][Math.floor(SeedUtils.seededRandom() * 4)] as Suit;

  const isFaceDown = false; // Always face up
  const isNegative = SeedUtils.seededRandom() < 0.2;
  const isFoiled = SeedUtils.seededRandom() < 0.1;
  const isCorrupted = SeedUtils.seededRandom() < 0.15;
  const isCharged = SeedUtils.seededRandom() < 0.12;
  
  // Create effect order array based on active effects
  const activeEffects: ('negative' | 'foiled' | 'corrupted' | 'charged')[] = [];
  if (isNegative) activeEffects.push('negative');
  if (isCorrupted) activeEffects.push('corrupted');
  if (isCharged) activeEffects.push('charged');
  if (isFoiled) activeEffects.push('foiled');
  // Randomly shuffle the effect order
  for (let i = activeEffects.length - 1; i > 0; i--) {
    const j = Math.floor(SeedUtils.seededRandom() * (i + 1));
    [activeEffects[i], activeEffects[j]] = [activeEffects[j], activeEffects[i]];
  }
  
  const card = new Card(number, suit, CARD_WIDTH, CARD_HEIGHT, isFaceDown, isNegative, isFoiled, isCorrupted, isCharged, activeEffects) as unknown as CardMesh;
  return card;
}

// Function to add cards to draw deck
function addCardsToDrawDeck(count: number) {
  const cards: CardMesh[] = [];
  for (let i = 0; i < count; i++) {
    const card = createRandomCard();
    cards.push(card);
    card.position.z = 1;
    drawDeck.addCard(card);
  }
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  return cards;
}

// Initialize cards and decks
initializeCards();

// Preview card constants
const PREVIEW_X = viewSize * aspectRatio - CARD_WIDTH/2 - 0.5; // Position from right edge
const PREVIEW_Y = viewSize - CARD_HEIGHT/2 - 0.5; // Position from top edge

// Create clock for preview animation
const previewClock = new THREE.Clock();

// Create preview card mesh (initially invisible)
const previewCard = new THREE.Mesh(
  new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT),
  new THREE.MeshBasicMaterial({ visible: false })
);
previewCard.position.set(PREVIEW_X, PREVIEW_Y, 2);
scene.add(previewCard);

// Track current preview card properties
let currentPreviewCard: CardMesh | null = null;

// Create preview text display
const previewTextCanvas = document.createElement('canvas');
previewTextCanvas.width = 256;
previewTextCanvas.height = 64; // Reduced initial height
const previewTextTexture = new THREE.CanvasTexture(previewTextCanvas);
const previewTextMaterial = new THREE.MeshBasicMaterial({
  map: previewTextTexture,
  transparent: true,
  depthTest: false,
  visible: false
});

const previewText = new THREE.Mesh(
  new THREE.PlaneGeometry(CARD_WIDTH, CARD_WIDTH * (64/256)), // Match canvas aspect ratio
  previewTextMaterial
);
// Position the text closer to the card
previewText.position.set(PREVIEW_X, PREVIEW_Y - CARD_HEIGHT/2 - 0.5, 2);
scene.add(previewText);

// Function to update preview text
export function updatePreviewText(card: CardMesh | null) {
  if (!card) {
    previewTextMaterial.visible = false;
    return;
  }

  const context = previewTextCanvas.getContext('2d')!;
  context.clearRect(0, 0, previewTextCanvas.width, previewTextCanvas.height);

  // Draw semi-transparent black background with rounded corners
  const cornerRadius = 10;
  context.fillStyle = 'rgba(0, 0, 0, 0.85)';
  context.beginPath();
  context.moveTo(cornerRadius, 0);
  context.lineTo(previewTextCanvas.width - cornerRadius, 0);
  context.quadraticCurveTo(previewTextCanvas.width, 0, previewTextCanvas.width, cornerRadius);
  context.lineTo(previewTextCanvas.width, previewTextCanvas.height - cornerRadius);
  context.quadraticCurveTo(previewTextCanvas.width, previewTextCanvas.height, previewTextCanvas.width - cornerRadius, previewTextCanvas.height);
  context.lineTo(cornerRadius, previewTextCanvas.height);
  context.quadraticCurveTo(0, previewTextCanvas.height, 0, previewTextCanvas.height - cornerRadius);
  context.lineTo(0, cornerRadius);
  context.quadraticCurveTo(0, 0, cornerRadius, 0);
  context.fill();

  // Set up text properties
  context.fillStyle = 'white';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  
  // Get card info
  const cardInfo = card.getCardInfo();
  
  // Draw card type
  context.font = '20px Arial';
  context.fillText(cardInfo.type, previewTextCanvas.width / 2, 20);
  
  // Draw effects with slightly smaller font
  context.font = '16px Arial';
  context.fillText(cardInfo.effects, previewTextCanvas.width / 2, 42);

  // Find adjacent cards in the same area
  let adjacentInfo = '';
  const areas = [handCardArea, drawDeck.getCardArea(), discardDeck.getCardArea()];
  for (const area of areas) {
    const cards = area.getCards();
    const cardIndex = cards.findIndex(c => c === card);
    if (cardIndex !== -1) {
      const leftCard = cardIndex > 0 ? cards[cardIndex - 1] : null;
      const rightCard = cardIndex < cards.length - 1 ? cards[cardIndex + 1] : null;
      
      if (leftCard || rightCard) {
        adjacentInfo = 'Adjacent: ';
        if (leftCard) {
          const leftInfo = leftCard.getCardInfo();
          adjacentInfo += `← ${leftInfo.type}`;
        }
        if (leftCard && rightCard) {
          adjacentInfo += ' | ';
        }
        if (rightCard) {
          const rightInfo = rightCard.getCardInfo();
          adjacentInfo += `${rightInfo.type} →`;
        }
      }
      break;
    }
  }

  // Increase canvas height if we have adjacent cards info
  if (adjacentInfo) {
    if (previewTextCanvas.height < 120) {
      previewTextCanvas.height = 120;
      previewText.geometry = new THREE.PlaneGeometry(CARD_WIDTH, CARD_WIDTH * (120/256));
    }
    context.font = '14px Arial';
    context.fillText(adjacentInfo, previewTextCanvas.width / 2, 70);
  }

  // Draw stickers if present (now at a lower position if we have adjacent info)
  if (cardInfo.stickers) {
    const stickersY = adjacentInfo ? 95 : 70;
    context.fillText(cardInfo.stickers, previewTextCanvas.width / 2, stickersY);
  }
  
  // Update texture
  previewTextTexture.needsUpdate = true;
  previewTextMaterial.visible = true;
}

// Function to update preview card
function updatePreviewCard(card: CardMesh | null) {
  if (!card) {
    (previewCard.material as THREE.MeshBasicMaterial).visible = false;
    updatePreviewText(null);
    currentPreviewCard = null;
    return;
  }
  
  // Create a face-up version of the card and clone it to ensure it's a MeshBasicMaterial
  const previewMaterial = card.getFaceUpMaterial().clone() as THREE.MeshBasicMaterial;
  previewMaterial.visible = true;
  previewCard.material = previewMaterial;
  
  // Store reference to current preview card
  currentPreviewCard = card;
  
  // Update the preview text
  updatePreviewText(card);
}

// Function to discard all cards
function discardAllCards() {
  // Check if we have discards remaining
  if (remainingDiscards <= 0) return;
  
  const cardsToDiscard = [...handCardArea.getCards()];
  const numberOfCardsToDiscard = cardsToDiscard.length;

  cardsToDiscard.forEach(card => {
    handCardArea.removeCard(card);
    card.position.z = 1;
    discardDeck.addCard(card);
  });

  // Decrease remaining discards counter
  remainingDiscards--;
  discardsLabel.setText(`Discards: ${remainingDiscards}`);

  const drawDeckCards = drawDeck.getCards();
  for (let i = 0; i < numberOfCardsToDiscard && drawDeckCards.length > 0; i++) {
    const drawnCard = drawDeckCards[drawDeckCards.length - 1];
    drawDeck.removeCard(drawnCard);
    drawCardToHand(drawnCard);
  }

  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  updateHandDisplay();
}

// Convert mouse position to world coordinates
function updateMouseWorld(event: MouseEvent) {
  // Convert screen coordinates to normalized device coordinates (-1 to +1)
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  
  // Create a plane at z=DRAG_ELEVATION (closer to camera)
  const planeNormal = new THREE.Vector3(0, 0, 1);
  const planeConstant = -DRAG_ELEVATION_Z;
  const plane = new THREE.Plane(planeNormal, planeConstant);
  
  // Create a ray from the camera through the mouse position
  raycaster.setFromCamera(mouse, camera);
  
  // Find intersection with the plane
  const intersection = new THREE.Vector3();
  raycaster.ray.intersectPlane(plane, intersection);
  
  // Update mouseWorld with the intersection point
  mouseWorld.copy(intersection);
}

// Function to update card appearance based on selection and hover state
function updateCardAppearance(card: CardMesh, isDragging: boolean = false, isHovered: boolean = false) {
  card.updateAppearance(isDragging, isHovered);
}

animate(); 