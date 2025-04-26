// Background rendering for the GPU
export class BackgroundRenderer {
    constructor(gpu) {
        this.gpu = gpu;
        this.mmu = gpu.mmu;
    }
    
    renderBackground(scanline) {
        const lcdc = this.mmu.read(0xFF40);
        const scrollY = this.mmu.read(0xFF42);
        const scrollX = this.mmu.read(0xFF43);
        
        // Determine which background tile map to use (0x9800 or 0x9C00)
        const bgTileMapAddr = (lcdc & 0x08) ? 0x9C00 : 0x9800;
        
        // Determine which tile data table to use for background
        const bgWindowTileDataAddr = (lcdc & 0x10) ? 0x8000 : 0x8800;
        const signedTileIdentifiers = (bgWindowTileDataAddr === 0x8800);
        
        // Calculate which row of the background we're drawing
        const y = (scanline + scrollY) & 0xFF;
        const tileRow = Math.floor(y / 8);
        
        // Get the color palette
        const palette = this.gpu.paletteManager.getBackgroundPalette();
        
        // Render the scanline
        for (let x = 0; x < this.gpu.WIDTH; x++) {
            // Calculate which column of the background we're drawing
            const pixelX = (x + scrollX) & 0xFF;
            const tileCol = Math.floor(pixelX / 8);
            
            // Get the tile identifier from the tile map
            const tileMapAddr = bgTileMapAddr + tileRow * 32 + tileCol;
            let tileIdentifier = this.mmu.read(tileMapAddr);
            
            // If using the 0x8800 method, tile identifiers are signed (-128 to 127)
            if (signedTileIdentifiers) {
                tileIdentifier = (tileIdentifier & 0x80) ? tileIdentifier - 256 : tileIdentifier;
                tileIdentifier += 128; // Offset for the tile cache index
            }
            
            // Get the tile from the cache
            const tile = this.gpu.tileManager.getTile(tileIdentifier);
            
            // Get the specific pixel from the tile
            const tilePixelY = y % 8;
            const tilePixelX = pixelX % 8;
            const colorIndex = tile[tilePixelY * 8 + tilePixelX];
            
            // Calculate index in the framebuffer
            const fbIndex = (scanline * this.gpu.WIDTH + x) * 4;
            
            // Set pixel in the framebuffer
            const color = palette[colorIndex];
            this.gpu.framebuffer[fbIndex] = color[0];     // R
            this.gpu.framebuffer[fbIndex + 1] = color[1]; // G
            this.gpu.framebuffer[fbIndex + 2] = color[2]; // B
            this.gpu.framebuffer[fbIndex + 3] = color[3]; // A
        }
    }
}