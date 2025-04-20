export class SeedUtils {
    private static seed: number;
    private static onSeedChangeCallbacks: ((seed: string) => void)[] = [];

    private static generateRandomSeed(): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; // Only uppercase and numbers
        let result = '';
        for (let i = 0; i < 10; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    public static randomizeSeed(): string {
        const newSeed = this.generateRandomSeed();
        this.setSeed(newSeed);
        return newSeed;
    }

    public static setSeed(seed: string): void {
        // Convert to uppercase for case-insensitive comparison
        const upperSeed = seed.toUpperCase();
        
        if (upperSeed.length !== 10 || !/^[A-Z0-9]+$/.test(upperSeed)) {
            throw new Error('Seed must be a 10-character alphanumeric string');
        }
        
        let hash = 0;
        for (let i = 0; i < upperSeed.length; i++) {
            const char = upperSeed.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        this.seed = Math.abs(hash);

        // Notify all callbacks with uppercase seed
        this.onSeedChangeCallbacks.forEach(callback => callback(upperSeed));
    }

    public static onSeedChange(callback: (seed: string) => void): void {
        this.onSeedChangeCallbacks.push(callback);
    }

    public static seededRandom(): number {
        const a = 1664525;
        const c = 1013904223;
        const m = Math.pow(2, 32);

        this.seed = (a * this.seed + c) % m;
        return this.seed / m;
    }

    public static seededShuffle<T>(array: T[]): T[] {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(this.seededRandom() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }
}