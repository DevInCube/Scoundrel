import * as THREE from 'three';

export class CardBack {
    private static materialCache = new Map<string, THREE.Material>();

    public static getMaterial(style: string = 'default'): THREE.Material {
        const key = `back-${style}`;
        let material = CardBack.materialCache.get(key);
        
        if (!material) {
            material = CardBack.createMaterial(style);
            CardBack.materialCache.set(key, material);
        }
        
        return material;
    }

    private static createMaterial(style: string): THREE.Material {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 384;
        const context = canvas.getContext('2d')!;

        // Clear canvas
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Set background color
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

        // Draw playing card pattern
        CardBack.drawPlayingCardPattern(context);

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

    private static drawPlayingCardPattern(context: CanvasRenderingContext2D): void {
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
} 