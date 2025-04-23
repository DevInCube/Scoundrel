import * as THREE from 'three';
import { Button } from './Button';
import { Card } from './Card';
import { 
  Suit, 
  CARD_VALUES, 
  SUIT_COLORS 
} from './CardConstants';
import { CardArea } from './CardArea';
import { CardMesh } from './types';
import { Label } from './Label';
import { SeedUtils } from './SeedUtils';
import { CardBack } from './CardBack';
import { Deck } from './Deck';
import { CardActionArea } from './CardActionArea';
import { Debugging } from './Debugging';
import { SeedManager } from './SeedManager';

// Initialize debug mode to true by default
Debugging.getInstance().setDebugMode(false);

// Create seed display
const seedDisplay = new Label({
  position: { top: '5%', left: '50%' },  // Moved higher from 12% to 5%
  style: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    transform: 'translateX(-50%)' // Center the label horizontally
  }
});

// Create health label
let playerHealth = 20;
const healthLabel = new Label({
  position: { top: '40%', left: '25%' },  // Moved up from 45% to 40%
  style: {
    backgroundColor: 'rgba(139, 0, 0, 0.5)',  // Lighter red background
    color: '#FF6B6B',  // Lighter red text
    padding: '12px 24px',  // Increased padding
    borderRadius: '6px',  // Slightly larger border radius
    fontFamily: 'monospace',
    fontSize: '24px',  // Increased font size
    transform: 'translateX(-50%)'
  }
});
healthLabel.setText(`Health: ${playerHealth}`);
healthLabel.show();

// Create game over message
const gameOverLabel = new Label({
  position: { top: '50%', left: '50%' },  // Center of screen
  style: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    color: '#FF0000',  // Red text
    padding: '20px 40px',
    borderRadius: '8px',
    fontFamily: 'monospace',
    fontSize: '32px',
    transform: 'translate(-50%, -50%)'
  }
});
gameOverLabel.setText('Game Over');
gameOverLabel.hide();

// Create room counter label
let roomCount = 0;
const roomCountLabel = new Label({
  position: { top: '48%', left: '25%' },  // Move room label slightly higher
  style: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: '#FFD700',  // Gold color
    padding: '8px 16px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    transform: 'translateX(-50%)'
  }
});
roomCountLabel.setText(`Room: ${roomCount}`);
roomCountLabel.show();

// Create victory label
const victoryLabel = new Label({
  position: { top: '40%', left: '50%' },
  style: {
    backgroundColor: 'rgba(76, 175, 80, 0.9)',  // Green background
    color: 'white',
    padding: '16px 32px',
    borderRadius: '8px',
    fontFamily: 'monospace',
    fontSize: '32px',  // Larger font for victory message
    transform: 'translateX(-50%)'
  }
});
victoryLabel.setText('You win!');
victoryLabel.hide();  // Hide initially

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
const DECK_Y_POSITION = 3; // Move decks up
const DECK_X_OFFSET = 6;
const HAND_AREA_Y = 3; // Move hand area up to align with decks
const HAND_AREA_X = 0;
const HAND_AREA_WIDTH = 8;
const WEAPON_AREA_Y = -3; // Keep weapon area lower
const WEAPON_AREA_X = 0;
const WEAPON_AREA_WIDTH = 8;
const ACTION_AREA_WIDTH = 4; // Increased from 3
const ACTION_AREA_HEIGHT = 1.5; // Increased from 1.2
const ACTION_AREA_Y = 0; // Center between hand and weapon areas
const ACTION_GROUP_1_X = -2; // First action group (left)
const ACTION_GROUP_2_X = 2;  // Second action group (right)

// Click state tracking
let clickedCard: CardMesh | null = null;
let initialClickPosition = new THREE.Vector2();

// Track if decks are being shown
let isShowingDrawDeck = false;
let isShowingDiscardDeck = false;

// Interfaces
interface DragState {
  isDragging: boolean;
  card: CardMesh | null;
  offset: THREE.Vector3;
  sourceArea?: CardArea; // Track which area the card came from
}

// Create card area instances
const handCardArea = new CardArea(scene, 4, HAND_AREA_Y, HAND_AREA_WIDTH, HAND_AREA_X, 'left');
const weaponCardArea = new CardArea(scene, 14, WEAPON_AREA_Y, WEAPON_AREA_WIDTH, WEAPON_AREA_X, 'left'); // Max 14 weapon cards, left-aligned

// Create draw and discard decks
const drawDeck = new Deck(scene, 'Dungeon', { x: -DECK_X_OFFSET, y: DECK_Y_POSITION }); // Further left
const discardDeck = new Deck(scene, 'Discard', { x: DECK_X_OFFSET, y: DECK_Y_POSITION }); // Further right

// Add potion usage tracking
let potionUsedInCurrentRoom = false;

// Add flag for tracking skipped rooms
let previousRoomWasSkipped = false;

