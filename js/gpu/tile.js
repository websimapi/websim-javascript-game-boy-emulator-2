// Tile management for the GPU
export class TileManager {
    constructor(gpu) {
        this.gpu = gpu;
        this.mmu = gpu.mmu;
        
        if (!this.mmu) {
            throw new Error('TileManager initialized with null MMU');
        }
        
        // Tile cache - to avoid recalculating tile data
        this.tileCache = new Array(384); // 384 tiles (3 banks of 128 tiles)
        
        // Initialize tile cache
        for (let i = 0; i < 384; i++) {
            this.tileCache[i] = new Uint8Array(8 * 8); // 8x8 pixels per tile
        }
        
        // Debug information
        this.lastUpdatedTileIdx = -1;
    }
    
    buildTileCache() {
        if (!this.mmu) {
            throw new Error('MMU not available for tile cache building');
        }
        
        // Each tile is 16 bytes, representing an 8x8 grid of 2-bit pixels
        for (let tileIdx = 0; tileIdx < 384; tileIdx++) {
            const tileAddr = 0x8000 + (tileIdx * 16);
            this.updateTileInCache(tileIdx, tileAddr);
        }
        
        // Verify a few tiles to see if they have valid data
        this.verifyTileCache();
    }
    
    // New method to verify tile cache has meaningful data
    verifyTileCache() {
        let emptyTileCount = 0;
        
        // Check a few tiles for non-zero data
        for (let i = 0; i < 20; i++) {
            const tile = this.tileCache[i];
            let hasNonZero = false;
            
            for (let j = 0; j < 64; j++) {
                if (tile[j] !== 0) {
                    hasNonZero = true;
                    break;
                }
            }
            
            if (!hasNonZero) {
                emptyTileCount++;
            }
        }
        
        // Log warning if most of the sampled tiles are empty
        if (emptyTileCount > 15) {
            console.warn('Warning: Most tiles appear to be empty (all color 0). This might indicate a problem with tile data loading.');
        } else {
            console.log(`Tile cache verification: ${20 - emptyTileCount}/20 sampled tiles have non-zero pixel data.`);
        }
    }
    
    updateTileInCache(tileIdx, tileAddr) {
        if (!this.mmu) {
            throw new Error('MMU not available for tile update');
        }
        
        const tile = this.tileCache[tileIdx];
        
        // Each tile is 8x8 pixels, with 2 bits per pixel
        // The bits are stored in two separate bytes - lower bit and upper bit
        for (let y = 0; y < 8; y++) {
            const addr = tileAddr + (y * 2);
            let lowByte, highByte;
            
            try {
                lowByte = this.mmu.read(addr);
                highByte = this.mmu.read(addr + 1);
            } catch (error) {
                throw new Error(`Failed to read tile data at address 0x${addr.toString(16)}: ${error.message}`);
            }
            
            for (let x = 0; x < 8; x++) {
                // Calculate pixel value (0-3)
                const lowBit = (lowByte >> (7 - x)) & 1;
                const highBit = (highByte >> (7 - x)) & 1;
                const pixelValue = (highBit << 1) | lowBit;
                
                // Store in the tile cache
                tile[y * 8 + x] = pixelValue;
            }
        }
        
        // Store last updated tile for debugging
        this.lastUpdatedTileIdx = tileIdx;
    }
    
    updateTileData(addr) {
        // Only tile data from 0x8000 to 0x97FF is affected
        if (addr >= 0x8000 && addr < 0x9800) {
            // Calculate which tile needs to be updated
            const tileIdx = Math.floor((addr - 0x8000) / 16);
            const tileAddr = 0x8000 + (tileIdx * 16);
            
            // Update the tile in the cache
            try {
                this.updateTileInCache(tileIdx, tileAddr);
            } catch (error) {
                console.error(`Failed to update tile ${tileIdx} at address 0x${tileAddr.toString(16)}:`, error);
            }
        }
    }
    
    getTile(tileIdx) {
        if (tileIdx >= 0 && tileIdx < this.tileCache.length) {
            return this.tileCache[tileIdx];
        }
        return this.tileCache[0]; // Default to first tile if out of bounds
    }
}