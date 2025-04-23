import { SeedUtils } from './SeedUtils';

/**
 * Manages game seed functionality including URL synchronization
 */
export class SeedManager {
    private static instance: SeedManager;
    private seedDisplay: { setText: (text: string) => void };

    private constructor(seedDisplay: { setText: (text: string) => void }) {
        this.seedDisplay = seedDisplay;
        
        // Initialize with URL seed if present
        const urlSeed = this.getSeedFromURL();
        if (urlSeed) {
            SeedUtils.setSeed(urlSeed);
            this.seedDisplay.setText(`Seed: ${urlSeed}`);
        } else {
            SeedUtils.randomizeSeed();
            const initialSeed = this.seedDisplay.getText().replace('Seed: ', '');
            this.updateURLWithSeed(initialSeed);
        }
    }

    public static initialize(seedDisplay: { setText: (text: string) => void }): SeedManager {
        if (!SeedManager.instance) {
            SeedManager.instance = new SeedManager(seedDisplay);
        }
        return SeedManager.instance;
    }

    public static getInstance(): SeedManager {
        if (!SeedManager.instance) {
            throw new Error('SeedManager must be initialized first');
        }
        return SeedManager.instance;
    }

    /**
     * Updates the URL with the current seed value
     */
    public updateURLWithSeed(seed: string): void {
        const url = new URL(window.location.href);
        url.searchParams.set('seed', seed);
        window.history.replaceState({}, '', url.toString());
    }

    /**
     * Gets the seed from the URL if present
     */
    public getSeedFromURL(): string | null {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('seed');
    }

    /**
     * Generates a new random seed and updates both URL and display
     */
    public generateNewSeed(): void {
        SeedUtils.randomizeSeed();
        const newSeed = this.seedDisplay.getText().replace('Seed: ', '');
        this.updateURLWithSeed(newSeed);
    }

    /**
     * Sets a specific seed and updates both URL and display
     */
    public setSeed(seed: string): void {
        SeedUtils.setSeed(seed);
        this.updateURLWithSeed(seed);
    }
} 