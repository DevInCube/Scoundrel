import * as THREE from 'three';
import { CardMesh } from './types';

export class CardActionArea {
    private mesh: THREE.Mesh;
    private scene: THREE.Scene;
    private isEnabled: boolean = false;
    private isVisible: boolean = false;
    private position: THREE.Vector3;
    private size: THREE.Vector2;
    private actionName: string;
    private cardCondition: (card: CardMesh) => boolean;
    private actionCallback: (card: CardMesh) => void;
    private textTexture: THREE.CanvasTexture;
    private textCanvas: HTMLCanvasElement;

    public get visible(): boolean {
        return this.isVisible;
    }

    // Add public methods for checking conditions and performing actions
    public canPerformAction(card: CardMesh): boolean {
        return this.cardCondition(card);
    }

    public performAction(card: CardMesh): void {
        this.actionCallback(card);
    }

    public handleHover(position: THREE.Vector3): boolean {
        if (!this.isVisible) return false;

        // Check if the position is over this area
        const isOver = this.isPositionOverArea(position);
        this.setEnabled(isOver);
        return isOver;
    }

    public isOverArea(position: THREE.Vector3): boolean {
        if (!this.isVisible) return false;
        return this.isPositionOverArea(position);
    }

    constructor(
        scene: THREE.Scene,
        position: THREE.Vector3,
        size: THREE.Vector2,
        actionName: string,
        cardCondition: (card: CardMesh) => boolean,
        actionCallback: (card: CardMesh) => void
    ) {
        this.scene = scene;
        this.position = position;
        this.size = size;
        this.actionName = actionName;
        this.cardCondition = cardCondition;
        this.actionCallback = actionCallback;

        // Create canvas for text
        this.textCanvas = document.createElement('canvas');
        this.textCanvas.width = 512;
        this.textCanvas.height = 256;
        this.textTexture = new THREE.CanvasTexture(this.textCanvas);
        
        // Create the rectangular area with text
        const geometry = new THREE.PlaneGeometry(size.x, size.y);
        const material = new THREE.MeshBasicMaterial({
            color: 0x444444,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide,
            map: this.textTexture
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(position);
        this.mesh.visible = false;

        this.updateText();
        scene.add(this.mesh);
    }

    private updateText(): void {
        const context = this.textCanvas.getContext('2d')!;
        context.clearRect(0, 0, this.textCanvas.width, this.textCanvas.height);

        // Draw background
        context.fillStyle = '#2a2a2a';
        context.fillRect(0, 0, this.textCanvas.width, this.textCanvas.height);

        // Draw border
        context.strokeStyle = '#666666';
        context.lineWidth = 16;
        context.strokeRect(8, 8, this.textCanvas.width - 16, this.textCanvas.height - 16);

        // Set text properties
        context.fillStyle = 'white';
        context.font = 'bold 48px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';

        // Draw text in the center
        context.fillText(
            this.actionName,
            this.textCanvas.width / 2,
            this.textCanvas.height / 2
        );

        // Update texture
        this.textTexture.needsUpdate = true;
    }

    public handleDragStart(card: CardMesh): void {
        if (this.cardCondition(card)) {
            this.setVisible(true);
        }
    }

    public handleDragEnd(): void {
        this.setVisible(false);
        this.setEnabled(false);
    }

    public handleDragOver(card: CardMesh, position: THREE.Vector3): void {
        if (!this.isVisible || !this.cardCondition(card)) return;

        // Check if the card is over this area
        const isOver = this.isPositionOverArea(position);
        this.setEnabled(isOver);
    }

    public handleDrop(card: CardMesh, position: THREE.Vector3): boolean {
        if (!this.isEnabled || !this.isVisible || !this.cardCondition(card)) return false;

        if (this.isPositionOverArea(position)) {
            this.actionCallback(card);
            return true;
        }
        return false;
    }

    private isPositionOverArea(position: THREE.Vector3): boolean {
        const halfWidth = this.size.x / 2;
        const halfHeight = this.size.y / 2;
        
        return position.x >= this.position.x - halfWidth &&
               position.x <= this.position.x + halfWidth &&
               position.y >= this.position.y - halfHeight &&
               position.y <= this.position.y + halfHeight;
    }

    public setVisible(visible: boolean): void {
        this.isVisible = visible;
        this.mesh.visible = visible;
    }

    private setEnabled(enabled: boolean): void {
        if (this.isEnabled === enabled) return;
        
        this.isEnabled = enabled;
        const material = this.mesh.material as THREE.MeshBasicMaterial;
        
        if (enabled) {
            material.color.setHex(0x66aa66); // Green when enabled
            material.opacity = 0.8;
            // Redraw with green border when enabled
            const context = this.textCanvas.getContext('2d')!;
            context.strokeStyle = '#66aa66';
            context.lineWidth = 16;
            context.strokeRect(8, 8, this.textCanvas.width - 16, this.textCanvas.height - 16);
            this.textTexture.needsUpdate = true;
        } else {
            material.color.setHex(0x444444); // Gray when disabled
            material.opacity = 0.6;
            // Redraw with gray border when disabled
            const context = this.textCanvas.getContext('2d')!;
            context.strokeStyle = '#666666';
            context.lineWidth = 16;
            context.strokeRect(8, 8, this.textCanvas.width - 16, this.textCanvas.height - 16);
            this.textTexture.needsUpdate = true;
        }
    }
} 