import * as THREE from 'three';

export class Button extends THREE.Mesh {
  private text: string;
  private color?: string;
  private isEnabled: boolean = true;
  private isHovered: boolean = false;
  private onClick?: () => void;
  private enabledCondition?: () => boolean;

  constructor(
    text: string, 
    width: number,
    height: number,
    color?: string,
    onClick?: () => void,
    enabledCondition?: () => boolean
  ) {
    const geometry = new THREE.PlaneGeometry(width, height);
    const material = Button.createMaterial(text, false, true, color);
    super(geometry, material);
    
    this.text = text;
    this.color = color;
    this.onClick = onClick;
    this.enabledCondition = enabledCondition;
    
    // Set default z-index for buttons
    this.position.z = 0.1;

    // Check initial enabled state
    if (this.enabledCondition) {
      this.isEnabled = this.enabledCondition();
      this.material = Button.createMaterial(this.text, false, this.isEnabled, this.color);
    }
  }

  private static createMaterial(text: string, isHovered: boolean = false, isEnabled: boolean = true, color?: string): THREE.Material {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext('2d')!;

    // Draw button background
    if (color) {
      context.fillStyle = isEnabled ? (isHovered ? Button.adjustColor(color, 20) : color) : '#999999';
    } else {
      context.fillStyle = isEnabled ? (isHovered ? '#4CAF50' : '#2E7D32') : '#999999';
    }
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Add border
    context.strokeStyle = isEnabled ? '#0A280A' : '#666666';
    context.lineWidth = 8;
    context.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    // Set up text style
    context.font = 'bold 48px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const textX = canvas.width / 2;
    const textY = canvas.height / 2;

    // Draw text outline
    context.strokeStyle = 'black';
    context.lineWidth = 8;
    context.lineJoin = 'round';
    context.strokeText(text, textX, textY);

    // Draw text fill
    context.fillStyle = isEnabled ? 'white' : '#CCCCCC';
    context.fillText(text, textX, textY);

    const texture = new THREE.CanvasTexture(canvas);
    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    });
  }

  private static adjustColor(color: string, amount: number): string {
    const hex = color.replace('#', '');
    const r = Math.max(0, Math.min(255, parseInt(hex.substring(0, 2), 16) + amount));
    const g = Math.max(0, Math.min(255, parseInt(hex.substring(2, 4), 16) + amount));
    const b = Math.max(0, Math.min(255, parseInt(hex.substring(4, 6), 16) + amount));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  setPosition(x: number, y: number): void {
    this.position.set(x, y, this.position.z);
  }

  updateState(isHovered: boolean): void {
    this.isHovered = isHovered;
    this.isEnabled = this.enabledCondition ? this.enabledCondition() : true;
    this.material = Button.createMaterial(this.text, isHovered, this.isEnabled, this.color);
  }

  handleClick(): void {
    if (this.isEnabled && this.onClick) {
      this.onClick();
    }
  }

  isIntersecting(raycaster: THREE.Raycaster): boolean {
    return raycaster.intersectObject(this).length > 0;
  }
} 