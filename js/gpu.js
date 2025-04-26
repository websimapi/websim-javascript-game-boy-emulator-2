import { testBit, logger } from 'utils';

export class GPU {
    constructor(mmu, ctx) {
        this.mmu = mmu;
        this.ctx = ctx;
        
        // Screen dimensions
        this.WIDTH = 160;
        this.HEIGHT = 144;
        
        // Framebuffer - 160x144 pixels array for rendering
        this.framebuffer = new Uint8ClampedArray(this.WIDTH * this.HEIGHT * 4);
        
        // Image data object for efficient canvas rendering
        this.imageData = new ImageData(this.framebuffer, this.WIDTH, this.HEIGHT);
        
        // GPU modes:
        // 0: H-Blank
        // 1: V-Blank
        // 2: OAM scan
        // 3: Drawing pixels
        this.mode = 0;
        
        // Scanline counter
        this.scanline = 0;
        
        // Counter for timing
        this.modeClock = 0;
        
        // Tile cache - to avoid recalculating tile data
        this.tileCache = new Array(384); // 384 tiles (3 banks of 128 tiles)
        for (let i = 0; i < 384; i++) {
            this.tileCache[i] = new Uint8Array(8 * 8); // 8x8 pixels per tile
        }
        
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
        
        // Callbacks for interrupts
        this.onVBlank = null;
        this.onStat = null;
        
        // Initialize basic state but DON'T build tile cache yet
        this.clearFramebuffer();
        this.mode = 0;
        this.scanline = 0;
        this.modeClock = 0;
    }
    
    reset() {
        // Clear framebuffer
        this.clearFramebuffer();
        
        // Reset state
        this.mode = 0;
        this.scanline = 0;
        this.modeClock = 0;
        
        // Rebuild tile cache
        this.buildTileCache();
    }
    
    clearFramebuffer() {
        // Fill framebuffer with default background color
        const color = this.colorPalettes.bgp[0]; // Lightest green
        
        for (let i = 0; i < this.WIDTH * this.HEIGHT; i++) {
            const idx = i * 4;
            this.framebuffer[idx] = color[0];     // R
            this.framebuffer[idx + 1] = color[1]; // G
            this.framebuffer[idx + 2] = color[2]; // B
            this.framebuffer[idx + 3] = color[3]; // A
        }
        
        // Update canvas
        this.ctx.putImageData(this.imageData, 0, 0);
    }
    
    // Build the tile cache from VRAM
    buildTileCache() {
        // Each tile is 16 bytes, representing an 8x8 grid of 2-bit pixels
        for (let tileIdx = 0; tileIdx < 384; tileIdx++) {
            const tileAddr = 0x8000 + (tileIdx * 16);
            this.updateTileInCache(tileIdx, tileAddr);
        }
    }
    
    // Update a single tile in the cache
    updateTileInCache(tileIdx, tileAddr) {
        const tile = this.tileCache[tileIdx];
        
        // Each tile is 8x8 pixels, with 2 bits per pixel
        // The bits are stored in two separate bytes - lower bit and upper bit
        for (let y = 0; y < 8; y++) {
            const addr = tileAddr + (y * 2);
            const lowByte = this.mmu.read(addr);
            const highByte = this.mmu.read(addr + 1);
            
            for (let x = 0; x < 8; x++) {
                // Calculate pixel value (0-3)
                const lowBit = (lowByte >> (7 - x)) & 1;
                const highBit = (highByte >> (7 - x)) & 1;
                const pixelValue = (highBit << 1) | lowBit;
                
                // Store in the tile cache
                tile[y * 8 + x] = pixelValue;
            }
        }
    }
    
    // Update tile data when VRAM is written to
    updateTileData(addr) {
        // Only tile data from 0x8000 to 0x97FF is affected
        if (addr >= 0x8000 && addr < 0x9800) {
            // Calculate which tile needs to be updated
            const tileIdx = Math.floor((addr - 0x8000) / 16);
            const tileAddr = 0x8000 + (tileIdx * 16);
            
            // Update the tile in the cache
            this.updateTileInCache(tileIdx, tileAddr);
        }
    }
    
    // Update OAM when it is written to
    updateOAM(oamAddr) {
        // No special handling needed for now
    }
    
    // Get current GPU mode
    getMode() {
        return this.mode;
    }
    
    // Set LCD status
    setLCDStatus(isEnabled) {
        if (isEnabled) {
            // LCD was turned on
            this.mode = 2; // Start with OAM scan
            this.scanline = 0;
            this.modeClock = 0;
        } else {
            // LCD was turned off
            this.mode = 0;
            this.scanline = 0;
            this.modeClock = 0;
            this.clearFramebuffer();
        }
        
        // Update STAT register
        this.updateSTATRegister();
    }
    
