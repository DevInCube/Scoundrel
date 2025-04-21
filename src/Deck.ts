import * as THREE from 'three';
import { CardArea } from './CardArea';
import { CardBack } from './CardBack';
import { CardMesh } from './types';
import { Label } from './Label';
import { Button } from './Button';
import { Card } from './Card';

export type DeckVariant = 'normal' | 'small';

export class Deck {
    private name: string;
    private cardArea: CardArea;
    private deckMesh: THREE.Mesh;
    private isShowingCards: boolean = false;
    private variant: DeckVariant;
    private nameLabel: Label | null = null;
    private debugButton: Button | null = null;

    constructor(
        scene: THREE.Scene,
        name: string,
        position: { x: number; y: number },
        width: number = 2,
        height: number = 3,
        variant: DeckVariant = 'normal'
    ) {
        this.name = name;
        this.variant = variant;
        
        // Create card area for storing cards
        this.cardArea = new CardArea(scene, 100, -2.5, 15);
        this.cardArea.setVisible(false);

        // Create deck mesh with appropriate size based on variant
        const meshWidth = variant === 'small' ? width * 0.5 : width;
        const meshHeight = variant === 'small' ? height * 0.5 : height;
        const deckGeometry = new THREE.PlaneGeometry(meshWidth, meshHeight);
        this.deckMesh = new THREE.Mesh(deckGeometry, this.createDeckMaterial(0, false));
        this.deckMesh.position.set(position.x, position.y, 0.1);
        scene.add(this.deckMesh);

        // Create name label and debug button for small variant
        if (variant === 'small') {
            this.nameLabel = new Label({
                position: { top: '0', left: '0' },
                style: {
                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                    color: 'white',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    transform: 'translate(-50%, -100%)'
                }
            });
            this.nameLabel.setText(name);
            this.nameLabel.show();
            
            // Create debug button
            this.debugButton = new Button('DebugSwap', width * 0.8, height * 0.2, '#FF5722', () => {
                this.copyCardsToHand();
            });
            this.debugButton.setPosition(position.x, position.y - meshHeight * 0.7);
            scene.add(this.debugButton);
            
            // Position label above the deck
            this.updateLabelPosition();
        }
    }

    private updateLabelPosition(): void {
        if (this.variant === 'small' && this.nameLabel) {
            const geometry = this.deckMesh.geometry as THREE.PlaneGeometry;
            const height = geometry.parameters.height;
            const worldPos = new THREE.Vector3(
                this.deckMesh.position.x,
                this.deckMesh.position.y + height * 0.6, // Position label just above the deck
                0.1
            );
            const camera = this.deckMesh.parent?.getObjectByName('camera') as THREE.Camera;
            if (camera) {
                const screenPos = worldPos.project(camera);
                const x = (screenPos.x + 1) * window.innerWidth / 2;
                const y = (-screenPos.y + 1) * window.innerHeight / 2;
                
                // Update existing label position instead of creating a new one
                this.nameLabel.setPosition({
                    top: `${y}px`,
                    left: `${x}px`
                });
            }
        }
    }

    private copyCardsToHand(): void {
        const handCardArea = (document.querySelector('.hand-card-area') as any)?.cardArea;
        if (handCardArea) {
            const cards = [...this.getCards()];
            cards.forEach(card => {
                // Create a copy of the card with no special states
                const cardCopy = new Card(
                    card.number,
                    card.suit,
                    2, // Use standard card width
                    3, // Use standard card height
                    false, // Always face up
                    false, // No negative state
                    false, // No foiled state
                    false, // No corrupted state
                    false, // No charged state
                    [], // No effects
                    false // Not disabled
                ) as unknown as CardMesh;
                handCardArea.addCard(cardCopy);
            });
        }
    }

    public updatePosition(x: number, y: number): void {
        this.deckMesh.position.set(x, y, 0.1);
        if (this.debugButton) {
            const geometry = this.deckMesh.geometry as THREE.PlaneGeometry;
            const meshHeight = geometry.parameters.height;
            this.debugButton.setPosition(x, y - meshHeight * 0.7);
        }
        this.updateLabelPosition();
    }

    public dispose(): void {
        if (this.variant === 'small') {
            if (this.nameLabel) {
                this.nameLabel.hide();
                this.nameLabel.remove();
                this.nameLabel = null;
            }
            if (this.debugButton) {
                const scene = this.deckMesh.parent;
                if (scene) {
                    scene.remove(this.debugButton);
                }
                this.debugButton = null;
            }
        }
    }

    public addCard(card: CardMesh): void {
        // For Zodiac deck variant, make cards face up when added
        if (this.variant === 'small' && card.suit === 'zodiac') {
            card.isFaceDown = false;
        }
        this.cardArea.addCard(card);
        this.updateDeckMaterial();
    }

    public addCardToBottom(card: CardMesh): void {
        // For Zodiac deck variant, make cards face up when added
        if (this.variant === 'small' && card.suit === 'zodiac') {
            card.isFaceDown = false;
        }
        // Get current cards
        const currentCards = [...this.cardArea.getCards()];
        // Remove all cards
        currentCards.forEach(c => this.cardArea.removeCard(c));
        // Add new card first (it will be at the bottom)
        this.cardArea.addCard(card);
        // Add all other cards back
        currentCards.forEach(c => this.cardArea.addCard(c));
        this.updateDeckMaterial();
    }

    public removeCard(card: CardMesh): void {
        this.cardArea.removeCard(card);
        this.updateDeckMaterial();
    }

    public getCards(): CardMesh[] {
        return this.cardArea.getCards();
    }

    public getCount(): number {
        return this.cardArea.getCount();
    }