// Create action areas - First group (overlapping)
const usePotionArea = new CardActionArea(
    scene,
    new THREE.Vector3(ACTION_GROUP_1_X, ACTION_AREA_Y, 0.1),
    new THREE.Vector2(ACTION_AREA_WIDTH, ACTION_AREA_HEIGHT),
    'Use Potion',
    (card: CardMesh) => card.suit === 'hearts',  // Allow any hearts card
    (card: CardMesh) => {
        // Deselect the card before moving it
        card.isSelected = false;
        card.updateAppearance(false, false);
        handCardArea.deselectAllCards();
        
        // Convert card number to numeric value
        const value = card.number === 'A' ? 1 :
                     card.number === 'J' ? 11 :
                     card.number === 'Q' ? 12 :
                     card.number === 'K' ? 13 :
                     parseInt(card.number);
        
        // Only apply healing if this is the first potion in the room
        if (!potionUsedInCurrentRoom) {
            updatePlayerHealth(value);
            console.log(`Healed for ${value} from first potion in room`);
        } else {
            console.log('Additional potion used but no effect (only first potion works per room)');
        }
        
        // Move card to discard pile
        if (dragState.sourceArea) {
            dragState.sourceArea.removeCard(card);
        }
        discardDeck.addCard(card);
        updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());

        // Mark potion as used for this room but keep the action area visible
        potionUsedInCurrentRoom = true;
        
        // Check if only one card remains in hand area
        const handCards = handCardArea.getCards();
        console.log(`Checking hand cards after potion use: ${handCards.length} cards remaining`);
        if (handCards.length === 1) {
            console.log('Only one card left after using potion, entering new room...');
            enterNewRoom();
        }

        // Check victory condition
        checkVictoryCondition();
    },
    '#4CAF50' // Green for healing
);
// Keep potion area visible by default
usePotionArea.setVisible(false);

// Function to get card numeric value
function getCardValue(card: CardMesh): number {
    // For enemy cards (spades and clubs), Ace is highest (14)
    if ((card.suit === 'spades' || card.suit === 'clubs') && card.number === 'A') {
        return 14;
    }
    // For other cards, use normal values (Ace = 1)
    return card.number === 'A' ? 1 :
           card.number === 'J' ? 11 :
           card.number === 'Q' ? 12 :
           card.number === 'K' ? 13 :
           parseInt(card.number);
}

// Function to update fight with weapon area visibility
function updateFightWithWeaponVisibility(draggedCard?: CardMesh) {
    // Check if there's a weapon equipped
    const hasWeaponEquipped = weaponCardArea.getCards().some(card => card.suit === 'diamonds');
    if (!hasWeaponEquipped) {
        fightWithWeaponArea.setVisible(false);
        return;
    }

    // If no card is being dragged, check if there are any enemies in weapon area
    if (!draggedCard) {
        // Show the area if there are no enemies yet
        const hasEnemies = weaponCardArea.getCards().some(card => card.suit === 'spades' || card.suit === 'clubs');
        fightWithWeaponArea.setVisible(!hasEnemies);
        return;
    }

    // Get the top enemy card in weapon area (if any)
    const enemyCards = weaponCardArea.getCards().filter(card => card.suit === 'spades' || card.suit === 'clubs');
    if (enemyCards.length === 0) {
        // No enemies yet, allow any enemy
        fightWithWeaponArea.setVisible(true);
        return;
    }

    // Get the most recent enemy (last one in the array)
    const topEnemy = enemyCards[enemyCards.length - 1];
    const topEnemyValue = getCardValue(topEnemy);
    const draggedValue = getCardValue(draggedCard);

    // Only show if dragged enemy rank is less than top enemy rank
    console.log(`Comparing dragged enemy (${draggedValue}) with top enemy (${topEnemyValue})`);
    fightWithWeaponArea.setVisible(draggedValue < topEnemyValue);
}

const equipWeaponArea = new CardActionArea(
    scene,
    new THREE.Vector3(ACTION_GROUP_1_X, ACTION_AREA_Y, 0.1),
    new THREE.Vector2(ACTION_AREA_WIDTH, ACTION_AREA_HEIGHT),
    'Equip Weapon',
    (card: CardMesh) => card.suit === 'diamonds',
    (card: CardMesh) => {
        // Deselect the card before moving it
        card.isSelected = false;
        card.updateAppearance(false, false);
        handCardArea.deselectAllCards();
        
        // Move all current weapon cards to discard
        const weaponCards = [...weaponCardArea.getCards()];
        weaponCards.forEach(weaponCard => {
            weaponCard.isSelected = false;
            weaponCard.updateAppearance(false, false);
            weaponCardArea.removeCard(weaponCard);
            discardDeck.addCard(weaponCard);
        });
        
        // Move the dragged card to weapon area
        if (dragState.sourceArea) {
            dragState.sourceArea.removeCard(card);
        }
        weaponCardArea.addCard(card);
        
        // Update counts
        updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
        
        // Update fight with weapon area visibility
        updateFightWithWeaponVisibility();

        // Check if only one card remains in hand area
        console.log('Checking hand cards after equipping weapon...');
        checkSingleCardInRoom();

        // Check victory condition
        checkVictoryCondition();
    },
    '#FFD700' // Yellow for equipment
);

