import { testBit, logger } from 'utils';
import { TileManager } from './gpu/tile.js';
import { BackgroundRenderer } from './gpu/background.js';
import { WindowRenderer } from './gpu/window.js';
import { SpriteRenderer } from './gpu/sprite.js';
import { PaletteManager } from './gpu/palette.js';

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
        this.imageData = this.ctx ? new ImageData(this.framebuffer, this.WIDTH, this.HEIGHT) : null;
        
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
        
        // Debug flags
        this.frameCount = 0;
        this.lastRenderTime = 0;
        this.renderingEnabled = true;
        
        // Initialize managers and renderers
        this.tileManager = null;
        this.paletteManager = null;
        this.bgRenderer = null;
        this.windowRenderer = null;
        this.spriteRenderer = null;
        
        // Callbacks for interrupts
        this.onVBlank = null;
        this.onStat = null;
        
        // Initialize basic state
        this.clearFramebuffer();
        this.mode = 0;
        this.scanline = 0;
        this.modeClock = 0;
        
        // Debug output
        logger.log('GPU initialized');
    }
    
    initializeComponents() {
        try {
            if (!this.tileManager) {
                logger.log('Initializing GPU components');
                this.tileManager = new TileManager(this);
                this.paletteManager = new PaletteManager(this);
                this.bgRenderer = new BackgroundRenderer(this);
                this.windowRenderer = new WindowRenderer(this);
                this.spriteRenderer = new SpriteRenderer(this);
                logger.log('GPU components initialized');
            }
        } catch (error) {
            logger.error('Failed to initialize GPU components:', error);
            throw new Error(`GPU component init failed: ${error.message}`);
        }
    }
    
    reset() {
        logger.log('GPU reset');
        
        // Clear framebuffer
        this.clearFramebuffer();
        
        // Reset state
        this.mode = 0;
        this.scanline = 0;
        this.modeClock = 0;
        this.frameCount = 0;
        this.renderingEnabled = true;
        
        // Initialize components if needed
        try {
            this.initializeComponents();
        } catch (error) {
            logger.error('Failed to initialize GPU components during reset:', error);
        }
        
        // Rebuild tile cache if possible
        if (this.tileManager && this.mmu) {
            try {
                this.tileManager.buildTileCache();
                logger.log('Tile cache rebuilt');
            } catch (error) {
                logger.error('Failed to build tile cache:', error);
            }
        }
    }
    
    clearFramebuffer() {
        // Fill framebuffer with light green color (GB default)
        const defaultColor = [155, 188, 15, 255]; // Light green
        
        for (let i = 0; i < this.WIDTH * this.HEIGHT; i++) {
            const idx = i * 4;
            this.framebuffer[idx] = defaultColor[0];     // R
            this.framebuffer[idx + 1] = defaultColor[1]; // G
            this.framebuffer[idx + 2] = defaultColor[2]; // B
            this.framebuffer[idx + 3] = defaultColor[3]; // A
        }
        
        // Update canvas
        if (this.ctx && this.imageData) {
            try {
                this.ctx.putImageData(this.imageData, 0, 0);
            } catch (error) {
                logger.error('Failed to put image data to canvas:', error);
            }
        }
    }
    
    buildTileCache() {
        // Ensure MMU is available
        if (!this.mmu) {
            logger.error('Cannot build tile cache: MMU not connected');
            throw new Error('MMU not available for tile cache building');
        }
        
        // Initialize components if needed
        this.initializeComponents();
        
        if (this.tileManager) {
            try {
                logger.log('Building tile cache');
                this.tileManager.buildTileCache();
                logger.log('Tile cache built successfully');
            } catch (error) {
                logger.error('Failed to build tile cache:', error);
                throw error;
            }
        } else {
            logger.error('Cannot build tile cache: TileManager not initialized');
            throw new Error('TileManager not initialized');
        }
    }
    
    updateTileData(addr) {
        if (this.tileManager) {
            try {
                this.tileManager.updateTileData(addr);
            } catch (error) {
                logger.error(`Error updating tile data at ${addr.toString(16)}:`, error);
            }
        }
    }
    
    updateOAM(oamAddr) {
        // No special handling needed for now
        // This would be implemented in SpriteRenderer if needed
    }
    
    getMode() {
        return this.mode;
    }
    
    setLCDStatus(isEnabled) {
        logger.log(`LCD ${isEnabled ? 'enabled' : 'disabled'}`);
        
        if (isEnabled) {
            // LCD was turned on
            this.mode = 2; // Start with OAM scan
            this.scanline = 0;
            this.modeClock = 0;
            this.renderingEnabled = true;
            
            // Write initial value to LY register
            if (this.mmu) {
                this.mmu.write(0xFF44, 0);
            }
        } else {
            // LCD was turned off
            this.mode = 0;
            this.scanline = 0;
            this.modeClock = 0;
            this.renderingEnabled = false;
            this.clearFramebuffer();
            
            // Reset LY register
            if (this.mmu) {
                this.mmu.write(0xFF44, 0);
            }
        }
        
        // Update STAT register
        this.updateSTATRegister();
    }
    
    updateSTATRegister() {
        if (!this.mmu) return;
        
        try {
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
        } catch (error) {
            logger.error('Error updating STAT register:', error);
        }
    }
    
    step(cycles) {
        // Check if GPU is properly connected and LCD is enabled
        if (!this.mmu) {
            logger.error('GPU not connected to MMU');
            return;
        }
        
        try {
            const lcdc = this.mmu.read(0xFF40);
            if ((lcdc & 0x80) === 0) {
                // LCD is disabled, do nothing
                return;
            }
            
            // Make sure components are initialized
            if (!this.tileManager) {
                this.initializeComponents();
            }
            
            // Update the clock counter
            this.modeClock += cycles;
            
            // Debug - log LCDC value every 100 frames
            if (this.frameCount % 100 === 0 && this.mode === 1 && this.scanline === 144) {
                logger.log(`LCDC: 0x${lcdc.toString(16)} [${lcdc.toString(2).padStart(8, '0')}]`);
            }
            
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
                            
                            // Log frame rate periodically
                            this.frameCount++;
                            const now = performance.now();
                            if (now - this.lastRenderTime >= 1000) {
                                logger.log(`FPS: ${this.frameCount}`);
                                this.frameCount = 0;
                                this.lastRenderTime = now;
                            }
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
                        try {
                            this.renderScanline();
                        } catch (error) {
                            logger.error(`Error rendering scanline ${this.scanline}:`, error);
                        }
                        
                        // Update STAT register
                        this.updateSTATRegister();
                    }
                    break;
            }
        } catch (error) {
            logger.error('Error in GPU step:', error);
        }
    }
    
    renderScanline() {
        if (!this.mmu || !this.renderingEnabled) return;
        
        try {
            const lcdc = this.mmu.read(0xFF40);
            
            // Check if background is enabled (bit 0)
            if (lcdc & 0x01) {
                try {
                    this.bgRenderer.renderBackground(this.scanline);
                } catch (error) {
                    logger.error('Error rendering background:', error);
                }
            } else {
                // If background is disabled, fill with color 0 from BGP
                this.fillScanlineWithBGColor(this.scanline);
            }
            
            // Check if window is enabled (bit 5)
            if ((lcdc & 0x20) && this.scanline >= this.mmu.read(0xFF4A)) {
                try {
                    this.windowRenderer.renderWindow(this.scanline);
                } catch (error) {
                    logger.error('Error rendering window:', error);
                }
            }
            
            // Check if sprites are enabled (bit 1)
            if (lcdc & 0x02) {
                try {
                    this.spriteRenderer.renderSprites(this.scanline);
                } catch (error) {
                    logger.error('Error rendering sprites:', error);
                }
            }
        } catch (error) {
            logger.error(`Error in renderScanline for line ${this.scanline}:`, error);
        }
    }
    
    // New method to fill a scanline with background color when BG is disabled
    fillScanlineWithBGColor(scanline) {
        const palette = this.paletteManager.getBackgroundPalette();
        const color = palette[0]; // Color 0 from BGP
        
        for (let x = 0; x < this.WIDTH; x++) {
            const fbIndex = (scanline * this.WIDTH + x) * 4;
            this.framebuffer[fbIndex] = color[0];     // R
            this.framebuffer[fbIndex + 1] = color[1]; // G
            this.framebuffer[fbIndex + 2] = color[2]; // B
            this.framebuffer[fbIndex + 3] = color[3]; // A
        }
    }
    
    renderFrame() {
        if (!this.ctx || !this.imageData || !this.renderingEnabled) return;
        
        try {
            // Copy framebuffer to canvas
            this.ctx.putImageData(this.imageData, 0, 0);
            
            // Analyze framebuffer to check if anything was rendered
            let nonDefaultPixelCount = 0;
            const defaultColor = this.paletteManager.getDefaultColor();
            let sampleSize = 100; // Check every 100 pixels to save time
            
            for (let i = 0; i < this.WIDTH * this.HEIGHT; i += sampleSize) {
                const idx = i * 4;
                if (this.framebuffer[idx] !== defaultColor[0] || 
                    this.framebuffer[idx+1] !== defaultColor[1] || 
                    this.framebuffer[idx+2] !== defaultColor[2]) {
                    nonDefaultPixelCount++;
                }
            }
            
            // Log framebuffer status every 60 frames
            if (this.frameCount % 60 === 0) {
                if (nonDefaultPixelCount === 0) {
                    logger.warn('WARNING: Frame rendered but appears empty (all pixels are default color)');
                    
                    // Log more detailed information for debugging
                    const lcdc = this.mmu ? this.mmu.read(0xFF40) : 0;
                    const bgp = this.mmu ? this.mmu.read(0xFF47) : 0;
                    
                    logger.log(`LCDC: 0x${lcdc.toString(16)}, BGP: 0x${bgp.toString(16)}`);
                    logger.log(`LCDC Details: LCD: ${(lcdc & 0x80) ? 'On' : 'Off'}, BG: ${(lcdc & 0x01) ? 'On' : 'Off'}, Sprites: ${(lcdc & 0x02) ? 'On' : 'Off'}`);
                }
            }
        } catch (error) {
            logger.error('Error rendering frame to canvas:', error);
        }
    }
    
    // Debug method to get detailed GPU state
    getDebugState() {
        return {
            mode: this.mode,
            scanline: this.scanline,
            modeClock: this.modeClock,
            frameCount: this.frameCount,
            lcdEnabled: this.mmu ? (this.mmu.read(0xFF40) & 0x80) !== 0 : false,
            lcdControl: this.mmu ? this.mmu.read(0xFF40) : 0,
            lcdStatus: this.mmu ? this.mmu.read(0xFF41) : 0,
            scrollX: this.mmu ? this.mmu.read(0xFF43) : 0,
            scrollY: this.mmu ? this.mmu.read(0xFF42) : 0,
            windowX: this.mmu ? this.mmu.read(0xFF4B) : 0,
            windowY: this.mmu ? this.mmu.read(0xFF4A) : 0,
            bgPalette: this.mmu ? this.mmu.read(0xFF47) : 0,
            obp0: this.mmu ? this.mmu.read(0xFF48) : 0,
            obp1: this.mmu ? this.mmu.read(0xFF49) : 0,
            renderingEnabled: this.renderingEnabled,
            componentsInitialized: !!(this.tileManager && this.bgRenderer && this.windowRenderer && this.spriteRenderer)
        };
    }
}