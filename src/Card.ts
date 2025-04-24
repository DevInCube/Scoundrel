import * as THREE from 'three';
import { Suit, SUIT_COLORS } from './CardConstants';
import { CardBack } from './CardBack';
import { SeedUtils } from './SeedUtils';

export class Card extends THREE.Mesh {
  public isSelected: boolean = false;
  public initialY: number = 0;
  public initialX: number = 0;
  public originalIndex: number = 0;
  public number: string;
  public suit: Suit;
  public isFaceDown: boolean = false;
  public isDisabled: boolean = false;
  public cardId: number;
  public stickers: Array<{ type: string }> = [];
  public isNegative: boolean = false;
  public isFoiled: boolean = false;
  public isCorrupted: boolean = false;
  public isCharged: boolean = false;
  private static materialCache = new Map<string, THREE.Material>();
  private initialMaterial: THREE.Material;
  private static clock = new THREE.Clock();
  private isHovered: boolean = false;
  private isDragging: boolean = false;
  private floatStartTime: number = 0;
  private static readonly FLOAT_SPEED = 0.8;
  private static readonly FLOAT_AMPLITUDE = 5 * Math.PI / 180;
  private static readonly BASE_HOVER_TILT = 5 * Math.PI / 180;

  constructor(
    number: string,
    suit: Suit,
    width: number,
    height: number,
    isFaceDown: boolean = false,
    isNegative: boolean = false,
    isFoiled: boolean = false,
    isCorrupted: boolean = false,
    isCharged: boolean = false,
    stickers: Array<{ type: string }> = [],
    isDisabled: boolean = false
  ) {
    const geometry = new THREE.PlaneGeometry(width, height);
    const material = Card.getMaterial(number, false, false, suit, isFaceDown, isDisabled);
    
    super(geometry, material);
    
    this.cardId = Math.floor(SeedUtils.seededRandom() * 1000);
    
    this.initialMaterial = material;
    this.isFaceDown = isFaceDown;
    this.isDisabled = isDisabled;
    this.number = number;
    this.suit = suit;
    this.isNegative = isNegative;
    this.isFoiled = isFoiled;
    this.isCorrupted = isCorrupted;
    this.isCharged = isCharged;
    this.stickers = stickers;

    this.updateAppearance();
  }

  public static isFaceCard(number: string): boolean {
    return ['K', 'Q', 'J'].includes(number);
  }

  private static getMaterial(
    number: string, 
    isSelected: boolean, 
    isDragging: boolean, 
    suit: Suit, 
    isFaceDown: boolean,
    isDisabled: boolean = false
  ): THREE.Material {
    if (isFaceDown) {
      return CardBack.getMaterial('default');
    }

    const key = `${number}-${suit}-${isSelected}-${isDragging}-${isFaceDown}-${isDisabled}`;
    let material = Card.materialCache.get(key);
    
    if (!material) {
      material = Card.createMaterial(number, isSelected, isDragging, suit, isFaceDown, isDisabled);
      Card.materialCache.set(key, material);
    }
    
    return material;
  }

