// Window rendering for the GPU
export class WindowRenderer {
    constructor(gpu) {
        this.gpu = gpu;
        this.mmu = gpu.mmu;
    }
    
    renderWindow(scanline) {
        const lcdc = this.mmu.read(0xFF40);
        const windowY = this.mmu.read(0xFF4A);
        const windowX = this.mmu.read(0xFF4B) - 7; // WX is offset by 7
        
        // Skip if window is off screen
        if (windowX >= this.gpu.WIDTH || scanline < windowY) {
            return;
        }
        
        // Determine which window tile map to use (0x9800 or 0x9C00)
        const winTileMapAddr = (lcdc & 0x40) ? 0x9C00 : 0x9800;
        
        // Determine which tile data table to use for window
        const bgWindowTileDataAddr = (lcdc & 0x10) ? 0x8000 : 0x8800;
        const signedTileIdentifiers = (bgWindowTileDataAddr === 0x8800);
        
        // Calculate which row of the window we're drawing
        const y = scanline - windowY;
        const tileRow = Math.floor(y / 8);
        
        // Get the color palette
        const palette = this.gpu.paletteManager.getBackgroundPalette();
        
        // Render the window portion of the scanline
        for (let x = Math.max(0, windowX); x < this.gpu.WIDTH; x++) {
            // Calculate which column of the window we're drawing
            const pixelX = x - windowX;
            const tileCol = Math.floor(pixelX / 8);
            
            // Get the tile identifier from the tile map
            const tileMapAddr = winTileMapAddr + tileRow * 32 + tileCol;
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