const fightWithWeaponArea = new CardActionArea(
    scene,
    new THREE.Vector3(ACTION_GROUP_1_X, ACTION_AREA_Y, 0.1),
    new THREE.Vector2(ACTION_AREA_WIDTH, ACTION_AREA_HEIGHT),
    'Fight with Weapon',
    (card: CardMesh) => card.suit === 'clubs' || card.suit === 'spades',
    (card: CardMesh) => {
        // Deselect the card before moving it
        card.isSelected = false;
        card.updateAppearance(false, false);
        handCardArea.deselectAllCards();
        
        // Get the weapon card's value
        const weaponCard = weaponCardArea.getCards().find(card => card.suit === 'diamonds');
        if (!weaponCard) {
            console.error('No weapon card found when fighting with weapon');
            return;
        }

        const weaponValue = getCardValue(weaponCard);
        const enemyValue = getCardValue(card);
        
        // Calculate damage as enemy rank minus weapon rank (minimum 0)
        const damage = Math.max(0, enemyValue - weaponValue);
        console.log(`Fighting enemy (${enemyValue}) with weapon (${weaponValue}), taking ${damage} damage`);
        
        // Apply damage to player
        updatePlayerHealth(-damage);
        
        // Move enemy card to weapon area on top of weapon
        if (dragState.sourceArea) {
            dragState.sourceArea.removeCard(card);
        }
        weaponCardArea.addCard(card);
        
        // Update fight with weapon area visibility after fighting
        updateFightWithWeaponVisibility();
        
        // Check if only one card remains
        checkSingleCardInRoom();

        // Check victory condition
        checkVictoryCondition();
    },
    '#FF4444' // Red for combat
);

// Create action areas - Second group
const fightBarehandedArea = new CardActionArea(
    scene,
    new THREE.Vector3(ACTION_GROUP_2_X, ACTION_AREA_Y, 0.1),
    new THREE.Vector2(ACTION_AREA_WIDTH, ACTION_AREA_HEIGHT),
    'Fight Barehanded',
    (card: CardMesh) => card.suit === 'spades' || card.suit === 'clubs',
    (card: CardMesh) => {
        // Deselect the card before moving it
        card.isSelected = false;
        card.updateAppearance(false, false);
        handCardArea.deselectAllCards();
        
        // Convert card number to numeric value for damage calculation
        // For enemy cards (spades and clubs), Ace is highest (14)
        const value = card.number === 'A' ? 14 :
                     card.number === 'J' ? 11 :
                     card.number === 'Q' ? 12 :
                     card.number === 'K' ? 13 :
                     parseInt(card.number);
        
        // Player takes damage equal to the enemy card's value
        updatePlayerHealth(-value);
        
        // Move card to discard pile
        if (dragState.sourceArea) {
            dragState.sourceArea.removeCard(card);
        }
        discardDeck.addCard(card);
        updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
        
        console.log(`Took ${value} damage from barehanded fight!`);
        
        // Check if only one card remains
        checkSingleCardInRoom();

        // Check victory condition
        checkVictoryCondition();
    },
    '#FF4444' // Red for combat
);

// Track button hover state
let hoveredButton: Button | null = null;

// Create buttons array for tracking
const buttons: Button[] = [];

// Update button states
function updateButtonStates() {
  buttons.forEach(button => button.updateState(hoveredButton === button));
}

// Create buttons
const skipRoomButton = new Button('SKIP ROOM', BUTTON_WIDTH, BUTTON_HEIGHT, '#4CAF50', () => {
  // Discard all current cards
  discardAllCards();
  // Enter new room to fill empty slots
  enterNewRoom();
  // Mark that this room was skipped
  previousRoomWasSkipped = true;
  // Update button states to reflect the new previousRoomWasSkipped value
  updateButtonStates();
}, () => !previousRoomWasSkipped); // Only enable if previous room wasn't skipped
skipRoomButton.setPosition(-DECK_X_OFFSET, DECK_Y_POSITION - 4); // Below room label
buttons.push(skipRoomButton);

// Initialize seed manager
SeedManager.initialize(seedDisplay);

// Initialize cards and decks
initializeCards();

// Create randomize seed button
const randomizeButton = new Button('🎲 NEW SEED', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, '#2196F3', () => {
  // Clear all card areas
  handCardArea.clear();
  weaponCardArea.clear();  // Clear weapon area
  drawDeck.clear();
  discardDeck.clear();
  
  // Reset health and hide game over and victory messages
  updatePlayerHealth(20);
  gameOverLabel.hide();
  victoryLabel.hide();
  
  // Reset room counter and potion usage but keep area hidden
  roomCount = 0;
  potionUsedInCurrentRoom = false;
  previousRoomWasSkipped = false;
  
  // Re-enable areas and show all gameplay buttons
  handCardArea.setVisible(true);
  weaponCardArea.setVisible(true);
  usePotionArea.setVisible(false);
  drawDeck.getCardArea().setVisible(false); // Reset draw deck area visibility
  discardDeck.getCardArea().setVisible(false); // Reset discard deck area visibility
  buttons.forEach(button => {
    if (button !== randomizeButton && button !== resetButton) {
      button.visible = Debugging.getInstance().isDebugEnabled() || button === skipRoomButton;
    }
  });
  
  // Generate new seed and re-initialize
  SeedManager.getInstance().generateNewSeed();
  initializeCards();
  
  // Make sure draw deck is properly initialized
  drawDeck.getCardArea().setVisible(false);
  isShowingDrawDeck = false;
  isShowingDiscardDeck = false;
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
});
randomizeButton.setPosition(-2.5, 6);
scene.add(randomizeButton);
buttons.push(randomizeButton);

