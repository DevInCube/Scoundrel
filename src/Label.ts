export class Label {
  private element: HTMLDivElement;

  constructor(options: {
    text?: string;
    position?: { top?: string; left?: string; right?: string; bottom?: string };
    style?: {
      backgroundColor?: string;
      color?: string;
      padding?: string;
      fontFamily?: string;
      fontSize?: string;
      borderRadius?: string;
      transform?: string;
    };
  } = {}) {
    this.element = document.createElement('div');
    this.element.style.position = 'fixed';
    
    // Apply position
    if (options.position) {
      if (options.position.top) this.element.style.top = options.position.top;
      if (options.position.left) this.element.style.left = options.position.left;
      if (options.position.right) this.element.style.right = options.position.right;
      if (options.position.bottom) this.element.style.bottom = options.position.bottom;
    }

    // Apply default styles
    const defaultStyle = {
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      color: 'white',
      padding: '8px 16px',
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      borderRadius: '4px',
      transform: 'translateX(-50%)'
    };

    // Merge default styles with provided styles
    const finalStyle = { ...defaultStyle, ...options.style };
    Object.assign(this.element.style, finalStyle);

    // Set initial text if provided
    if (options.text) {
      this.setText(options.text);
    }

    // Hide by default
    this.hide();

    // Add to document
    document.body.appendChild(this.element);
  }

  setText(text: string) {
    this.element.textContent = text;
  }

  getText(): string {
    return this.element.textContent || '';
  }

  setPosition(position: { top?: string; left?: string; right?: string; bottom?: string }) {
    if (position.top) this.element.style.top = position.top;
    if (position.left) this.element.style.left = position.left;
    if (position.right) this.element.style.right = position.right;
    if (position.bottom) this.element.style.bottom = position.bottom;
  }

  show() {
    this.element.style.display = 'block';
  }

  hide() {
    this.element.style.display = 'none';
  }

  remove() {
    document.body.removeChild(this.element);
  }
} 