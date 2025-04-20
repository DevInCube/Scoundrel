import * as THREE from 'three';
import { SeedUtils } from './SeedUtils';

export class CardBack {
  private static materialCache = new Map<string, THREE.Material>();

  public static getMaterial(style: string = 'default', isArcana: boolean = false, isZodiac: boolean = false, isPack: boolean = false): THREE.Material {
    const key = `back-${style}-${isArcana}-${isZodiac}-${isPack}`;
    let material = CardBack.materialCache.get(key);
    
    if (!material) {
      material = CardBack.createMaterial(style, isArcana, isZodiac, isPack);
      CardBack.materialCache.set(key, material);
    }
    
    return material;
  }

  private static createMaterial(style: string, isArcana: boolean, isZodiac: boolean, isPack: boolean): THREE.Material {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const context = canvas.getContext('2d')!;

    // Clear canvas with transparency
    context.clearRect(0, 0, canvas.width, canvas.height);

    // Draw rounded rectangle for card background
    context.fillStyle = isPack ? '#4A148C' : isZodiac ? '#00008B' : isArcana ? '#C0C0C0' : 'white';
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

    if (isPack) {
      CardBack.drawPackPattern(context);
    } else if (isZodiac) {
      CardBack.drawZodiacPattern(context);
    } else if (isArcana) {
      CardBack.drawMajorArcanaPattern(context);
    } else {
      CardBack.drawMinorArcanaPattern(context);
    }

    const texture = new THREE.CanvasTexture(canvas);
    return new THREE.MeshBasicMaterial({ 
      map: texture, 
      side: THREE.DoubleSide,
      transparent: true,
      depthTest: false
    });
  }

  private static drawMinorArcanaPattern(context: CanvasRenderingContext2D): void {
    const lineSpacing = 15;
    const lineWidth = 2;
    const patternPadding = 15;
    const patternColor = '#216693';
    const lineColor = 'white';
    
    // Draw filled rectangle with rounded corners for pattern background
    const patternCornerRadius = 15;
    context.fillStyle = patternColor;
    context.strokeStyle = patternColor;
    context.lineWidth = 8;
    
    // Draw pattern background
    CardBack.drawPatternBackground(context, patternPadding, patternCornerRadius);

    // Draw diagonal lines
    context.save();
    CardBack.createPatternClip(context, patternPadding, patternCornerRadius);
    CardBack.drawDiagonalLines(context, lineSpacing, lineWidth, lineColor);
    context.restore();
  }

  private static drawMajorArcanaPattern(context: CanvasRenderingContext2D): void {
    const patternPadding = 15;
    const patternCornerRadius = 15;
    const centerX = context.canvas.width / 2;
    const centerY = context.canvas.height / 2;

    // Draw outer card background
    context.fillStyle = '#C0C0C0';
    const cornerRadius = 20;
    context.beginPath();
    context.moveTo(cornerRadius, 0);
    context.lineTo(context.canvas.width - cornerRadius, 0);
    context.quadraticCurveTo(context.canvas.width, 0, context.canvas.width, cornerRadius);
    context.lineTo(context.canvas.width, context.canvas.height - cornerRadius);
    context.quadraticCurveTo(context.canvas.width, context.canvas.height, context.canvas.width - cornerRadius, context.canvas.height);
    context.lineTo(cornerRadius, context.canvas.height);
    context.quadraticCurveTo(0, context.canvas.height, 0, context.canvas.height - cornerRadius);
    context.lineTo(0, cornerRadius);
    context.quadraticCurveTo(0, 0, cornerRadius, 0);
    context.closePath();
    context.fill();

    // Draw inner rectangle pattern background
    context.fillStyle = '#5e0087';  // Deep purple background for the rectangle
    context.strokeStyle = '#5e0087';
    context.lineWidth = 8;
    CardBack.drawPatternBackground(context, patternPadding, patternCornerRadius);

    // Create clipping region
    context.save();
    CardBack.createPatternClip(context, patternPadding, patternCornerRadius);

    // Draw main diagonal lines
    context.strokeStyle = '#C0C0C0';  // Silver lines
    context.lineWidth = 2;
    CardBack.drawDiagonalLines(context, 30, 2, '#C0C0C0');

    // Draw secondary diagonal lines
    context.strokeStyle = '#C0C0C0';
    context.lineWidth = 1;
    CardBack.drawDiagonalLines(context, 15, 1, '#C0C0C0', 0.3);

    // Draw central circle - increased size from 1/6 to 1/3 of canvas width
    const radius = context.canvas.width / 3;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.strokeStyle = '#C0C0C0';
    context.lineWidth = 3;
    context.stroke();

    // Draw inner circle - maintained 0.7 ratio to outer circle
    context.beginPath();
    context.arc(centerX, centerY, radius * 0.7, 0, Math.PI * 2);
    context.stroke();

    // Draw star pattern - adjusted sizes to match larger circles
    const points = 12;
    const innerRadius = radius * 0.4;
    const outerRadius = radius * 0.9;
    
    context.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i * Math.PI) / points;
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;
      if (i === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
    context.stroke();

    context.restore();
  }

