// Palette management for the GPU
export class PaletteManager {
    constructor(gpu) {
        this.gpu = gpu;
        this.mmu = gpu.mmu;
        
        // Palette conversion from Game Boy colors (0-3) to RGBA
        this.colorPalettes = {
            bgp: [  // Background palette
                [155, 188, 15, 255],  // Lightest green
                [139, 172, 15, 255],  // Light green
                [48, 98, 48, 255],    // Dark green
                [15, 56, 15, 255]     // Darkest green
            ],
            obp0: [ // Object Palette 0
                [155, 188, 15, 255],
                [139, 172, 15, 255],
                [48, 98, 48, 255],
                [15, 56, 15, 255]
            ],
            obp1: [ // Object Palette 1
                [155, 188, 15, 255],
                [139, 172, 15, 255],
                [48, 98, 48, 255],
                [15, 56, 15, 255]
            ]
        };
    }
    
    getDefaultColor() {
        return this.colorPalettes.bgp[0]; // Lightest green
    }
    
    updatePalette(paletteName, paletteValue) {
        const palette = [];
        
        // Each 2 bits in the palette value represent a color
        for (let i = 0; i < 4; i++) {
            const colorIndex = (paletteValue >> (i * 2)) & 0x03;
            palette[i] = this.colorPalettes[paletteName][colorIndex];
        }
        
        return palette;
    }
    
    getBackgroundPalette() {
        if (!this.mmu) return this.colorPalettes.bgp;
        const bgpValue = this.mmu.read(0xFF47);
        return this.updatePalette('bgp', bgpValue);
    }
    
    getSpritePalette0() {
        if (!this.mmu) return this.colorPalettes.obp0;
        const obp0Value = this.mmu.read(0xFF48);
        return this.updatePalette('obp0', obp0Value);
    }
    
    getSpritePalette1() {
        if (!this.mmu) return this.colorPalettes.obp1;
        const obp1Value = this.mmu.read(0xFF49);
        return this.updatePalette('obp1', obp1Value);
    }
}