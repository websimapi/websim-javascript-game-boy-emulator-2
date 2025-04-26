// Sprite rendering for the GPU
export class SpriteRenderer {
    constructor(gpu) {
        this.gpu = gpu;
        this.mmu = gpu.mmu;
    }
    
    renderSprites(scanline) {
        const lcdc = this.mmu.read(0xFF40);
        
        // Update sprite palettes
        const obp0 = this.gpu.paletteManager.getSpritePalette0();
        const obp1 = this.gpu.paletteManager.getSpritePalette1();
        
        // Check sprite size (8x8 or 8x16)
        const spriteHeight = (lcdc & 0x04) ? 16 : 8;
        
        // Find sprites that are visible on this scanline
        // A maximum of 10 sprites can be displayed per scanline
        const visibleSprites = [];
        
        // Loop through all sprites in OAM (40 sprites total)
        for (let i = 0; i < 40; i++) {
            const spriteAddr = 0xFE00 + (i * 4);
            
            // Read sprite attributes
            const spriteY = this.mmu.read(spriteAddr) - 16;     // Y position (offset by 16)
            const spriteX = this.mmu.read(spriteAddr + 1) - 8;  // X position (offset by 8)
            const tileIndex = this.mmu.read(spriteAddr + 2);     // Tile index
            const attributes = this.mmu.read(spriteAddr + 3);    // Attributes
            
            // Skip if sprite is off screen
            if (spriteX <= -8 || spriteX >= this.gpu.WIDTH || spriteY <= -spriteHeight || spriteY >= this.gpu.HEIGHT) {
                continue;
            }
            
            // Check if the sprite is on this scanline
            if (scanline >= spriteY && scanline < spriteY + spriteHeight) {
                visibleSprites.push({
                    x: spriteX,
                    y: spriteY,
                    tileIndex: tileIndex & (spriteHeight === 16 ? 0xFE : 0xFF), // For 8x16, bit 0 is ignored
                    attributes: attributes,
                    oamIndex: i
                });
                
                // Maximum 10 sprites per scanline
                if (visibleSprites.length === 10) {
                    break;
                }
            }
        }
        
        // Sort sprites by x-coordinate (lower x-coord has priority)
        // If x-coords are the same, the one with lower OAM index has priority
        visibleSprites.sort((a, b) => {
            if (a.x === b.x) {
                return a.oamIndex - b.oamIndex;
            }
            return a.x - b.x;
        });
        
        // Render sprites in order
        for (const sprite of visibleSprites) {
            // Get sprite flags
            const usePalette1 = (sprite.attributes & 0x10) !== 0;
            const xFlip = (sprite.attributes & 0x20) !== 0;
            const yFlip = (sprite.attributes & 0x40) !== 0;
            const behindBg = (sprite.attributes & 0x80) !== 0;
            
            // Get correct palette
            const palette = usePalette1 ? obp1 : obp0;
            
            // Calculate the row of the sprite to draw
            let y = scanline - sprite.y;
            if (yFlip) {
                y = spriteHeight - 1 - y;
            }
            
            // Get the tile index
            let tileIndex = sprite.tileIndex;
            if (spriteHeight === 16) {
                // For 8x16 sprites, we need to use the second tile if in the bottom half
                if (y >= 8) {
                    tileIndex++;
                    y -= 8;
                }
            }
            
            // Get the tile from the cache
            const tile = this.gpu.tileManager.getTile(tileIndex);
            
            // Draw the sprite row
            for (let x = 0; x < 8; x++) {
                // Skip if off screen
                if (sprite.x + x < 0 || sprite.x + x >= this.gpu.WIDTH) {
                    continue;
                }
                
                // Apply x-flip if enabled
                const pixelX = xFlip ? 7 - x : x;
                
                // Get color index
                const colorIndex = tile[y * 8 + pixelX];
                
                // Skip transparent pixels (color index 0)
                if (colorIndex === 0) {
                    continue;
                }
                
                // Calculate index in the framebuffer
                const fbIndex = (scanline * this.gpu.WIDTH + sprite.x + x) * 4;
                
                // Skip if sprite is behind background and background color is not transparent
                if (behindBg) {
                    // Check if the background is color 0 (transparent)
                    const bgR = this.gpu.framebuffer[fbIndex];
                    const bgG = this.gpu.framebuffer[fbIndex + 1];
                    const bgB = this.gpu.framebuffer[fbIndex + 2];
                    const defaultColor = this.gpu.paletteManager.getDefaultColor();
                    
                    // Skip if the background is not the first palette color
                    if (bgR !== defaultColor[0] || bgG !== defaultColor[1] || bgB !== defaultColor[2]) {
                        continue;
                    }
                }
                
                // Set pixel in the framebuffer
                const color = palette[colorIndex];
                this.gpu.framebuffer[fbIndex] = color[0];     // R
                this.gpu.framebuffer[fbIndex + 1] = color[1]; // G
                this.gpu.framebuffer[fbIndex + 2] = color[2]; // B
                this.gpu.framebuffer[fbIndex + 3] = color[3]; // A
            }
        }
    }
}