    public toggleShowCards(): void {
        this.isShowingCards = !this.isShowingCards;
        this.cardArea.setVisible(this.isShowingCards);
        this.updateDeckMaterial();
    }

    public hideCards(): void {
        this.isShowingCards = false;
        this.cardArea.setVisible(false);
        this.updateDeckMaterial();
    }

    public clear(): void {
        this.cardArea.clear();
        this.updateDeckMaterial();
    }

    public updateDeckMaterial(): void {
        const material = this.createDeckMaterial(this.getCount(), this.isShowingCards);
        this.deckMesh.material = material;
    }

    private createDeckMaterial(cardCount: number, isHighlighted: boolean): THREE.MeshBasicMaterial {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 384;
        const context = canvas.getContext('2d')!;

        // Clear canvas
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Draw deck background with highlight if active
        context.fillStyle = isHighlighted ? '#4CAF50' : '#2E7D32';
        context.strokeStyle = isHighlighted ? '#81C784' : '#1B5E20';
        context.lineWidth = 6;

        if (this.variant === 'small') {
            // Draw rectangular background for small variant
            context.beginPath();
            context.rect(0, 0, canvas.width, canvas.height); // Use full height for rectangular shape
            context.fill();
            context.stroke();

            // Draw card back pattern in center if there are cards
            if (cardCount > 0) {
                const cards = this.getCards();
                const topCard = cards[cardCount - 1];
                if (topCard) {
                    const isArcana = topCard.suit === 'arcana';
                    const isZodiac = topCard.suit === 'zodiac';
                    const isPack = topCard.suit === 'pack';
                    const cardBackMaterial = CardBack.getMaterial('default', isArcana, isZodiac, isPack) as THREE.MeshBasicMaterial;
                    const cardBackTexture = cardBackMaterial.map;
                    
                    if (cardBackTexture) {
                        const tempCanvas = document.createElement('canvas');
                        tempCanvas.width = canvas.width;
                        tempCanvas.height = canvas.height;
                        const tempContext = tempCanvas.getContext('2d')!;
                        
                        // Draw the full card back
                        const image = cardBackTexture.image;
                        tempContext.globalAlpha = 0.7; // Make card slightly transparent to blend with background
                        tempContext.drawImage(
                            image,
                            0, 0,
                            canvas.width, canvas.height
                        );
                        context.drawImage(tempCanvas, 0, 0);
                    }
                }
            }

            // Draw card count with background for better visibility
            context.font = 'bold 96px Arial';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            
            // Draw count background
            const countText = cardCount.toString();
            const textMetrics = context.measureText(countText);
            const padding = 20;
            const bgWidth = textMetrics.width + padding * 2;
            const bgHeight = 100 + padding * 2;
            
            context.fillStyle = 'rgba(0, 0, 0, 0.7)';
            context.beginPath();
            context.roundRect(
                (canvas.width - bgWidth) / 2,
                (canvas.height - bgHeight) / 2,
                bgWidth,
                bgHeight,
                10
            );
            context.fill();
            
            // Draw count text with thick outline
            context.strokeStyle = 'black';
            context.lineWidth = 8;
            context.strokeText(countText, canvas.width / 2, canvas.height / 2);
            context.fillStyle = 'white';
            context.fillText(countText, canvas.width / 2, canvas.height / 2);
        } else {
            // Original deck appearance code
            const cornerRadius = 20;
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

            // Draw card back pattern if there are cards
            if (cardCount > 0) {
                const cards = this.getCards();
                const topCard = cards[cardCount - 1];
                if (topCard) {
                    const isArcana = topCard.suit === 'arcana';
                    const isZodiac = topCard.suit === 'zodiac';
                    const isPack = topCard.suit === 'pack';
                    const cardBackMaterial = CardBack.getMaterial('default', isArcana, isZodiac, isPack) as THREE.MeshBasicMaterial;
                    const cardBackTexture = cardBackMaterial.map;
                    
                    if (cardBackTexture) {
                        const tempCanvas = document.createElement('canvas');
                        tempCanvas.width = canvas.width;
                        tempCanvas.height = canvas.height;
                        const tempContext = tempCanvas.getContext('2d')!;
                        
                        const image = cardBackTexture.image;
                        tempContext.drawImage(image, 0, 0, canvas.width, canvas.height);
                        context.drawImage(tempCanvas, 0, 0);
                    }
                }
            }

            // Draw deck name
            context.font = 'bold 24px Arial';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.strokeStyle = 'black';
            context.lineWidth = 8;
            context.strokeText(this.name, canvas.width / 2, 140);
            context.fillStyle = 'white';
            context.fillText(this.name, canvas.width / 2, 140);

            // Draw card count
            context.font = 'bold 48px Arial';
            context.strokeStyle = 'black';
            context.lineWidth = 8;
            context.strokeText(cardCount.toString(), canvas.width / 2, canvas.height / 2 + 30);
            context.fillStyle = 'white';
            context.fillText(cardCount.toString(), canvas.width / 2, canvas.height / 2 + 30);
        }

        return new THREE.MeshBasicMaterial({
            map: new THREE.CanvasTexture(canvas),
            transparent: true
        });
    }

    public getMesh(): THREE.Mesh {
        return this.deckMesh;
    }

    public getCardArea(): CardArea {
        return this.cardArea;
    }

    public getName(): string {
        return this.name;
    }

    // Add method to update card area
    public updateCardArea(newCardArea: CardArea): void {
        // Transfer all cards from old area to new area
        const cards = [...this.cardArea.getCards()];
        this.cardArea.clear();
        this.cardArea = newCardArea;
        cards.forEach(card => this.cardArea.addCard(card));
        this.cardArea.setVisible(this.isShowingCards);
    }
} 