// Create reset game button
const resetButton = new Button('↺ RESET', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, '#9C27B0', () => {
  // Clear all card areas
  handCardArea.clear();
  weaponCardArea.clear();  // Clear weapon area
  drawDeck.clear();
  discardDeck.clear();
  
  // Reset health and hide game over and victory messages
  updatePlayerHealth(20);
  gameOverLabel.hide();
  victoryLabel.hide();
  
  // Reset room counter and potion usage but keep area hidden
  roomCount = 0;
  potionUsedInCurrentRoom = false;
  previousRoomWasSkipped = false;
  
  // Re-enable areas and show all gameplay buttons
  handCardArea.setVisible(true);
  weaponCardArea.setVisible(true);
  usePotionArea.setVisible(false);
  drawDeck.getCardArea().setVisible(false); // Reset draw deck area visibility
  discardDeck.getCardArea().setVisible(false); // Reset discard deck area visibility
  buttons.forEach(button => {
    if (button !== randomizeButton && button !== resetButton) {
      button.visible = Debugging.getInstance().isDebugEnabled() || button === skipRoomButton;
    }
  });
  
  // Get the current seed from the display and reset it
  const currentSeed = seedDisplay.getText().replace('Seed: ', '');
  SeedManager.getInstance().setSeed(currentSeed);
  
  // Re-initialize with same seed
  initializeCards();
  
  // Make sure draw deck is properly initialized
  drawDeck.getCardArea().setVisible(false);
  isShowingDrawDeck = false;
  isShowingDiscardDeck = false;
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
});
resetButton.setPosition(2.5, 6);
scene.add(resetButton);
buttons.push(resetButton);

// Create discard all debug button
const discardAllButton = new Button('DISCARD ALL', BUTTON_WIDTH/2, BUTTON_HEIGHT/2, '#FF5722', () => {
  // Move all cards from hand and weapon areas to discard
  const handCards = [...handCardArea.getCards()];
  const weaponCards = [...weaponCardArea.getCards()];
  
  // Clear both areas
  handCards.forEach(card => {
    handCardArea.removeCard(card);
    discardDeck.addCard(card);
  });
  
  weaponCards.forEach(card => {
    weaponCardArea.removeCard(card);
    discardDeck.addCard(card);
  });
  
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  updateHandDisplay();
  updateButtonStates();
  
  // Enter new room after discarding
  enterNewRoom();
  
  // Check victory condition
  checkVictoryCondition();
});
discardAllButton.setPosition(DECK_X_OFFSET, DECK_Y_POSITION - 2);
discardAllButton.visible = Debugging.getInstance().isDebugEnabled();
scene.add(discardAllButton);
buttons.push(discardAllButton);

// Add all buttons to scene
buttons.forEach(button => scene.add(button));

// Function to hide all card areas
function hideAllCardAreas() {
  handCardArea.setVisible(true); // Always keep hand area visible
  weaponCardArea.setVisible(true); // Always keep weapon area visible
  drawDeck.hideCards();
  discardDeck.hideCards();
  isShowingDrawDeck = false;
  isShowingDiscardDeck = false;
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount()); // Update highlights
}

