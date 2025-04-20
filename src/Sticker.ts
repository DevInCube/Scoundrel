import * as THREE from 'three';
import { SeedUtils } from './SeedUtils';
import { Suit, SUIT_COLORS } from './CardConstants';

export type StickerType = 'suit' | 'price' | 'removeHand' | 'removeDiscard' | 'removeHandSize' | 'removeCard' | 'flushHand' | 'straightHand' | 'fullHouseHand' | 'pairHand' | 'threeOfAKindHand' | 'fourOfAKindHand' | 'twoPairHand' | 'drawFaceDownRandom';
export type RankValue = number | 'J' | 'Q' | 'K' | 'A';
export type PriceValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export class Sticker {
    private static readonly STICKER_COLORS: Record<StickerType | Suit, string> = {
        suit: '#FFFFFF',
        price: '#FFD700', // Gold color for price stickers
        removeHand: '#4CAF50', // Green color for remove hand stickers
        removeDiscard: '#F44336', // Red color for remove discard stickers
        removeHandSize: '#2196F3', // Blue color for remove hand size stickers
        removeCard: '#9C27B0', // Purple color for remove card stickers
        flushHand: '#FFFFFF', // White background for flush hand sticker
        straightHand: '#E1BEE7', // Light purple for straight hand sticker
        fullHouseHand: '#F57C00', // Darker orange for full house hand sticker
        pairHand: '#81C784', // Light green for pair hand sticker
        threeOfAKindHand: '#4CAF50', // Medium green for three of a kind hand sticker
        fourOfAKindHand: '#2E7D32', // Dark green for four of a kind hand sticker
        twoPairHand: '#FFA726', // Light orange for two pair hand sticker
        drawFaceDownRandom: '#673AB7',
        hearts: '#FF0000',
        diamonds: '#FF0000',
        clubs: '#000000',
        spades: '#000000',
        arcana: '#C0C0C0',
        zodiac: '#000066',
        pack: '#4A148C'
    };

    private static readonly STICKER_SYMBOLS: Record<StickerType, string> = {
        suit: '♠', // Default symbol, will be overridden
        price: '$1', // Default symbol, will be overridden
        removeHand: '-1', // Remove hand symbol
        removeDiscard: '-1', // Remove discard symbol
        removeHandSize: '-1', // Remove hand size symbol
        removeCard: '✂', // Scissors symbol for remove card
        flushHand: '◴', // Placeholder symbol, we'll draw a custom one
        straightHand: '→', // Arrow symbol, we'll draw a custom one
        fullHouseHand: '⌂', // House symbol, we'll draw a custom one
        pairHand: '2', // Number 2 for pair
        threeOfAKindHand: '3', // Number 3 for three of a kind
        fourOfAKindHand: '4', // Number 4 for four of a kind
        twoPairHand: '□', // Square symbol for two pair
        drawFaceDownRandom: '?'
    };

    public readonly type: StickerType;
    public readonly gridPosition: number; // 0-5, representing position in the 2x3 grid
    public readonly size: number;
    public readonly suitType?: Suit; // For suit stickers only
    public readonly priceValue?: PriceValue; // For price stickers only (1-9)

    constructor(type: StickerType, gridPosition: number, size: number = 35, suitType?: Suit, priceValue?: PriceValue) {
        this.type = type;
        this.gridPosition = gridPosition;
        this.size = size;
        this.suitType = type === 'suit' ? suitType : undefined;
        this.priceValue = type === 'price' ? priceValue : undefined;
    }

    public draw(context: CanvasRenderingContext2D): void {
        const CANVAS_WIDTH = 256;
        const CANVAS_HEIGHT = 384;
        
        // Calculate center lines
        const CENTER_X = CANVAS_WIDTH / 2;
        const CENTER_Y = CANVAS_HEIGHT / 2;
        
        // Define sticker dimensions
        const rectWidth = this.size * 1.6;
        const rectHeight = this.size * 3.5; // Made taller to reach from top to original bottom position
        const triangleHeight = this.size * 0.5;
        const cornerRadius = 6;
        
        // Add padding from center
        const HORIZONTAL_OFFSET = 50; // Distance from vertical center line
        const VERTICAL_OFFSET = CENTER_Y - 35;  // Position from top of card (35px from top)
        
        // Calculate position based on grid position
        // Position 0 is near top-center, position 5 is near bottom-center
        const x = (this.gridPosition === 0) ? CENTER_X - HORIZONTAL_OFFSET : CENTER_X + HORIZONTAL_OFFSET;
        const y = (this.gridPosition === 0) ? rectHeight/2 : CENTER_Y + VERTICAL_OFFSET; // Align top with card edge

        context.save();

        // Draw drop shadow
        context.shadowColor = 'rgba(0, 0, 0, 0.4)';
        context.shadowBlur = 8;
        context.shadowOffsetX = 4;
        context.shadowOffsetY = 4;
        
        // Get sticker color
        const stickerColor = this.type === 'price' ? Sticker.STICKER_COLORS.price :
                          this.type === 'removeHand' ? Sticker.STICKER_COLORS.removeHand :
                          this.type === 'removeDiscard' ? Sticker.STICKER_COLORS.removeDiscard :
                          this.type === 'removeHandSize' ? Sticker.STICKER_COLORS.removeHandSize :
                          this.type === 'removeCard' ? Sticker.STICKER_COLORS.removeCard :
                          this.type === 'flushHand' ? Sticker.STICKER_COLORS.flushHand :
                          this.type === 'straightHand' ? Sticker.STICKER_COLORS.straightHand :
                          this.type === 'fullHouseHand' ? Sticker.STICKER_COLORS.fullHouseHand :
                          this.type === 'pairHand' ? Sticker.STICKER_COLORS.pairHand :
                          this.type === 'threeOfAKindHand' ? Sticker.STICKER_COLORS.threeOfAKindHand :
                          this.type === 'fourOfAKindHand' ? Sticker.STICKER_COLORS.fourOfAKindHand :
                          this.type === 'twoPairHand' ? Sticker.STICKER_COLORS.twoPairHand :
                          this.type === 'drawFaceDownRandom' ? Sticker.STICKER_COLORS.drawFaceDownRandom :
                          '#FFFFFF';

        // Draw bookmark shape
        context.beginPath();
        // Start from top-left corner
        context.moveTo(x - rectWidth/2 + cornerRadius, y - rectHeight/2);
        // Top edge
        context.lineTo(x + rectWidth/2 - cornerRadius, y - rectHeight/2);
        // Top-right corner
        context.quadraticCurveTo(x + rectWidth/2, y - rectHeight/2, x + rectWidth/2, y - rectHeight/2 + cornerRadius);
        // Right edge
        context.lineTo(x + rectWidth/2, y + rectHeight/2 - triangleHeight);
        // Bottom-right triangle
        context.lineTo(x, y + rectHeight/2);
        // Bottom-left triangle
        context.lineTo(x - rectWidth/2, y + rectHeight/2 - triangleHeight);
        // Left edge
        context.lineTo(x - rectWidth/2, y - rectHeight/2 + cornerRadius);
        // Top-left corner
        context.quadraticCurveTo(x - rectWidth/2, y - rectHeight/2, x - rectWidth/2 + cornerRadius, y - rectHeight/2);
        context.closePath();

        // Fill with main color
        context.fillStyle = stickerColor;
        context.fill();

        // Remove shadow for other elements
        context.shadowColor = 'transparent';
        
        // Draw border
        context.strokeStyle = this.type === 'price' ? '#B8860B' :
                            this.type === 'removeHand' ? '#2E7D32' :
                            this.type === 'removeDiscard' ? '#B71C1C' :
                            this.type === 'removeHandSize' ? '#1565C0' :
                            this.type === 'removeCard' ? '#6A1B9A' :
                            this.type === 'flushHand' ? '#000000' :
                            this.type === 'straightHand' ? '#6A1B9A' :
                            this.type === 'fullHouseHand' ? '#BF360C' :
                            this.type === 'pairHand' ? '#4CAF50' :
                            this.type === 'threeOfAKindHand' ? '#4CAF50' :
                            this.type === 'fourOfAKindHand' ? '#2E7D32' :
                            this.type === 'twoPairHand' ? '#E65100' :
                            this.type === 'drawFaceDownRandom' ? '#673AB7' :
                            '#000000';
        context.lineWidth = 2;
        context.stroke();

        // Draw highlight gradient for 3D effect
        const gradient = context.createLinearGradient(
            x - rectWidth/2, y - rectHeight/2,  // Start at top-left
            x + rectWidth/2, y + rectHeight/2   // End at bottom-right
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
        gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        context.fillStyle = gradient;
        context.fill();

        // Draw inner border for depth
        context.beginPath();
        const innerPadding = 4;
        // Draw inner bookmark shape (slightly smaller)
        context.moveTo(x - rectWidth/2 + cornerRadius + innerPadding, y - rectHeight/2 + innerPadding);
        context.lineTo(x + rectWidth/2 - cornerRadius - innerPadding, y - rectHeight/2 + innerPadding);
        context.quadraticCurveTo(x + rectWidth/2 - innerPadding, y - rectHeight/2 + innerPadding, 
                                x + rectWidth/2 - innerPadding, y - rectHeight/2 + cornerRadius + innerPadding);
        context.lineTo(x + rectWidth/2 - innerPadding, y + rectHeight/2 - triangleHeight - innerPadding);
        context.lineTo(x, y + rectHeight/2 - innerPadding);
        context.lineTo(x - rectWidth/2 + innerPadding, y + rectHeight/2 - triangleHeight - innerPadding);
        context.lineTo(x - rectWidth/2 + innerPadding, y - rectHeight/2 + cornerRadius + innerPadding);
        context.quadraticCurveTo(x - rectWidth/2 + innerPadding, y - rectHeight/2 + innerPadding,
                                x - rectWidth/2 + cornerRadius + innerPadding, y - rectHeight/2 + innerPadding);
        context.strokeStyle = 'rgba(0, 0, 0, 0.2)';
        context.lineWidth = 1;
        context.stroke();

        // Special handling for flushHand sticker type
        if (this.type === 'flushHand') {
            // Draw the quartered bookmark
            const radius = this.size * 0.7; // Slightly smaller than the sticker
            
            // Draw dividing lines
            context.beginPath();
            context.moveTo(x - radius, y);
            context.lineTo(x + radius, y);
            context.moveTo(x, y - radius);
            context.lineTo(x, y + radius);
            context.strokeStyle = '#000000';
            context.lineWidth = 2;
            context.stroke();

            // Fill each quarter with suit colors
            const quarters = [
                { color: SUIT_COLORS.spades, startAngle: 0, endAngle: Math.PI / 2 },
                { color: SUIT_COLORS.hearts, startAngle: Math.PI / 2, endAngle: Math.PI },
                { color: SUIT_COLORS.clubs, startAngle: Math.PI, endAngle: 3 * Math.PI / 2 },
                { color: SUIT_COLORS.diamonds, startAngle: 3 * Math.PI / 2, endAngle: 2 * Math.PI }
            ];

            quarters.forEach(quarter => {
                context.beginPath();
                context.moveTo(x, y);
                context.arc(x, y, radius, quarter.startAngle, quarter.endAngle);
                context.lineTo(x, y);
                context.fillStyle = quarter.color;
                context.fill();
            });
        } else if (this.type === 'straightHand') {
            // Draw the arrow
            const radius = this.size * 0.7; // Slightly smaller than the sticker
            
            // Draw arrow shaft
            context.beginPath();
            context.moveTo(x - radius * 0.7, y);
            context.lineTo(x + radius * 0.7, y);
            context.strokeStyle = '#6A1B9A'; // Dark purple
            context.lineWidth = radius * 0.2;
            context.stroke();

            // Draw arrow head
            context.beginPath();
            context.moveTo(x + radius * 0.7, y);
            context.lineTo(x + radius * 0.3, y - radius * 0.3);
            context.lineTo(x + radius * 0.3, y + radius * 0.3);
            context.closePath();
            context.fillStyle = '#6A1B9A'; // Dark purple
            context.fill();
        } else if (this.type === 'fullHouseHand') {
            // Draw the number with a circle background
            const radius = this.size * 0.7;
            
            // Draw circle background
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fillStyle = Sticker.STICKER_COLORS[this.type];
            context.fill();
            context.strokeStyle = '#E65100'; // Dark orange border
            context.lineWidth = 2;
            context.stroke();

            // Draw dice dots
            const dotRadius = radius * 0.18;
            context.fillStyle = '#FFFFFF';

            // Helper function to draw a dot with outline
            const drawDot = (offsetX: number, offsetY: number) => {
                context.beginPath();
                context.arc(x + offsetX * radius, y + offsetY * radius, dotRadius, 0, Math.PI * 2);
                context.fillStyle = '#FFFFFF';
                context.fill();
                context.strokeStyle = '#000000';
                context.lineWidth = 1.5;
                context.stroke();
            };

            // Helper function to draw a line between dots
            const connectDots = (fromX: number, fromY: number, toX: number, toY: number) => {
                context.beginPath();
                context.moveTo(x + fromX * radius, y + fromY * radius);
                context.lineTo(x + toX * radius, y + toY * radius);
                context.strokeStyle = '#000000';
                context.lineWidth = 2;
                context.stroke();
            };

            // Draw roof connecting lines first (triangle)
            connectDots(-0.4, -0.3, 0, -0.6);    // Left roof line
            connectDots(0, -0.6, 0.4, -0.3);     // Right roof line
            connectDots(-0.4, -0.3, 0.4, -0.3);  // Base of roof

            // Draw base connecting line
            connectDots(-0.3, 0.4, 0.3, 0.4);    // Horizontal base line

            // Draw roof dots (3 dots in triangle)
            drawDot(-0.4, -0.3);  // Left roof dot
            drawDot(0, -0.6);     // Top roof dot
            drawDot(0.4, -0.3);   // Right roof dot

            // Draw base dots (2 dots)
            drawDot(-0.3, 0.4);   // Left base dot
            drawDot(0.3, 0.4);    // Right base dot
        } else if (this.type === 'twoPairHand') {
            // Draw the number with a circle background
            const radius = this.size * 0.7;
            
            // Draw circle background
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fillStyle = Sticker.STICKER_COLORS[this.type];
            context.fill();
            context.strokeStyle = '#E65100'; // Dark orange border (same as full house)
            context.lineWidth = 2;
            context.stroke();

            // Draw dice dots
            const dotRadius = radius * 0.18;
            context.fillStyle = '#FFFFFF';

            // Helper function to draw a dot with outline
            const drawDot = (offsetX: number, offsetY: number) => {
                context.beginPath();
                context.arc(x + offsetX * radius, y + offsetY * radius, dotRadius, 0, Math.PI * 2);
                context.fillStyle = '#FFFFFF';
                context.fill();
                context.strokeStyle = '#000000';
                context.lineWidth = 1.5;
                context.stroke();
            };

            // Draw first pair (left side)
            drawDot(-0.6, -0.2); // Left top
            drawDot(-0.6, 0.2);  // Left bottom

            // Draw second pair (right side)
            drawDot(0.6, -0.2);  // Right top
            drawDot(0.6, 0.2);   // Right bottom
        } else if (this.type === 'pairHand' || this.type === 'threeOfAKindHand' || this.type === 'fourOfAKindHand') {
            // Draw the number with a circle background
            const radius = this.size * 0.7;
            
            // Draw circle background
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fillStyle = Sticker.STICKER_COLORS[this.type];
            context.fill();
            context.strokeStyle = '#1B5E20'; // Darker green border
            context.lineWidth = 2;
            context.stroke();

            // Draw dice dots
            const dotRadius = radius * 0.18; // Increased from 0.12 to 0.18 for bigger dots
            context.fillStyle = '#FFFFFF'; // White dots

            // Helper function to draw a dot with outline
            const drawDot = (offsetX: number, offsetY: number) => {
                context.beginPath();
                context.arc(x + offsetX * radius, y + offsetY * radius, dotRadius, 0, Math.PI * 2);
                context.fillStyle = '#FFFFFF';
                context.fill();
                context.strokeStyle = '#000000';
                context.lineWidth = 1.5;
                context.stroke();
            };

            // Helper function to draw a line between dots
            const connectDots = (fromX: number, fromY: number, toX: number, toY: number) => {
                context.beginPath();
                context.moveTo(x + fromX * radius, y + fromY * radius);
                context.lineTo(x + toX * radius, y + toY * radius);
                context.strokeStyle = '#000000';
                context.lineWidth = 2;
                context.stroke();
            };

            if (this.type === 'pairHand') {
                // Draw connecting line first
                connectDots(-0.3, -0.3, 0.3, 0.3);
                // Draw 2 dots diagonally
                drawDot(-0.3, -0.3); // Top left
                drawDot(0.3, 0.3);   // Bottom right
            } else if (this.type === 'threeOfAKindHand') {
                // Draw connecting lines first
                connectDots(-0.35, -0.35, 0, 0);
                connectDots(0, 0, 0.35, 0.35);
                // Draw 3 dots diagonally
                drawDot(-0.35, -0.35); // Top left
                drawDot(0, 0);         // Center
                drawDot(0.35, 0.35);   // Bottom right
            } else if (this.type === 'fourOfAKindHand') {
                // Draw connecting lines first in square shape
                connectDots(-0.3, -0.3, 0.3, -0.3);  // Top
                connectDots(0.3, -0.3, 0.3, 0.3);    // Right
                connectDots(0.3, 0.3, -0.3, 0.3);    // Bottom
                connectDots(-0.3, 0.3, -0.3, -0.3);  // Left
                // Draw 4 dots in corners
                drawDot(-0.3, -0.3); // Top left
                drawDot(0.3, -0.3);  // Top right
                drawDot(-0.3, 0.3);  // Bottom left
                drawDot(0.3, 0.3);   // Bottom right
            }
        } else {
            // Draw sticker symbol with slight offset for depth
            context.fillStyle = 'rgba(0, 0, 0, 0.2)';  // Shadow color
            if (this.type === 'suit' && this.suitType) {
                context.font = `${this.size * 2.2}px Arial`;  // Keep Arial for suit symbols
            } else if (this.type === 'price' && this.priceValue !== undefined) {
                context.font = `bold ${this.size * 1.2}px monospace`;  // Slightly smaller for price
            } else if (this.type === 'removeCard') {
                context.font = `${this.size * 1.6}px Arial`;  // Larger for scissors symbol
            } else {
                context.font = `bold ${this.size * 1.4}px monospace`;  // Size for remove stickers
            }
            context.textAlign = 'center';
            context.textBaseline = 'middle';

            // Get the appropriate symbol and color
            let symbol: string;
            let symbolColor: string;

            if (this.type === 'suit' && this.suitType) {
                symbol = this.getSuitSymbol(this.suitType);
                symbolColor = SUIT_COLORS[this.suitType];
            } else if (this.type === 'price' && this.priceValue !== undefined) {
                symbol = `$${this.priceValue}`;
                symbolColor = '#B8860B';
            } else if (this.type === 'removeHand') {
                symbol = '-1';
                symbolColor = '#FFFFFF'; // White text on green background
            } else if (this.type === 'removeDiscard') {
                symbol = '-1';
                symbolColor = '#FFFFFF'; // White text on red background
            } else if (this.type === 'removeHandSize') {
                symbol = '-1';
                symbolColor = '#FFFFFF'; // White text on blue background
            } else if (this.type === 'removeCard') {
                symbol = '✂';
                symbolColor = '#FFFFFF'; // White text on purple background
            } else {
                symbol = '?';
                symbolColor = '#000000';
            }

            // Adjust vertical position for better centering
            const yOffset = this.type === 'price' || 
                           this.type === 'removeHand' || this.type === 'removeDiscard' ||
                           this.type === 'removeHandSize' || this.type === 'removeCard'
                           ? this.size * 0.08 : 0;

            // For removeCard type, rotate the scissors 45 degrees
            if (this.type === 'removeCard') {
                context.translate(x, y + yOffset);
                context.rotate(Math.PI / 4); // 45 degrees
                context.fillText(symbol, 2, 2);  // Shadow
                context.fillStyle = symbolColor;
                context.fillText(symbol, 0, 0);  // Main symbol
                context.rotate(-Math.PI / 4); // Reset rotation
                context.translate(-x, -(y + yOffset));
            } else {
                context.fillText(symbol, x + 2, y + 2 + yOffset);  // Shadow
                context.fillStyle = symbolColor;
                context.fillText(symbol, x, y + yOffset);  // Main symbol
            }
        }

        context.restore();
    }

    private getSuitSymbol(suit: Suit): string {
        switch (suit) {
            case 'hearts': return '♥';
            case 'diamonds': return '♦';
            case 'clubs': return '♣';
            case 'spades': return '♠';
            default: return '♠';
        }
    }

    public static getRandomType(): StickerType {
        const types: StickerType[] = [
            'suit', 'price', 'removeHand', 'removeDiscard', 'removeHandSize', 'removeCard',
            'flushHand', 'straightHand', 'fullHouseHand', 'pairHand', 'threeOfAKindHand', 'fourOfAKindHand',
            'twoPairHand', 'drawFaceDownRandom'
        ];
        const type = types[Math.floor(SeedUtils.seededRandom() * types.length)];
        
        if (type === 'suit') {
            const suits: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
            const suit = suits[Math.floor(SeedUtils.seededRandom() * suits.length)];
            return type;
        }
        
        return type;
    }

    public static getNextGridPosition(existingPositions: number[]): number {
        // Only use positions 0 (top-left) and 5 (bottom-right)
        if (!existingPositions.includes(0)) {
            return 0;
        }
        if (!existingPositions.includes(5)) {
            return 5;
        }
        return 0; // Should never happen if we check MAX_SEALS before adding
    }
} 