  private static createMaterial(
    number: string, 
    isSelected: boolean, 
    isDragging: boolean = false, 
    suit: Suit, 
    isFaceDown: boolean,
    isDisabled: boolean = false
  ): THREE.Material {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const context = canvas.getContext('2d')!;

    // Clear canvas with transparency
    context.clearRect(0, 0, canvas.width, canvas.height);

    // Draw card background
    context.fillStyle = 'white';

    // Draw rounded rectangle for card background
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

    // Draw border with rounded corners
    context.strokeStyle = 'black';
    context.lineWidth = 6;
    context.stroke();

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const size = 50;
    
    context.fillStyle = SUIT_COLORS[suit];

    // Draw center symbol - empty rectangle for face cards, suit symbol for others
    if (Card.isFaceCard(number)) {
        // Draw empty rectangle for face cards
        const padding = 50;
        const rectWidth = canvas.width - (padding * 2);
        const rectHeight = canvas.height - (padding * 2);
        context.strokeStyle = SUIT_COLORS[suit];
        context.lineWidth = 6;
        context.strokeRect(
            padding,
            padding,
            rectWidth,
            rectHeight
        );

        // Draw suit symbol inside rectangle
        const largeSize = size * 2;
        Card.drawSuitSymbol(context, suit, centerX, centerY, largeSize);
        context.fill();

        // Draw large white rank text with black outline
        context.font = 'bold 100px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        // Draw text outline
        context.strokeStyle = 'black';
        context.lineWidth = 8;
        context.strokeText(number, centerX, centerY);
        
        // Draw white text
        context.fillStyle = 'white';
        context.fillText(number, centerX, centerY);
    } else {
        // Draw larger suit symbol for number cards
        const largeSize = size * 2;
        Card.drawSuitSymbol(context, suit, centerX, centerY, largeSize);
        context.fill();

        // Draw large white rank text with black outline
        context.font = 'bold 100px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        // Draw text outline
        context.strokeStyle = 'black';
        context.lineWidth = 8;
        context.strokeText(number, centerX, centerY);
        
        // Draw white text
        context.fillStyle = 'white';
        context.fillText(number, centerX, centerY);
    }

    // Draw small symbols and numbers in corners
    context.fillStyle = SUIT_COLORS[suit];
    Card.drawSmallSymbol(context, 25, 65, size / 4, suit);
    context.fill();

    context.font = 'bold 40px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = SUIT_COLORS[suit];
    
    // Top number
    context.fillText(number, 25, 35);

    // Bottom number and symbol (180 degree rotation)
    context.save();
    context.translate(canvas.width - 25, canvas.height - 35);
    context.rotate(Math.PI);
    context.fillText(number, 0, 0);
    Card.drawSmallSymbol(context, 0, 25, size / 4, suit);
    context.fill();
    context.restore();

    // Create texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    
    // Create basic material with texture
    const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
        depthTest: false
    });

    return material;
  }

  public static drawSuitSymbol(context: CanvasRenderingContext2D, suit: Suit, centerX: number, centerY: number, size: number) {
    switch (suit) {
        case 'diamonds':
            Card.drawDiamond(context, centerX, centerY, size);
            break;
        case 'hearts':
            Card.drawHeart(context, centerX, centerY, size);
            break;
        case 'clubs':
            Card.drawClub(context, centerX, centerY, size);
            break;
        case 'spades':
            Card.drawSpade(context, centerX, centerY, size);
            break;
    }
  }

  private static drawSmallSymbol(context: CanvasRenderingContext2D, x: number, y: number, symbolSize: number, suit: Suit) {
    Card.drawSuitSymbol(context, suit, x, y, symbolSize);
  }

  private static drawDiamond(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number) {
    context.beginPath();
    context.moveTo(centerX, centerY - size);
    context.lineTo(centerX + size, centerY);
    context.lineTo(centerX, centerY + size);
    context.lineTo(centerX - size, centerY);
    context.closePath();
  }

  private static drawHeart(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number) {
    context.beginPath();
    context.moveTo(centerX, centerY + size * 1);
    context.bezierCurveTo(
      centerX - size * 1.2, centerY - size * 0.4,
      centerX - size * 1.0, centerY - size * 1.2,
      centerX, centerY - size * 0.7
    );
    context.bezierCurveTo(
      centerX + size * 1.0, centerY - size * 1.2,
      centerX + size * 1.2, centerY - size * 0.4,
      centerX, centerY + size * 1
    );
    context.closePath();
  }

  private static drawClub(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number) {
    const circleRadius = size * 0.5;
    const stemWidth = size * 0.4;
    const stemHeight = size * 1;

    // Draw three circles
    function drawCircle(x: number, y: number, radius: number) {
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.closePath();
      context.fill();
    }

    drawCircle(centerX, centerY - size * 0.6, circleRadius);
    drawCircle(centerX - size * 0.6, centerY + size * 0.1, circleRadius);
    drawCircle(centerX + size * 0.6, centerY + size * 0.1, circleRadius);

    // Draw stem
    context.beginPath();
    context.moveTo(centerX - stemWidth / 2, centerY - size * 0.3);
    context.lineTo(centerX + stemWidth / 2, centerY - size * 0.3);
    context.lineTo(centerX + stemWidth / 3, centerY + stemHeight);
    context.lineTo(centerX - stemWidth / 3, centerY + stemHeight);
    context.closePath();
    context.fill();

    // Draw connecting triangle
    context.beginPath();
    context.moveTo(centerX - size * 0.15, centerY + size * 0.1);
    context.lineTo(centerX + size * 0.15, centerY + size * 0.1);
    context.lineTo(centerX, centerY + size * 0.3);
    context.closePath();
    context.fill();
  }

  private static drawSpade(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number) {
    context.beginPath();
    context.moveTo(centerX, centerY - size * 1);
    context.bezierCurveTo(
      centerX - size * 1, centerY - size * 0.2,
      centerX - size * 1, centerY + size * 0.3,
      centerX, centerY + size * 0.7
    );
    context.bezierCurveTo(
      centerX + size * 1, centerY + size * 0.3,
      centerX + size * 1, centerY - size * 0.2,
      centerX, centerY - size * 1
    );
    context.closePath();
    context.fill();

    // Draw stem
    context.beginPath();
    context.moveTo(centerX - size * 0.2, centerY + size * 0.4);
    context.lineTo(centerX + size * 0.2, centerY + size * 0.4);
    context.lineTo(centerX + size * 0.1, centerY + size * 1.0);
    context.lineTo(centerX - size * 0.1, centerY + size * 1.0);
    context.closePath();
    context.fill();
  }

  private static drawCircle(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number) {
    context.beginPath();
    context.arc(centerX, centerY, size * 0.8, 0, Math.PI * 2);
    context.closePath();
  }

  public updateAppearance(isDragging: boolean = false, isHovered: boolean = false): void {
    // Update material to ensure state is current
    const newMaterial = Card.getMaterial(
      this.number,
      this.isSelected,
      isDragging,
      this.suit,
      this.isFaceDown,
      this.isDisabled
    );

    // Only update material if it's different
    if (this.material !== newMaterial) {
      this.material = newMaterial;
    }

    // Update hover and drag states
    this.isHovered = isHovered;
    this.isDragging = isDragging;

    // Y position: move up by 10% of height when selected
    this.position.y = this.initialY + (this.isSelected ? 0.3 : 0);

    // When dragging:
    // 1. Move card to front with high z-position
    // 2. Set high renderOrder to ensure it renders on top
    // 3. Disable depth testing to always render on top
    if (isDragging) {
        this.position.z = 10;
        this.renderOrder = 1000;
        if (this.material instanceof THREE.Material) {
            this.material.depthTest = false;
        } else if (Array.isArray(this.material)) {
            (this.material as THREE.Material[]).forEach((m: THREE.Material) => m.depthTest = false);
        }
    } else {
        this.position.z = 0;
        // Set renderOrder based on x position for non-dragged cards
        // Multiply by 10 to leave room for fine-grained ordering if needed
        this.renderOrder = Math.floor(this.position.x * 10);
        if (this.material instanceof THREE.Material) {
            this.material.depthTest = true;
        } else if (Array.isArray(this.material)) {
            (this.material as THREE.Material[]).forEach((m: THREE.Material) => m.depthTest = true);
        }
    }

    // Scale: increase size by 5% when hovered or dragging
    const scale = (isHovered || isDragging) ? 1.05 : 1;
    this.scale.set(scale, scale, 1);

    // Always keep rotation at 0
    this.rotation.z = 0;
    this.rotation.x = 0;
  }

  public flipCard(): void {
    this.isFaceDown = !this.isFaceDown;
    this.updateAppearance();
  }

  public setDisabled(disabled: boolean): void {
    if (this.isDisabled !== disabled) {
      this.isDisabled = disabled;
      this.updateAppearance();
    }
  }

  public setHovered(isHovered: boolean) {
    if (this.isHovered !== isHovered) {
      this.isHovered = isHovered;
      this.updateAppearance(this.isDragging, isHovered);
    }
  }

  public setDragging(isDragging: boolean) {
    if (this.isDragging !== isDragging) {
      this.isDragging = isDragging;
      this.updateAppearance(isDragging, this.isHovered);
    }
  }

  public setSelected(isSelected: boolean): void {
    if (this.isSelected !== isSelected) {
      this.isSelected = isSelected;
      this.updateAppearance();
    }
  }

  public setFaceDown(isFaceDown: boolean): void {
    if (this.isFaceDown !== isFaceDown) {
      this.isFaceDown = isFaceDown;
      this.updateAppearance();
    }
  }

  public getFaceUpMaterial(): THREE.Material {
    // Create a face-up version of the card material
    return Card.getMaterial(
      this.number,
      this.isSelected,
      false,
      this.suit,
      false,
      this.isDisabled
    );
  }

  public getCardInfo(): { type: string; effects: string } {
    let type = `${this.number} of ${this.suit}`;
    return { type, effects: '' };
  }

  public update() {
    // No animations needed anymore
  }

  public dispose() {
    this.geometry.dispose();
    if (this.material instanceof THREE.Material) {
      this.material.dispose();
    } else if (Array.isArray(this.material)) {
      this.material.forEach(m => m.dispose());
    }
  }

  private drawCardFace(context: CanvasRenderingContext2D): void {
    const centerX = context.canvas.width / 2;
    const centerY = context.canvas.height / 2;
    const size = 50;

    context.fillStyle = SUIT_COLORS[this.suit];

    // Draw center symbol - empty rectangle for face cards, suit symbol for others
    if (Card.isFaceCard(this.number)) {
        // Draw empty rectangle for face cards
        const padding = 50;
        const rectWidth = context.canvas.width - (padding * 2);
        const rectHeight = context.canvas.height - (padding * 2);
        context.strokeStyle = SUIT_COLORS[this.suit];
        context.lineWidth = 6;
        context.strokeRect(
            padding,
            padding,
            rectWidth,
            rectHeight
        );

        // Draw suit symbol inside rectangle
        const largeSize = size * 2;
        Card.drawSuitSymbol(context, this.suit, centerX, centerY, largeSize);
        context.fill();

        // Draw large white rank text with black outline
        context.font = 'bold 100px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        // Draw text outline
        context.strokeStyle = 'black';
        context.lineWidth = 8;
        context.strokeText(this.number, centerX, centerY);
        
        // Draw white text
        context.fillStyle = 'white';
        context.fillText(this.number, centerX, centerY);
    } else {
        // Draw larger suit symbol for number cards
        const largeSize = size * 2;
        Card.drawSuitSymbol(context, this.suit, centerX, centerY, largeSize);
        context.fill();

        // Draw large white rank text with black outline
        context.font = 'bold 100px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        // Draw text outline
        context.strokeStyle = 'black';
        context.lineWidth = 8;
        context.strokeText(this.number, centerX, centerY);
        
        // Draw white text
        context.fillStyle = 'white';
        context.fillText(this.number, centerX, centerY);
    }

    // Draw small symbols and numbers in corners
    context.fillStyle = SUIT_COLORS[this.suit];
    Card.drawSmallSymbol(context, 25, 65, size / 4, this.suit);
    context.fill();

    context.font = 'bold 40px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = SUIT_COLORS[this.suit];
    
    // Top number
    context.fillText(this.number, 25, 35);

    // Bottom number and symbol (180 degree rotation)
    context.save();
    context.translate(context.canvas.width - 25, context.canvas.height - 35);
    context.rotate(Math.PI);
    context.fillText(this.number, 0, 0);
    Card.drawSmallSymbol(context, 0, 25, size / 4, this.suit);
    context.fill();
    context.restore();
  }

  private drawSuitSymbol(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number) {
    const { suit } = this;
    
    context.fillStyle = SUIT_COLORS[suit];
    context.strokeStyle = SUIT_COLORS[suit];
    context.lineWidth = 2;

    switch (suit) {
        case 'hearts':
            Card.drawHeart(context, centerX, centerY, size);
            break;
        case 'diamonds':
            Card.drawDiamond(context, centerX, centerY, size);
            break;
        case 'clubs':
            Card.drawClub(context, centerX, centerY, size);
            break;
        case 'spades':
            Card.drawSpade(context, centerX, centerY, size);
            break;
    }
  }

  public setPosition(x: number, y: number): void {
    this.position.x = x;
    this.position.y = y;
    this.initialX = x;
    this.initialY = y;

    // Update appearance to ensure proper render order based on new position
    this.updateAppearance(this.isDragging, this.isHovered);
  }
} 