// Function to show draw deck cards
function showDrawDeckCards() {
  if (!Debugging.getInstance().isDebugEnabled()) return; // Use Debugging class
  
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
  if (!Debugging.getInstance().isDebugEnabled()) return; // Use Debugging class
  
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

// Function to check victory condition
function checkVictoryCondition() {
  if (drawDeck.getCount() === 0 && handCardArea.getCount() === 0) {
    victoryLabel.show();
  }
}

// Function to enter a new room by filling empty slots with cards from draw deck
function enterNewRoom() {
  console.log('Entering new room...');
  
  // Reset room state
  potionUsedInCurrentRoom = false;
  previousRoomWasSkipped = false;
  roomCount++;
  
  // Update room count label
  roomCountLabel.setText(`Room: ${roomCount}`);
  
  // Draw up to 4 cards
  const cardsNeeded = 4 - handCardArea.getCount();
  for (let i = 0; i < cardsNeeded; i++) {
    if (drawDeck.getCount() > 0) {
      const card = drawDeck.getCards()[drawDeck.getCount() - 1];
      drawDeck.removeCard(card);
      drawCardToHand(card);
    }
  }
  
  // Update UI
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  updateHandDisplay();
  updateButtonStates();
  
  // Check victory condition
  checkVictoryCondition();
}

// Function to check and handle single card in room
function checkSingleCardInRoom() {
  const handCards = handCardArea.getCards();
  console.log(`Checking hand cards: ${handCards.length} cards remaining`);
  if (handCards.length === 1) {
    console.log('Only one card left, entering new room...');
    enterNewRoom();
  }
}

// Function to initialize all cards and decks
function initializeCards() {
  // Create initial cards with specific requirements
  const initialCards: CardMesh[] = [];
  
  // Helper function to create a card
  const createCard = (number: string, suit: Suit) => {
    return new Card(number, suit, CARD_WIDTH, CARD_HEIGHT, false, false, false, false, false, [], false) as unknown as CardMesh;
  };

  // Add all spades
  CARD_VALUES.forEach(number => {
    initialCards.push(createCard(number, 'spades'));
  });

  // Add all clubs
  CARD_VALUES.forEach(number => {
    initialCards.push(createCard(number, 'clubs'));
  });

  // Add only numbered hearts (2-10)
  CARD_VALUES.filter(value => !isNaN(Number(value))).forEach(number => {
    initialCards.push(createCard(number, 'hearts'));
  });

  // Add only numbered diamonds (2-10)
  CARD_VALUES.filter(value => !isNaN(Number(value))).forEach(number => {
    initialCards.push(createCard(number, 'diamonds'));
  });

  // Shuffle the cards using seeded random
  for (let i = initialCards.length - 1; i > 0; i--) {
    const j = Math.floor(SeedUtils.seededRandom() * (i + 1));
    [initialCards[i], initialCards[j]] = [initialCards[j], initialCards[i]];
  }

  // Add all shuffled cards to the draw deck
  initialCards.forEach(card => drawDeck.addCard(card));

  // Show only hand area initially
  hideAllCardAreas();
  drawDeck.getCardArea().setVisible(false);
  handCardArea.setVisible(true);

  // Update initial deck counts
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  
  // Enter first room
  enterNewRoom();
  
  // Initialize fight with weapon area visibility
  updateFightWithWeaponVisibility();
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

// Function to update hand display
function updateHandDisplay() {
  // No longer needed - removed poker hand detection
}

// Function to shuffle cards
function shuffleCards() {
  handCardArea.shuffleCards();
  updateHandDisplay();
  updateButtonStates();
}

// Helper function to check if drawn card should be face down
function shouldDrawFaceDown(): boolean {
    return false;  // No more sticker-based face down logic
}

// Function to draw a card from draw deck to hand area with face down check
function drawCardToHand(card: CardMesh) {
  // Check if hand is full using hand area's built-in limit
  if (handCardArea.getCards().length >= 4) {
    return;
  }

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
  
  console.log(`Discarding ${selectedCards.length} selected cards`);
  
  // Move selected cards directly to discard
  selectedCards.forEach(card => {
    card.isSelected = false;
    card.updateAppearance(false, false);
    handCardArea.deselectAllCards();
    handCardArea.removeCard(card);
    if (card.isFaceDown) {
      card.flipCard(); // Flip the card face up if it was face down
    }
    discardDeck.addCard(card);
  });
  
  // Draw the same number of cards from the draw deck if available and if there's space
  const drawDeckCards = drawDeck.getCards();
  const availableSpace = 4 - handCardArea.getCards().length;
  const cardsToDrawCount = Math.min(selectedCards.length, drawDeckCards.length, availableSpace);
  
  console.log(`Drawing ${cardsToDrawCount} new cards`);
  
  for (let i = 0; i < cardsToDrawCount; i++) {
    const drawnCard = drawDeckCards[drawDeckCards.length - 1];
    drawDeck.removeCard(drawnCard);
    drawCardToHand(drawnCard);
  }
  
  // Update displays
  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  updateHandDisplay();
  updateButtonStates();
  
  // Check if only one card remains
  checkSingleCardInRoom();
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
      
      // Deselect all cards in hand area when starting to drag
      handCardArea.deselectAllCards();
      updateActionAreaVisibility(null);
      
      // Determine source area
      if (handCardArea.getCards().includes(clickedCard)) {
        dragState.sourceArea = handCardArea;
      } else if (weaponCardArea.getCards().includes(clickedCard)) {
        dragState.sourceArea = weaponCardArea;
      }
      updateMouseWorld(event);
      dragState.offset.copy(mouseWorld).sub(clickedCard.position);
      updateCardAppearance(clickedCard, true);
      if (dragState.sourceArea) {
        dragState.sourceArea.setDragState({ isDragging: true, card: clickedCard });
        dragState.sourceArea.updateSlotIndicators();
      }
      // Notify action areas of drag start
      usePotionArea.handleDragStart(clickedCard);
      equipWeaponArea.handleDragStart(clickedCard);
      fightWithWeaponArea.handleDragStart(clickedCard);
      fightBarehandedArea.handleDragStart(clickedCard);
      clickedCard = null; // Reset click state
    }
  }
  
  if (dragState.isDragging && dragState.card) {
    updateMouseWorld(event);
    
    // Apply position with offset, allowing both X and Y movement
    dragState.card.position.x = mouseWorld.x - dragState.offset.x;
    dragState.card.position.y = mouseWorld.y - dragState.offset.y;
    dragState.card.position.z = DRAG_ELEVATION_Z;
    
    // Show/hide potion area based on dragged card
    if (dragState.card.suit === 'hearts' && !potionUsedInCurrentRoom) {
        usePotionArea.setVisible(true);
    } else {
        usePotionArea.setVisible(false);
    }
    
    // Update fight with weapon visibility based on dragged card
    if (dragState.card.suit === 'spades' || dragState.card.suit === 'clubs') {
        updateFightWithWeaponVisibility(dragState.card);
    }
    
    // Update action areas
    usePotionArea.handleDragOver(dragState.card, dragState.card.position);
    equipWeaponArea.handleDragOver(dragState.card, dragState.card.position);
    fightWithWeaponArea.handleDragOver(dragState.card, dragState.card.position);
    fightBarehandedArea.handleDragOver(dragState.card, dragState.card.position);
    
    // Update slot indicators for visual feedback only, without reordering
    if (dragState.sourceArea === handCardArea) {
        handCardArea.updateSlotIndicators();
    } else if (dragState.sourceArea === weaponCardArea) {
        weaponCardArea.updateSlotIndicators();
    }
  }
  
  updateMouseWorld(event);
  raycaster.setFromCamera(mouse, camera);
  
  // Clear hover states and update for each card area
  handCardArea.clearHoverState();
  weaponCardArea.clearHoverState();
  drawDeck.getCardArea().clearHoverState();
  discardDeck.getCardArea().clearHoverState();

  // Track if any card is being hovered
  let hoveredCard: CardMesh | null = null;

  // Check each card area for hover
  if (handCardArea.isAreaVisible()) {
    hoveredCard = handCardArea.handleMouseMove(raycaster);
  }
  if (weaponCardArea.isAreaVisible()) {
    const weaponHovered = weaponCardArea.handleMouseMove(raycaster);
    if (weaponHovered) hoveredCard = weaponHovered;
  }
  if (drawDeck.getCardArea().isAreaVisible()) {
    const drawHovered = drawDeck.getCardArea().handleMouseMove(raycaster);
    if (drawHovered) hoveredCard = drawHovered;
  }
  if (discardDeck.getCardArea().isAreaVisible()) {
    const discardHovered = discardDeck.getCardArea().handleMouseMove(raycaster);
    if (discardHovered) hoveredCard = discardHovered;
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

  // Check action area hover
  if (usePotionArea.visible) {
    usePotionArea.handleHover(mouseWorld);
  }
  if (equipWeaponArea.visible) {
    equipWeaponArea.handleHover(mouseWorld);
  }
  if (fightWithWeaponArea.visible) {
    fightWithWeaponArea.handleHover(mouseWorld);
  }
  if (fightBarehandedArea.visible) {
    fightBarehandedArea.handleHover(mouseWorld);
  }
});