  private static drawPatternBackground(
    context: CanvasRenderingContext2D,
    padding: number,
    cornerRadius: number
  ): void {
    context.beginPath();
    context.moveTo(padding + cornerRadius, padding);
    context.lineTo(context.canvas.width - padding - cornerRadius, padding);
    context.quadraticCurveTo(context.canvas.width - padding, padding, context.canvas.width - padding, padding + cornerRadius);
    context.lineTo(context.canvas.width - padding, context.canvas.height - padding - cornerRadius);
    context.quadraticCurveTo(context.canvas.width - padding, context.canvas.height - padding, context.canvas.width - padding - cornerRadius, context.canvas.height - padding);
    context.lineTo(padding + cornerRadius, context.canvas.height - padding);
    context.quadraticCurveTo(padding, context.canvas.height - padding, padding, context.canvas.height - padding - cornerRadius);
    context.lineTo(padding, padding + cornerRadius);
    context.quadraticCurveTo(padding, padding, padding + cornerRadius, padding);
    context.closePath();
    context.fill();
    context.stroke();
  }

  private static createPatternClip(
    context: CanvasRenderingContext2D,
    padding: number,
    cornerRadius: number
  ): void {
    context.beginPath();
    context.moveTo(padding + cornerRadius, padding);
    context.lineTo(context.canvas.width - padding - cornerRadius, padding);
    context.quadraticCurveTo(context.canvas.width - padding, padding, context.canvas.width - padding, padding + cornerRadius);
    context.lineTo(context.canvas.width - padding, context.canvas.height - padding - cornerRadius);
    context.quadraticCurveTo(context.canvas.width - padding, context.canvas.height - padding, context.canvas.width - padding - cornerRadius, context.canvas.height - padding);
    context.lineTo(padding + cornerRadius, context.canvas.height - padding);
    context.quadraticCurveTo(padding, context.canvas.height - padding, padding, context.canvas.height - padding - cornerRadius);
    context.lineTo(padding, padding + cornerRadius);
    context.quadraticCurveTo(padding, padding, padding + cornerRadius, padding);
    context.closePath();
    context.clip();
  }

  private static drawDiagonalLines(
    context: CanvasRenderingContext2D,
    spacing: number,
    width: number,
    color: string,
    alpha: number = 1
  ): void {
    const canvas = context.canvas;
    context.strokeStyle = color;
    context.lineWidth = width;
    if (alpha !== 1) {
      context.globalAlpha = alpha;
    }
    
    // Draw first set of diagonal lines (top-left to bottom-right)
    context.beginPath();
    for (let x = -canvas.height; x < canvas.width + canvas.height; x += spacing) {
      context.moveTo(x, 0);
      context.lineTo(x + canvas.height, canvas.height);
    }
    context.stroke();

    // Draw perpendicular diagonal lines (top-right to bottom-left)
    context.beginPath();
    for (let x = 0; x < canvas.width + canvas.height; x += spacing) {
      context.moveTo(x, 0);
      context.lineTo(x - canvas.height, canvas.height);
    }
    context.stroke();

    if (alpha !== 1) {
      context.globalAlpha = 1;
    }
  }