    // Update the STAT register (0xFF41)
    updateSTATRegister() {
        // Get current STAT value
        let stat = this.mmu.read(0xFF41);
        
        // Clear the lower 3 bits (the only ones we'll modify)
        stat &= 0xF8;
        
        // Set the mode bits
        stat |= this.mode;
        
        // Set the coincidence flag (bit 2)
        if (this.scanline === this.mmu.read(0xFF45)) {
            stat |= 0x04;
            
            // Check if coincidence interrupt is enabled
            if (testBit(stat, 6)) {
                // Request STAT interrupt
                if (this.onStat) this.onStat();
            }
        }
        
        // Write updated STAT back to memory
        this.mmu.write(0xFF41, stat);
        
        // Check for mode interrupts
        if ((this.mode === 0 && testBit(stat, 3)) ||   // H-Blank interrupt
            (this.mode === 1 && testBit(stat, 4)) ||   // V-Blank interrupt
            (this.mode === 2 && testBit(stat, 5))) {   // OAM interrupt
            // Request STAT interrupt
            if (this.onStat) this.onStat();
        }
    }
    
    // Step the GPU by a number of cycles
    step(cycles) {
        // Check if LCD is enabled
        const lcdc = this.mmu.read(0xFF40);
        if ((lcdc & 0x80) === 0) {
            // LCD is disabled, do nothing
            return;
        }
        
        // Update the clock counter
        this.modeClock += cycles;
        
        // Process according to the current mode
        switch (this.mode) {
            case 0: // H-Blank
                if (this.modeClock >= 204) {
                    // H-Blank complete, move to next scanline
                    this.modeClock -= 204;
                    this.scanline++;
                    this.mmu.write(0xFF44, this.scanline);
                    
                    if (this.scanline === 144) {
                        // Enter V-Blank
                        this.mode = 1;
                        
                        // Request V-Blank interrupt
                        if (this.onVBlank) this.onVBlank();
                        
                        // Render the entire frame to canvas
                        this.renderFrame();
                    } else {
                        // Move back to OAM scan for the next scanline
                        this.mode = 2;
                    }
                    
                    // Update STAT register
                    this.updateSTATRegister();
                }
                break;
                
            case 1: // V-Blank (10 lines, 456 cycles per line)
                if (this.modeClock >= 456) {
                    // One scanline of V-Blank complete
                    this.modeClock -= 456;
                    this.scanline++;
                    this.mmu.write(0xFF44, this.scanline);
                    
                    if (this.scanline > 153) {
                        // V-Blank complete, return to OAM scan at line 0
                        this.mode = 2;
                        this.scanline = 0;
                        this.mmu.write(0xFF44, 0);
                    }
                    
                    // Update STAT register
                    this.updateSTATRegister();
                }
                break;
                
            case 2: // OAM scan (80 cycles)
                if (this.modeClock >= 80) {
                    // OAM scan complete, move to pixel transfer
                    this.modeClock -= 80;
                    this.mode = 3;
                    
                    // Update STAT register
                    this.updateSTATRegister();
                }
                break;
                
            case 3: // Pixel transfer (172-289 cycles, we'll use 172)
                if (this.modeClock >= 172) {
                    // Pixel transfer complete, move to H-Blank
                    this.modeClock -= 172;
                    this.mode = 0;
                    
                    // Render the current scanline
                    this.renderScanline();
                    
                    // Update STAT register
                    this.updateSTATRegister();
                }
                break;
        }
    }
    
    // Render the current scanline
    renderScanline() {
        const lcdc = this.mmu.read(0xFF40);
        
        // Check if background is enabled
        if (lcdc & 0x01) {
            this.renderBackground();
        }
        
        // Check if window is enabled
        if ((lcdc & 0x20) && this.scanline >= this.mmu.read(0xFF4A)) {
            this.renderWindow();
        }
        
        // Check if sprites are enabled
        if (lcdc & 0x02) {
            this.renderSprites();
        }
    }
    
    // Render the background for the current scanline
    renderBackground() {
        const lcdc = this.mmu.read(0xFF40);
        const scrollY = this.mmu.read(0xFF42);
        const scrollX = this.mmu.read(0xFF43);
        const bgpValue = this.mmu.read(0xFF47);
        
        // Determine which background tile map to use (0x9800 or 0x9C00)
        const bgTileMapAddr = (lcdc & 0x08) ? 0x9C00 : 0x9800;
        
        // Determine which tile data table to use for background
        const bgWindowTileDataAddr = (lcdc & 0x10) ? 0x8000 : 0x8800;
        const signedTileIdentifiers = (bgWindowTileDataAddr === 0x8800);
        
        // Calculate which row of the background we're drawing
        const y = (this.scanline + scrollY) & 0xFF;
        const tileRow = Math.floor(y / 8);
        
        // Get the color palette from BGP register
        const palette = this.updatePalette('bgp', bgpValue);
        
        // Render the scanline
        for (let x = 0; x < this.WIDTH; x++) {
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
            const tile = this.tileCache[tileIdentifier];
            
            // Get the specific pixel from the tile
            const tilePixelY = y % 8;
            const tilePixelX = pixelX % 8;
            const colorIndex = tile[tilePixelY * 8 + tilePixelX];
            
            // Calculate index in the framebuffer
            const fbIndex = (this.scanline * this.WIDTH + x) * 4;
            
            // Set pixel in the framebuffer
            const color = palette[colorIndex];
            this.framebuffer[fbIndex] = color[0];     // R
            this.framebuffer[fbIndex + 1] = color[1]; // G
            this.framebuffer[fbIndex + 2] = color[2]; // B
            this.framebuffer[fbIndex + 3] = color[3]; // A
        }
    }
    
