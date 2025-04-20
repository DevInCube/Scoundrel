import * as THREE from 'three';
import { Suit, SUIT_COLORS, MAJOR_ARCANA_NAMES, ZODIAC_NAMES } from './CardConstants';
import { CardBack } from './CardBack';
import { vertexShader as packFoilVertexShader, fragmentShader as packFoilFragmentShader } from '../shaders/packFoil';
import { vertexShader as uberVertexShader, fragmentShader as uberFragmentShader } from '../shaders/uberCardEffect';
import { SeedUtils } from './SeedUtils';

export class Card extends THREE.Mesh {
  public isSelected: boolean = false;
  public initialY: number = 0;
  public initialX: number = 0;
  public originalIndex: number = 0;
  public number: string;
  public suit: Suit;
  public isFaceDown: boolean = false;
  public isNegative: boolean = false;
  public isFoiled: boolean = false;
  public isCorrupted: boolean = false;
  public isCharged: boolean = false;
  public isDisabled: boolean = false;
  public effectOrder: ('negative' | 'foiled' | 'corrupted' | 'charged')[] = [];
  public cardId: number;
  private static materialCache = new Map<string, THREE.Material>();
  private initialMaterial: THREE.Material;
  private uniforms: { [key: string]: THREE.IUniform };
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
    effectOrder?: ('negative' | 'foiled' | 'corrupted' | 'charged')[],
    isDisabled: boolean = false
  ) {
    const geometry = new THREE.PlaneGeometry(width, height);
    const material = Card.getMaterial(number, false, false, suit, isFaceDown, isNegative, isFoiled, isCorrupted, isCharged, [], isDisabled);
    
    super(geometry, material);
    
    this.cardId = Math.floor(SeedUtils.seededRandom() * 1000);
    
    this.initialMaterial = material;
    this.isFaceDown = isFaceDown;
    this.isNegative = isNegative;
    this.isFoiled = isFoiled;
    this.isCorrupted = isCorrupted;
    this.isCharged = isCharged;
    this.isDisabled = isDisabled;
    this.number = number;
    this.suit = suit;
    
    this.effectOrder = effectOrder || this.getDefaultEffectOrder();
    
    this.uniforms = {
      baseTexture: { value: null },
      time: { value: 0.0 },
      cardId: { value: 0.0 }
    };

    this.updateAppearance();
  }

  private getDefaultEffectOrder(): ('negative' | 'foiled' | 'corrupted' | 'charged')[] {
    return ['negative', 'foiled', 'corrupted', 'charged'];
  }

  public setEffectOrder(effectOrder: ('negative' | 'foiled' | 'corrupted' | 'charged')[]) {
    this.effectOrder = effectOrder;
    this.updateAppearance();
  }

  public static isFaceCard(value: string): boolean {
    return ['K', 'Q', 'J'].includes(value);
  }

  private static getMaterial(
    value: string, 
    isSelected: boolean, 
    isDragging: boolean, 
    suit: Suit, 
    isFaceDown: boolean,
    isNegative: boolean,
    isFoiled: boolean,
    isCorrupted: boolean,
    isCharged: boolean,
    _stickers: any[] = [],
    isDisabled: boolean = false
  ): THREE.Material {
    if (isFaceDown) {
      return CardBack.getMaterial('default', suit === 'arcana', suit === 'zodiac', suit === 'pack');
    }

    const key = `${value}-${suit}-${isSelected}-${isDragging}-${isFaceDown}-${isNegative}-${isFoiled}-${isCorrupted}-${isCharged}-${isDisabled}`;
    let material = Card.materialCache.get(key);
    
    if (!material) {
      material = Card.createMaterial(value, isSelected, isDragging, suit, isFaceDown, isNegative, isFoiled, isCorrupted, isCharged, [], isDisabled);
      Card.materialCache.set(key, material);
    }
    
    return material;
  }

  private static createMaterial(
    value: string, 
    isSelected: boolean, 
    isDragging: boolean = false, 
    suit: Suit, 
    isFaceDown: boolean,
    isNegative: boolean,
    isFoiled: boolean,
    isCorrupted: boolean,
    isCharged: boolean,
    _stickers: any[] = [],
    isDisabled: boolean = false
  ): THREE.Material {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const context = canvas.getContext('2d')!;

    // Clear canvas with transparency
    context.clearRect(0, 0, canvas.width, canvas.height);

    // Set background color based on card type
    if (suit === 'zodiac') {
      context.fillStyle = '#000066'; // Darker blue for zodiac cards
    } else if (suit === 'pack') {
      context.fillStyle = '#4A148C'; // Deep purple for pack cards
    } else {
      context.fillStyle = suit === 'arcana' ? '#C0C0C0' : 'white';
    }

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

    if (suit === 'zodiac') {
      // Draw 8-pointed star for zodiac cards
      const starSize = size * 2;
      Card.drawZodiacStar(context, centerX, centerY, starSize);
      context.fill();

      // Draw rank number in center with outline
      context.font = 'bold 100px Arial';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.strokeStyle = 'black';
      context.lineWidth = 8;
      context.strokeText(value, centerX, centerY);
      context.fillStyle = SUIT_COLORS[suit];
      context.fillText(value, centerX, centerY);

      // Draw zodiac name
      const zodiacName = ZODIAC_NAMES[value] || '';
      context.font = 'bold 30px Arial';
      context.fillText(zodiacName, centerX, centerY + 80);

      // Draw rank stars in corners
      const cornerSize = size / 3;
      const rankValue = parseInt(value);
      const starSpacing = cornerSize * 1.2;
      
      // Top left corner - vertical line of small stars
      const topStartY = 35;
      for (let i = 0; i < rankValue; i++) {
        Card.drawZodiacStar(context, 25, topStartY + i * starSpacing, cornerSize / 2);
        context.fill();
      }

      // Bottom right corner (180 degree rotation)
      context.save();
      context.translate(canvas.width - 25, canvas.height - 35);
      context.rotate(Math.PI);
      for (let i = 0; i < rankValue; i++) {
        Card.drawZodiacStar(context, 0, i * starSpacing, cornerSize / 2);
        context.fill();
      }
      context.restore();
    } else {
      // Draw center symbol - empty rectangle for face cards, suit symbol for others
      if (suit === 'pack') {
        // For Pack cards, only draw the pack symbol and text
        // Draw hexagon symbol in corners
        context.save();
        context.translate(45, 35);
        context.rotate(-Math.PI / 2);
        context.fillStyle = SUIT_COLORS[suit];
        Card.drawPackSymbol(context, 0, 0, size / 3);
        context.fill();
        context.restore();

        // Bottom right corner
        context.save();
        context.translate(canvas.width - 45, canvas.height - 35);
        context.rotate(Math.PI / 2);
        context.fillStyle = SUIT_COLORS[suit];
        Card.drawPackSymbol(context, 0, 0, size / 3);
        context.fill();
        context.restore();

        // Draw standard suit symbols in center square pattern with transparency
        const squareSize = size * 2; // Size of the invisible square
        const symbolSize = size * 1.2; // Make symbols slightly larger for background
        
        // Calculate positions for the suit symbols
        const positions = [
          { x: centerX - squareSize/2, y: centerY - squareSize/3, suit: 'hearts' },   // Top left
          { x: centerX + squareSize/2, y: centerY - squareSize/3, suit: 'diamonds' }, // Top right
          { x: centerX - squareSize/2, y: centerY + squareSize/3, suit: 'clubs' },    // Bottom left
          { x: centerX + squareSize/2, y: centerY + squareSize/3, suit: 'spades' }    // Bottom right
        ];

        // Draw each suit symbol with transparency
        context.save();
        context.globalAlpha = 0.2;  // Make symbols semi-transparent
        positions.forEach(pos => {
          context.fillStyle = SUIT_COLORS[pos.suit as Suit];
          Card.drawSuitSymbol(context, pos.suit as Suit, pos.x, pos.y, symbolSize);
          context.fill();
        });
        context.restore();

        // Draw "CARD PACK" text in center
        context.font = 'bold 40px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        // Draw text outline in black
        context.strokeStyle = 'black';
        context.lineWidth = 8;
        context.strokeText('CARD', centerX, centerY - 30);
        context.strokeText('PACK', centerX, centerY + 30);
        
        // Draw text in white
        context.fillStyle = 'white';
        context.fillText('CARD', centerX, centerY - 30);
        context.fillText('PACK', centerX, centerY + 30);

        // Draw large pack symbol in the background
        context.save();
        context.globalAlpha = 0.2;  // Make it semi-transparent
        context.fillStyle = SUIT_COLORS[suit];
        Card.drawPackSymbol(context, centerX, centerY, size * 3);
        context.fill();
        context.restore();
      } else if (Card.isFaceCard(value)) {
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
        context.strokeText(value, centerX, centerY);
        
        // Draw white text
        context.fillStyle = 'white';
        context.fillText(value, centerX, centerY);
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
        context.strokeText(value, centerX, centerY);
        
        // Draw white text
        context.fillStyle = 'white';
        context.fillText(value, centerX, centerY);
      }

      // Draw small symbols and numbers in corners
      context.fillStyle = SUIT_COLORS[suit];
      if (suit !== 'arcana' && suit !== 'pack') {
        Card.drawSmallSymbol(context, 25, 65, size / 4, suit);
        context.fill();

        context.font = 'bold 40px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = SUIT_COLORS[suit];
        
        // Top number
        context.fillText(value, 25, 35);

        // Bottom number and symbol (180 degree rotation)
        context.save();
        context.translate(canvas.width - 25, canvas.height - 35);
        context.rotate(Math.PI);
        context.fillText(value, 0, 0);
        Card.drawSmallSymbol(context, 0, 25, size / 4, suit);
        context.fill();
        context.restore();
      } else if (suit === 'arcana') {
        // For Major Arcana, draw rank in horizontal middle at top and bottom
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = SUIT_COLORS[suit];
        
        // Top rank and name
        context.font = 'bold 40px Arial';
        context.fillText(value, centerX, 35);
        context.font = 'bold 25px Arial Narrow, Arial Condensed, Arial';
        const name = MAJOR_ARCANA_NAMES[value] || '';
        context.fillText(name, centerX, 65);

        // Bottom rank and name (180 degree rotation)
        context.save();
        context.translate(centerX, canvas.height - 35);
        context.rotate(Math.PI);
        context.font = 'bold 25px Arial Narrow, Arial Condensed, Arial';
        context.fillText(name, 0, 30);  // Draw name first, 30 pixels above the rank
        context.font = 'bold 40px Arial';
        context.fillText(value, 0, 0);  // Draw rank second
        context.restore();
      }
    }

    // Create base texture
    const texture = new THREE.CanvasTexture(canvas);

    // Start the clock if needed
    if (!Card.clock.running) {
      Card.clock.start();
    }

    // Handle Pack Foil Separately (still highest priority)
    if (suit === 'pack') {
      const packFoilShader = new THREE.ShaderMaterial({
        uniforms: {
          baseTexture: { value: texture },
          time: { value: Card.clock.getElapsedTime() },
          isNegative: { value: isNegative },
          cardId: { value: 0.0 }
        },
        vertexShader: packFoilVertexShader,
        fragmentShader: packFoilFragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
        depthTest: false
      });
      packFoilShader.needsUpdate = true;
      return packFoilShader;
    }

    // Check if any other effect is active
    const needsUberShader = isNegative || isCorrupted || isFoiled || isCharged;

    if (needsUberShader) {
      // Convert effect order to shader uniform format
      const effectOrder = new Int32Array(4).fill(0);
      
      // Map active effects to their shader values
      const effectValues = {
        negative: isNegative ? 1 : 0,
        corrupted: isCorrupted ? 2 : 0,
        foiled: isFoiled ? 3 : 0,
        charged: isCharged ? 4 : 0
      };
      
      // Fill the effect order array based on active effects
      let effectIndex = 0;
      if (isNegative) {
        effectOrder[effectIndex++] = 1;
      }
      if (isCorrupted) {
        effectOrder[effectIndex++] = 2;
      }
      if (isFoiled) {
        effectOrder[effectIndex++] = 3;
      }
      if (isCharged) {
        effectOrder[effectIndex++] = 4;
      }

      const uberShader = new THREE.ShaderMaterial({
        uniforms: {
          baseTexture: { value: texture },
          time: { value: Card.clock.getElapsedTime() },
          isNegative: { value: isNegative },
          isCorrupted: { value: isCorrupted },
          isFoiled: { value: isFoiled },
          isCharged: { value: isCharged },
          isDisabled: { value: isDisabled },
          cardId: { value: 0.0 },
          effectOrder: { value: effectOrder }
        },
        vertexShader: uberVertexShader,
        fragmentShader: uberFragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
        depthTest: false
      });
      uberShader.needsUpdate = true;
      return uberShader;
    }

    // If no effects (and not pack), return basic material with both textures
    const basicMaterial = new THREE.ShaderMaterial({
      uniforms: {
        baseTexture: { value: texture }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D baseTexture;
        varying vec2 vUv;
        void main() {
          vec4 baseColor = texture2D(baseTexture, vUv);
          gl_FragColor = baseColor;
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: false
    });
    basicMaterial.needsUpdate = true;
    return basicMaterial;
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
      case 'arcana':
        Card.drawCircle(context, centerX, centerY, size);
        break;
      case 'zodiac':
        Card.drawZodiacStar(context, centerX, centerY, size);
        break;
      case 'pack':
        Card.drawPackSymbol(context, centerX, centerY, size);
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

  // Add new method for drawing zodiac star
  private static drawZodiacStar(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number) {
    const outerRadius = size;
    const innerRadius = outerRadius * 0.4;
    const points = 8;

    context.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i * Math.PI) / points;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      if (i === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
  }

  private static drawPackSymbol(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number): void {
    const radius = size / 2;
    
    // Draw hexagon
    context.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      if (i === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
    
    // Add inner details
    const innerRadius = radius * 0.6;
    context.moveTo(centerX + innerRadius, centerY);
    for (let i = 1; i <= 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x = centerX + innerRadius * Math.cos(angle);
      const y = centerY + innerRadius * Math.sin(angle);
      context.lineTo(x, y);
    }
  }

  private updateEffectOrder(): void {
    // Get all current active effects in the desired order
    const activeEffects: ('negative' | 'foiled' | 'corrupted' | 'charged')[] = [];
    
    // Add effects in priority order
    // Negative should be first as it's a base effect
    if (this.isNegative) activeEffects.push('negative');
    // Corrupted should be second as it's a major transformation
    if (this.isCorrupted) activeEffects.push('corrupted');
    // Charged should be third as it's an energy overlay
    if (this.isCharged) activeEffects.push('charged');
    // Foiled should be last as it's a visual overlay
    if (this.isFoiled) activeEffects.push('foiled');
    
    // Update effect order
    this.effectOrder = activeEffects;
  }

  public updateAppearance(isDragging: boolean = false, isHovered: boolean = false): void {
    // Always update material to ensure shader state is current
    const newMaterial = Card.getMaterial(
      this.number,
      this.isSelected,
      isDragging,
      this.suit,
      this.isFaceDown,
      this.isNegative,
      this.isFoiled,
      this.isCorrupted,
      this.isCharged,
      [],
      this.isDisabled
    );

    // Only update material if it's different
    if (this.material !== newMaterial) {
      this.material = newMaterial;
      if (this.material instanceof THREE.ShaderMaterial) {
        this.uniforms = (this.material as THREE.ShaderMaterial).uniforms;
        this.material.needsUpdate = true;
      }
    }

    // Update hover and drag states and start time if either state changed
    if (this.isHovered !== isHovered || this.isDragging !== isDragging) {
      this.isHovered = isHovered;
      this.isDragging = isDragging;
      if (isHovered || isDragging) {
        this.floatStartTime = Card.clock.getElapsedTime();
      }
    }

    // Y position: move up by 10% of height when selected
    this.position.y = this.initialY + (this.isSelected ? 0.3 : 0);

    // Z position: small elevation when dragging
    this.position.z = isDragging ? 1 : 0;

    // Scale: increase size by 5% when hovered or dragging
    const scale = (isHovered || isDragging) ? 1.05 : 1;
    this.scale.set(scale, scale, 1);

    // Reset rotation if not hovered or dragging
    if (!isHovered && !isDragging) {
      this.rotation.z = 0;
    }
  }

  public flipCard(): void {
    this.isFaceDown = !this.isFaceDown;
    this.updateAppearance();
  }

  public setNegative(negative: boolean): void {
    if (this.isNegative !== negative) {
      this.isNegative = negative;
      this.updateEffectOrder();
      this.updateAppearance();
    }
  }

  public setFoiled(foiled: boolean): void {
    if (this.isFoiled !== foiled) {
      this.isFoiled = foiled;
      this.updateEffectOrder();
      this.updateAppearance();
    }
  }

  public setCorrupted(corrupted: boolean): void {
    if (this.isCorrupted !== corrupted) {
      this.isCorrupted = corrupted;
      this.updateEffectOrder();
      this.updateAppearance();
    }
  }

  public setCharged(charged: boolean): void {
    if (this.isCharged !== charged) {
      this.isCharged = charged;
      this.updateEffectOrder();
      this.updateAppearance();
    }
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
      this.isNegative,
      this.isFoiled,
      this.isCorrupted,
      this.isCharged,
      [],
      this.isDisabled
    );
  }

  public getCardInfo(): { type: string; effects: string } {
    let type = '';
    let effects = '';

    // Determine card type
    if (this.suit === 'arcana') {
        type = `Major Arcana ${this.number}`;
    } else if (this.suit === 'zodiac') {
        type = `Zodiac ${this.number}`;
    } else if (this.suit === 'pack') {
        type = `Pack ${this.number}`;
    } else {
        type = `${this.number} of ${this.suit.charAt(0).toUpperCase() + this.suit.slice(1)}`;
    }

    // Build effects string
    const effectsArray: string[] = [];
    if (this.isNegative) effectsArray.push('Negative');
    if (this.isFoiled) effectsArray.push('Foiled');
    if (this.isCorrupted) effectsArray.push('Corrupted');
    if (this.isCharged) effectsArray.push('Charged');
    effects = effectsArray.join(', ') || 'No effects';

    return { type, effects };
  }

  public update() {
    // Update shader uniforms if card has ANY shader effect (Pack or Uber)
    if (!this.isFaceDown && this.material instanceof THREE.ShaderMaterial) {
      // Check if it's the pack shader or the uber shader (or any future shader)
      const isPackShader = (this.material as THREE.ShaderMaterial).fragmentShader === packFoilFragmentShader;
      const isUberShader = (this.material as THREE.ShaderMaterial).fragmentShader === uberFragmentShader;

      if (isPackShader || isUberShader) {
          // Make sure THREE.js knows this material needs to be updated
          (this.material as THREE.ShaderMaterial).needsUpdate = true;
          
          // Ensure we have the correct uniform references
          this.uniforms = (this.material as THREE.ShaderMaterial).uniforms;
          
          // Update the time uniform (present in both pack and uber shaders)
          if (this.uniforms && this.uniforms.time) {
            this.uniforms.time.value = Card.clock.getElapsedTime();
          }

          // Update cardId uniform
          if (this.uniforms && this.uniforms.cardId) {
            this.uniforms.cardId.value = this.cardId;
          }
          
          // If it's the uber shader, we also need to update the boolean flags and effect order
          if (isUberShader) {
            if (this.uniforms.isNegative) this.uniforms.isNegative.value = this.isNegative;
            if (this.uniforms.isCorrupted) this.uniforms.isCorrupted.value = this.isCorrupted;
            if (this.uniforms.isFoiled) this.uniforms.isFoiled.value = this.isFoiled;
            if (this.uniforms.isCharged) this.uniforms.isCharged.value = this.isCharged;

            // Update effect order
            if (this.uniforms.effectOrder) {
              const effectOrder = new Int32Array(4).fill(0);
              this.effectOrder.forEach((effect: ('negative' | 'foiled' | 'corrupted' | 'charged'), index: number) => {
                switch (effect) {
                  case 'negative': effectOrder[index] = 1; break;
                  case 'corrupted': effectOrder[index] = 2; break;
                  case 'foiled': effectOrder[index] = 3; break;
                  case 'charged': effectOrder[index] = 4; break;
                }
              });
              this.uniforms.effectOrder.value = effectOrder;
            }
          }
          // Pack shader might also need its isNegative updated if that changes dynamically
          if (isPackShader) {
            if (this.uniforms.isNegative) this.uniforms.isNegative.value = this.isNegative;
          }
      }
    }

    // Update floating animation for both hover and drag states
    if (this.isHovered || this.isDragging) {
      const time = Card.clock.getElapsedTime() - this.floatStartTime;
      // Create a gentle side-to-side floating motion starting at BASE_HOVER_TILT
      const floatAngle = Card.BASE_HOVER_TILT + Math.sin(time * Card.FLOAT_SPEED) * Card.FLOAT_AMPLITUDE;
      this.rotation.z = floatAngle;
    } else if (!this.isHovered && !this.isDragging && Math.abs(this.rotation.z) > 0.001) {
      // Smoothly return to neutral position when not hovered or dragged
      this.rotation.z *= 0.8;
    }

    // Update vertical floating animation for selected cards
    if (this.isHovered || this.isSelected) {
      const time = Card.clock.getElapsedTime();
      if (this.floatStartTime === 0) {
        this.floatStartTime = time;
      }
      const deltaTime = time - this.floatStartTime;
      const floatOffset = Math.sin(deltaTime * Card.FLOAT_SPEED) * Card.FLOAT_AMPLITUDE;
      const hoverTilt = Card.BASE_HOVER_TILT;
      this.rotation.x = -hoverTilt + floatOffset;
    } else {
      this.floatStartTime = 0;
      this.rotation.x = 0;
    }
  }

  public dispose() {
    this.geometry.dispose();
    if (this.material instanceof THREE.Material) {
      this.material.dispose();
    } else if (Array.isArray(this.material)) {
      this.material.forEach(m => m.dispose());
    }
  }
} 