// Update mousedown handler
window.addEventListener('mousedown', (event) => {
  if (event.button === 0) { // Left click
    updateMouseWorld(event);
    raycaster.setFromCamera(mouse, camera);
    
    // Get the currently selected card from hand area
    const selectedCards = handCardArea.getSelectedCards();
    if (selectedCards.length > 0) {
      const selectedCard = selectedCards[selectedCards.length - 1];
      
      // Set dragState.sourceArea for action callbacks
      dragState.sourceArea = handCardArea;
      
      // Check action area clicks
      if (usePotionArea.visible && usePotionArea.isOverArea(mouseWorld) && usePotionArea.canPerformAction(selectedCard)) {
        usePotionArea.performAction(selectedCard);
        dragState.sourceArea = undefined;
        const remainingSelected = handCardArea.getSelectedCards();
        if (remainingSelected.length > 0) {
          checkActionAreas(remainingSelected[remainingSelected.length - 1]);
        } else {
          hideAllActionAreas();
        }
        return;
      }
      
      if (equipWeaponArea.visible && equipWeaponArea.isOverArea(mouseWorld) && equipWeaponArea.canPerformAction(selectedCard)) {
        equipWeaponArea.performAction(selectedCard);
        dragState.sourceArea = undefined;
        const remainingSelected = handCardArea.getSelectedCards();
        if (remainingSelected.length > 0) {
          checkActionAreas(remainingSelected[remainingSelected.length - 1]);
        } else {
          hideAllActionAreas();
        }
        return;
      }
      
      if (fightWithWeaponArea.visible && fightWithWeaponArea.isOverArea(mouseWorld) && fightWithWeaponArea.canPerformAction(selectedCard)) {
        fightWithWeaponArea.performAction(selectedCard);
        dragState.sourceArea = undefined;
        const remainingSelected = handCardArea.getSelectedCards();
        if (remainingSelected.length > 0) {
          checkActionAreas(remainingSelected[remainingSelected.length - 1]);
        } else {
          hideAllActionAreas();
        }
        return;
      }
      
      if (fightBarehandedArea.visible && fightBarehandedArea.isOverArea(mouseWorld) && fightBarehandedArea.canPerformAction(selectedCard)) {
        fightBarehandedArea.performAction(selectedCard);
        dragState.sourceArea = undefined;
        const remainingSelected = handCardArea.getSelectedCards();
        if (remainingSelected.length > 0) {
          checkActionAreas(remainingSelected[remainingSelected.length - 1]);
        } else {
          hideAllActionAreas();
        }
        return;
      }
      
      dragState.sourceArea = undefined;
    }
    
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

window.addEventListener('mouseup', (event) => {
  // Hide all deck cards
  hideAllDeckCards();

  if (dragState.isDragging && dragState.card) {
    updateMouseWorld(event);
    
    // Check if card was dropped on an action area
    if (usePotionArea.handleDrop(dragState.card, dragState.card.position) ||
        equipWeaponArea.handleDrop(dragState.card, dragState.card.position) ||
        fightWithWeaponArea.handleDrop(dragState.card, dragState.card.position) ||
        fightBarehandedArea.handleDrop(dragState.card, dragState.card.position)) {
      // Action area handled the drop
      updateFightWithWeaponVisibility(); // Reset visibility after drop
      console.log('Card dropped on action area, checking hand size...');
      checkSingleCardInRoom();
      
      // Recheck action areas for remaining selected cards
      const selectedCards = handCardArea.getSelectedCards();
      if (selectedCards.length > 0) {
        checkActionAreas(selectedCards[selectedCards.length - 1]);
      } else {
        hideAllActionAreas();
      }
    } else {
      // Return card to its original position
      const card = dragState.card;
      if (dragState.sourceArea === handCardArea) {
        card.position.x = handCardArea.getSlots()[card.originalIndex].x;
        card.position.y = card.initialY;
      } else if (dragState.sourceArea === weaponCardArea) {
        card.position.x = weaponCardArea.getSlots()[card.originalIndex].x;
        card.position.y = WEAPON_AREA_Y;
      }
      card.position.z = 0;
      card.rotation.z = 0;
      updateCardAppearance(card);
    }
    
    // Reset drag state
    dragState.isDragging = false;
    dragState.card = null;
    dragState.offset.set(0, 0, 0);
    dragState.sourceArea = undefined;
    handCardArea.clearDragState();
    weaponCardArea.clearDragState();
    handCardArea.updateSlotIndicators();
    
    // Notify action areas of drag end
    usePotionArea.handleDragEnd();
    equipWeaponArea.handleDragEnd();
    fightWithWeaponArea.handleDragEnd();
    fightBarehandedArea.handleDragEnd();
  } else if (clickedCard) {
    // If we have a clicked card but weren't dragging, handle selection
    const dx = event.clientX - initialClickPosition.x;
    const dy = event.clientY - initialClickPosition.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const worldDistance = distance * (viewSize / window.innerHeight);
    
    // Only handle selection if the mouse hasn't moved much
    if (worldDistance < DRAG_THRESHOLD) {
      const isShiftKey = event.shiftKey;
      
      // If the clicked card is already selected, just deselect it
      if (clickedCard.isSelected) {
        clickedCard.isSelected = false;
        clickedCard.updateAppearance(false, false);
        
        // After deselecting, check if there are other selected cards
        const selectedCards = handCardArea.getSelectedCards();
        if (selectedCards.length > 0) {
          // Get the most recently selected card
          const lastSelectedCard = selectedCards[selectedCards.length - 1];
          // Check action areas for the last selected card
          checkActionAreas(lastSelectedCard);
        } else {
          // No cards selected, hide all action areas
          hideAllActionAreas();
        }
      } else {
        // Deselect all other cards if shift key is not pressed
        if (!isShiftKey) {
          handCardArea.deselectAllCards();
        }
        
        // Select the clicked card
        clickedCard.isSelected = true;
        clickedCard.updateAppearance(false, false);
        
        // Check action areas for the newly selected card
        checkActionAreas(clickedCard);
      }
    }
    clickedCard = null;
  }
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
  const isNegative = false;
  const isFoiled = false;
  const isCorrupted = false;
  const isCharged = false;
  const activeEffects: ('negative' | 'foiled' | 'corrupted' | 'charged')[] = [];
  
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

// Function to discard all cards
function discardAllCards() {
  const cardsToMove = [...handCardArea.getCards()];
  const numberOfCardsToMove = cardsToMove.length;

  console.log(`Moving all ${numberOfCardsToMove} cards to ${previousRoomWasSkipped ? 'discard pile' : 'bottom of draw deck'}`);

  // First, move all cards from hand to appropriate destination
  cardsToMove.forEach(card => {
    handCardArea.removeCard(card);
    card.position.z = 1;
    if (previousRoomWasSkipped) {
      // If previous room was skipped, discard the cards
      discardDeck.addCard(card);
    } else {
      // If skipping first time, move cards to bottom of draw deck
      drawDeck.addCardToBottom(card);
    }
  });

  // Draw new cards from the top of the draw deck
  const cardsNeeded = 4; // Always try to draw back up to 4 cards
  for (let i = 0; i < cardsNeeded; i++) {
    const topCard = drawDeck.getCards().pop(); // Get top card
    if (topCard) {
      drawDeck.removeCard(topCard);
      drawCardToHand(topCard);
    }
  }

  updateDeckCounts(drawDeck.getCount(), discardDeck.getCount());
  updateHandDisplay();
  updateFightWithWeaponVisibility();
  hideAllActionAreas(); // Hide all action areas after skipping room
  
  // Check if only one card remains
  checkSingleCardInRoom();
  
  // Check victory condition
  checkVictoryCondition();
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

// Function to update player health with limits
function updatePlayerHealth(change: number) {
  const newHealth = Math.min(20, Math.max(0, playerHealth + change));
  playerHealth = newHealth;
  healthLabel.setText(`Health: ${playerHealth}`);
  
  if (playerHealth === 0) {
    gameOverLabel.show();
    // Disable all interactions when game is over
    handCardArea.setVisible(false);
    weaponCardArea.setVisible(false);
    drawDeck.getCardArea().setVisible(false);
    discardDeck.getCardArea().setVisible(false);
    
    // Hide gameplay buttons but keep New Seed and Reset buttons
    buttons.forEach(button => {
      if (button !== randomizeButton && button !== resetButton) {
        button.visible = false;
      }
    });
  }
}

// Function to update action area visibility based on a card
export function updateActionAreaVisibility(selectedCard: CardMesh | null) {
  // Hide all action areas by default
  fightWithWeaponArea.setVisible(false);
  equipWeaponArea.setVisible(false);
  usePotionArea.setVisible(false);
  fightBarehandedArea.setVisible(false);

  if (!selectedCard) return;

  // Show relevant action areas based on card type and location
  if (selectedCard.suit === 'diamonds') {
    const isInWeaponArea = weaponCardArea.getCards().includes(selectedCard);
    const isInHandArea = handCardArea.getCards().includes(selectedCard);

    if (isInWeaponArea) {
      // Weapon is equipped, show discard option
      usePotionArea.setVisible(true);
    } else if (isInHandArea) {
      // Weapon is in hand, show equip option
      equipWeaponArea.setVisible(true);
    }
  }

  // Show fight option if there's an equipped weapon
  const hasEquippedWeapon = weaponCardArea.getCards().some(card => card.suit === 'diamonds');
  const isInHandArea = handCardArea.getCards().includes(selectedCard);
  if (hasEquippedWeapon && isInHandArea) {
    fightWithWeaponArea.setVisible(true);
  }
}

// Function to hide all action areas
function hideAllActionAreas() {
  usePotionArea.setVisible(false);
  equipWeaponArea.setVisible(false);
  fightWithWeaponArea.setVisible(false);
  fightBarehandedArea.setVisible(false);
}

// Function to check and update action areas for a card
function checkActionAreas(card: CardMesh) {
  const isInHandArea = handCardArea.getCards().includes(card);
  
  // Hide all action areas first
  hideAllActionAreas();
  
  // Check potion condition - allow any hearts card
  if (card.suit === 'hearts') {
    usePotionArea.setVisible(true);
  }
  
  // Check weapon equip condition
  if (card.suit === 'diamonds' && isInHandArea) {
    equipWeaponArea.setVisible(true);
  }
  
  // Check fight with weapon condition
  if ((card.suit === 'spades' || card.suit === 'clubs') && isInHandArea) {
    const hasWeaponEquipped = weaponCardArea.getCards().some(card => card.suit === 'diamonds');
    if (hasWeaponEquipped) {
      // Check if there are any enemies in weapon area
      const enemyCards = weaponCardArea.getCards().filter(card => 
        card.suit === 'spades' || card.suit === 'clubs'
      );
      
      if (enemyCards.length === 0) {
        // No enemies yet, allow any enemy
        fightWithWeaponArea.setVisible(true);
      } else {
        // Get the most recent enemy
        const topEnemy = enemyCards[enemyCards.length - 1];
        const topEnemyValue = getCardValue(topEnemy);
        const selectedValue = getCardValue(card);
        
        // Only show if selected enemy rank is less than top enemy rank
        if (selectedValue < topEnemyValue) {
          fightWithWeaponArea.setVisible(true);
        }
      }
    }
  }
  
  // Check fight barehanded condition
  if ((card.suit === 'spades' || card.suit === 'clubs') && isInHandArea) {
    fightBarehandedArea.setVisible(true);
  }
}

// Function to toggle debug mode
function toggleDebugMode() {
  Debugging.getInstance().toggleDebugMode();
  console.log('Debug mode:', Debugging.getInstance().isDebugEnabled() ? 'enabled' : 'disabled');
  
  // Update debug button visibility
  discardAllButton.visible = Debugging.getInstance().isDebugEnabled();
  
  // Hide deck previews when disabling debug mode
  if (!Debugging.getInstance().isDebugEnabled()) {
    hideAllCardAreas();
  }
}

// Add debug mode toggle with Ctrl+D
window.addEventListener('keydown', (event) => {
  if (event.ctrlKey && event.key === 'd') {
    event.preventDefault();
    toggleDebugMode();
  }
});

animate(); 