  private static drawZodiacPattern(context: CanvasRenderingContext2D): void {
    const patternPadding = 15;
    const patternCornerRadius = 15;
    const centerX = context.canvas.width / 2;
    const centerY = context.canvas.height / 2;

    // Draw white background with padding (like other card backs)
    context.fillStyle = 'white';
    const cornerRadius = 20;
    context.beginPath();
    context.moveTo(cornerRadius, 0);
    context.lineTo(context.canvas.width - cornerRadius, 0);
    context.quadraticCurveTo(context.canvas.width, 0, context.canvas.width, cornerRadius);
    context.lineTo(context.canvas.width, context.canvas.height - cornerRadius);
    context.quadraticCurveTo(context.canvas.width, context.canvas.height, context.canvas.width - cornerRadius, context.canvas.height);
    context.lineTo(cornerRadius, context.canvas.height);
    context.quadraticCurveTo(0, context.canvas.height, 0, context.canvas.height - cornerRadius);
    context.lineTo(0, cornerRadius);
    context.quadraticCurveTo(0, 0, cornerRadius, 0);
    context.closePath();
    context.fill();

    // Draw pattern background (black rectangle)
    context.fillStyle = '#000000';
    context.strokeStyle = '#000000';
    context.lineWidth = 8;
    CardBack.drawPatternBackground(context, patternPadding, patternCornerRadius);

    // Create clipping region for the pattern
    context.save();
    CardBack.createPatternClip(context, patternPadding, patternCornerRadius);

    // Draw diagonal lines of stars
    const starSpacing = 40;
    const starSize = 12;
    context.fillStyle = '#FFFFFF';  // White color for stars

    // Draw diagonal lines of stars (like the line pattern in other backs)
    for (let x = -context.canvas.width; x < context.canvas.width * 2; x += starSpacing) {
      for (let y = -starSpacing; y < context.canvas.height + starSpacing; y += starSpacing) {
        // Offset every other row
        const offset = Math.floor(y / starSpacing) % 2 === 0 ? 0 : starSpacing / 2;
        const starX = x + offset;
        
        // Draw star at position
        CardBack.drawZodiacStar(context, starX, y, starSize);
        context.fill();
      }
    }

    // Draw central decorative elements
    const centerStarSize = context.canvas.width / 4;
    
    // Draw outer circle
    context.beginPath();
    context.arc(centerX, centerY, centerStarSize * 0.8, 0, Math.PI * 2);
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 2;
    context.stroke();

    // Draw inner circle
    context.beginPath();
    context.arc(centerX, centerY, centerStarSize * 0.6, 0, Math.PI * 2);
    context.stroke();

    // Draw large central star
    context.lineWidth = 3;
    CardBack.drawZodiacStar(context, centerX, centerY, centerStarSize);
    context.stroke();
    
    // Draw smaller star inside
    CardBack.drawZodiacStar(context, centerX, centerY, centerStarSize * 0.5);
    context.stroke();

    context.restore();
  }

  private static drawZodiacStar(context: CanvasRenderingContext2D, centerX: number, centerY: number, size: number): void {
    const outerRadius = size / 2;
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

  private static drawPackPattern(context: CanvasRenderingContext2D): void {
    const patternPadding = 15;
    const patternCornerRadius = 15;
    const centerX = context.canvas.width / 2;
    const centerY = context.canvas.height / 2;

    // Draw pattern background
    context.fillStyle = '#4A148C';
    context.strokeStyle = '#4A148C';
    context.lineWidth = 8;
    CardBack.drawPatternBackground(context, patternPadding, patternCornerRadius);

    // Create clipping region for the pattern
    context.save();
    CardBack.createPatternClip(context, patternPadding, patternCornerRadius);

    // Draw hexagonal grid pattern
    const hexSize = 30;
    const hexHeight = hexSize * Math.sqrt(3);
    const hexWidth = hexSize * 2;
    const rows = Math.ceil(context.canvas.height / hexHeight) + 1;
    const cols = Math.ceil(context.canvas.width / (hexWidth * 0.75)) + 1;

    context.strokeStyle = '#7B1FA2';
    context.lineWidth = 2;

    for (let row = -1; row < rows; row++) {
      for (let col = -1; col < cols; col++) {
        const x = col * hexWidth * 0.75;
        const y = row * hexHeight + (col % 2) * (hexHeight / 2);
        
        context.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3;
          const hx = x + hexSize * Math.cos(angle);
          const hy = y + hexSize * Math.sin(angle);
          if (i === 0) {
            context.moveTo(hx, hy);
          } else {
            context.lineTo(hx, hy);
          }
        }
        context.closePath();
        context.stroke();
      }
    }

    // Draw central decorative element
    const centerHexSize = context.canvas.width / 4;
    context.strokeStyle = '#9C27B0';
    context.lineWidth = 4;

    // Outer hexagon
    context.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x = centerX + centerHexSize * Math.cos(angle);
      const y = centerY + centerHexSize * Math.sin(angle);
      if (i === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
    context.stroke();

    // Inner hexagon
    const innerHexSize = centerHexSize * 0.6;
    context.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x = centerX + innerHexSize * Math.cos(angle);
      const y = centerY + innerHexSize * Math.sin(angle);
      if (i === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
    context.stroke();

    // Connecting lines
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x1 = centerX + centerHexSize * Math.cos(angle);
      const y1 = centerY + centerHexSize * Math.sin(angle);
      const x2 = centerX + innerHexSize * Math.cos(angle);
      const y2 = centerY + innerHexSize * Math.sin(angle);
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
    }

    context.restore();
  }
} 