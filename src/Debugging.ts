export class Debugging {
    private static instance: Debugging;
    private isDebugMode: boolean = false;
    private listeners: ((enabled: boolean) => void)[] = [];

    private constructor() {}

    public static getInstance(): Debugging {
        if (!Debugging.instance) {
            Debugging.instance = new Debugging();
        }
        return Debugging.instance;
    }

    public isDebugEnabled(): boolean {
        return this.isDebugMode;
    }

    public toggleDebugMode(): void {
        this.isDebugMode = !this.isDebugMode;
        this.notifyListeners();
    }

    public setDebugMode(enabled: boolean): void {
        if (this.isDebugMode !== enabled) {
            this.isDebugMode = enabled;
            this.notifyListeners();
        }
    }

    public subscribe(listener: (enabled: boolean) => void): void {
        this.listeners.push(listener);
        // Immediately notify the new listener of current state
        listener(this.isDebugMode);
    }

    public unsubscribe(listener: (enabled: boolean) => void): void {
        const index = this.listeners.indexOf(listener);
        if (index > -1) {
            this.listeners.splice(index, 1);
        }
    }

    private notifyListeners(): void {
        this.listeners.forEach(listener => listener(this.isDebugMode));
    }
} 