    // Render the window for the current scanline
    renderWindow() {
        const lcdc = this.mmu.read(0xFF40);
        const windowY = this.mmu.read(0xFF4A);
        const windowX = this.mmu.read(0xFF4B) - 7; // WX is offset by 7
        const bgpValue = this.mmu.read(0xFF47);
        
        // Skip if window is off screen
        if (windowX >= this.WIDTH || this.scanline < windowY) {
            return;
        }
        
        // Determine which window tile map to use (0x9800 or 0x9C00)
        const winTileMapAddr = (lcdc & 0x40) ? 0x9C00 : 0x9800;
        
        // Determine which tile data table to use for window
        const bgWindowTileDataAddr = (lcdc & 0x10) ? 0x8000 : 0x8800;
        const signedTileIdentifiers = (bgWindowTileDataAddr === 0x8800);
        
        // Calculate which row of the window we're drawing
        const y = this.scanline - windowY;
        const tileRow = Math.floor(y / 8);
        
        // Get the color palette from BGP register
        const palette = this.updatePalette('bgp', bgpValue);
        
        // Render the window portion of the scanline
        for (let x = Math.max(0, windowX); x < this.WIDTH; x++) {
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
            const tile = this.tileCache[tileIdentifier];
            
            // Get the specific pixel from the tile
            const tilePixelY = y % 8;
            const tilePixelX = pixelX % 8;
            const colorIndex = tile[tilePixelY * 8 + tilePixelX];
            
            // Calculate index in the framebuffer
            const fbIndex = (this.scanline * this.WIDTH + x) * 4;
            
            // Set pixel in the framebuffer
            const color = palette[colorIndex];
            this.framebuffer[fbIndex] = color[0];     // R
            this.framebuffer[fbIndex + 1] = color[1]; // G
            this.framebuffer[fbIndex + 2] = color[2]; // B
            this.framebuffer[fbIndex + 3] = color[3]; // A
        }
    }
    
    // Render sprites for the current scanline
    renderSprites() {
        const lcdc = this.mmu.read(0xFF40);
        const obp0Value = this.mmu.read(0xFF48);
        const obp1Value = this.mmu.read(0xFF49);
        
        // Update sprite palettes
        const obp0 = this.updatePalette('obp0', obp0Value);
        const obp1 = this.updatePalette('obp1', obp1Value);
        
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
            if (spriteX <= -8 || spriteX >= this.WIDTH || spriteY <= -spriteHeight || spriteY >= this.HEIGHT) {
                continue;
            }
            
            // Check if the sprite is on this scanline
            if (this.scanline >= spriteY && this.scanline < spriteY + spriteHeight) {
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
            let y = this.scanline - sprite.y;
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
            const tile = this.tileCache[tileIndex];
            
            // Draw the sprite row
            for (let x = 0; x < 8; x++) {
                // Skip if off screen
                if (sprite.x + x < 0 || sprite.x + x >= this.WIDTH) {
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
                const fbIndex = (this.scanline * this.WIDTH + sprite.x + x) * 4;
                
                // Skip if sprite is behind background and background color is not transparent
                if (behindBg) {
                    // Check if the background is color 0 (transparent)
                    const bgR = this.framebuffer[fbIndex];
                    const bgG = this.framebuffer[fbIndex + 1];
                    const bgB = this.framebuffer[fbIndex + 2];
                    
                    // Skip if the background is not the first palette color
                    if (bgR !== this.colorPalettes.bgp[0][0] ||
                        bgG !== this.colorPalettes.bgp[0][1] ||
                        bgB !== this.colorPalettes.bgp[0][2]) {
                        continue;
                    }
                }
                
                // Set pixel in the framebuffer
                const color = palette[colorIndex];
                this.framebuffer[fbIndex] = color[0];     // R
                this.framebuffer[fbIndex + 1] = color[1]; // G
                this.framebuffer[fbIndex + 2] = color[2]; // B
                this.framebuffer[fbIndex + 3] = color[3]; // A
            }
        }
    }
    
    // Update palette based on a palette register value
    updatePalette(paletteName, paletteValue) {
        const palette = [];
        
        // Each 2 bits in the palette value represent a color
        for (let i = 0; i < 4; i++) {
            const colorIndex = (paletteValue >> (i * 2)) & 0x03;
            palette[i] = this.colorPalettes[paletteName][colorIndex];
        }
        
        return palette;
    }
    
    // Render the full frame to the canvas
    renderFrame() {
        this.ctx.putImageData(this.imageData, 0, 0);
    }
}