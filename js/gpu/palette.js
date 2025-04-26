// Palette management for the GPU
export class PaletteManager {
    constructor(gpu) {
        this.gpu = gpu;
        this.mmu = gpu.mmu;
        
        // Palette conversion from Game Boy colors (0-3) to RGBA
        this.colorPalettes = {
            bgp: [  // Background palette
                [0x9B, 0xBC, 0x0F, 0xFF],  // Lightest green
                [0x8B, 0xAC, 0x0F, 0xFF],  // Light green
                [0x30, 0x62, 0x30, 0xFF],  // Dark green
                [0x0F, 0x38, 0x0F, 0xFF]   // Darkest green
            ],
            obp0: [ // Object Palette 0
                [0x9B, 0xBC, 0x0F, 0xFF],
                [0x8B, 0xAC, 0x0F, 0xFF],
                [0x30, 0x62, 0x30, 0xFF],
                [0x0F, 0x38, 0x0F, 0xFF]
            ],
            obp1: [ // Object Palette 1
                [0x9B, 0xBC, 0x0F, 0xFF],
                [0x8B, 0xAC, 0x0F, 0xFF],
                [0x30, 0x62, 0x30, 0xFF],
                [0x0F, 0x38, 0x0F, 0xFF]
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
        const bgpValue = this.mmu.read(0xFF47);
        return this.updatePalette('bgp', bgpValue);
    }
    
    getSpritePalette0() {
        const obp0Value = this.mmu.read(0xFF48);
        return this.updatePalette('obp0', obp0Value);
    }
    
    getSpritePalette1() {
        const obp1Value = this.mmu.read(0xFF49);
        return this.updatePalette('obp1', obp1Value);
    }
}