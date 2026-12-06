export type PlayOptions = {
    volume?: number;
    rate?: number;
    delay?: number;
};
export type UiSoundOptions = {
    base?: string;
    sounds?: {
        [name: string]: string;
    };
    volume?: number;
};
export type RatchetOptions = {
    sound?: string;
    minRate?: number;
    maxRate?: number;
    dragSpeed?: number;
    scrollSpeed?: number;
    dragFrom?: number;
    scrollFrom?: number;
    curve?: number;
    volume?: number;
    fadeIn?: number;
    fadeOut?: number;
    scroll?: boolean;
};
export type Ratchet = {
    drag(speed: number): void;
    destroy(): void;
};
export declare const uiSoundNames: readonly string[];
export declare function setUiSoundMuted(value: boolean): void;
export declare function isUiSoundMuted(): boolean;
export declare function setUiSoundVolume(value: number): void;
export declare function playUiSound(name: string, options?: PlayOptions): {
    stop(): void;
} | null;
export declare function initUiSound(options?: UiSoundOptions): () => void;
export declare function ratchetSound(element: Element, options?: RatchetOptions): Ratchet;
