import { logger, formatHexDump } from 'utils';

export class MMU {
    constructor() {
        // Initialize memory arrays
        this.reset();
        
        // Reference to other components
        this.components = {};
    }
    
    reset() {
        // Initialize memory with zeros
        this.rom = new Uint8Array(0x8000);        // 0x0000 - 0x7FFF: Cartridge ROM, switchable banks
        this.vram = new Uint8Array(0x2000);       // 0x8000 - 0x9FFF: Video RAM
        this.extRam = new Uint8Array(0x2000);     // 0xA000 - 0xBFFF: External RAM (in cartridge)
        this.wram = new Uint8Array(0x2000);       // 0xC000 - 0xDFFF: Work RAM
        this.oam = new Uint8Array(0xA0);          // 0xFE00 - 0xFE9F: Sprite Attribute Table (OAM)
        this.io = new Uint8Array(0x80);           // 0xFF00 - 0xFF7F: I/O Registers
        this.hram = new Uint8Array(0x7F);         // 0xFF80 - 0xFFFE: High RAM
        this.ie = 0;                              // 0xFFFF: Interrupt Enable register
        
        // Initialize I/O registers with appropriate values
        this.initIORegisters();
    }
    
    initIORegisters() {
        // Set initial values for I/O registers
        // Values based on post-boot state
        this.io[0x00] = 0xCF;  // JOYP
        this.io[0x01] = 0x00;  // SB
        this.io[0x02] = 0x7E;  // SC
        this.io[0x04] = 0xAB;  // DIV
        this.io[0x05] = 0x00;  // TIMA
        this.io[0x06] = 0x00;  // TMA
        this.io[0x07] = 0xF8;  // TAC
        this.io[0x0F] = 0xE1;  // IF (interrupt flags)
        
        // LCD registers
        this.io[0x40] = 0x91;  // LCDC - CRITICAL FOR RENDERING! Set to enable LCD (bit 7) and BG display (bit 0)
        this.io[0x41] = 0x85;  // STAT
        this.io[0x42] = 0x00;  // SCY
        this.io[0x43] = 0x00;  // SCX
        this.io[0x44] = 0x00;  // LY
        this.io[0x45] = 0x00;  // LYC
        this.io[0x47] = 0xFC;  // BGP - Important: This defines the background palette colors
        this.io[0x48] = 0xFF;  // OBP0
        this.io[0x49] = 0xFF;  // OBP1
        this.io[0x4A] = 0x00;  // WY
        this.io[0x4B] = 0x00;  // WX
        
        // Sound registers
        this.io[0x10] = 0x80;  // NR10
        this.io[0x11] = 0xBF;  // NR11
        this.io[0x12] = 0xF3;  // NR12
        this.io[0x13] = 0xFF;  // NR13
        this.io[0x14] = 0xBF;  // NR14
        this.io[0x16] = 0x3F;  // NR21
        this.io[0x17] = 0x00;  // NR22
        this.io[0x18] = 0xFF;  // NR23
        this.io[0x19] = 0xBF;  // NR24
        this.io[0x1A] = 0x7F;  // NR30
        this.io[0x1B] = 0xFF;  // NR31
        this.io[0x1C] = 0x9F;  // NR32
        this.io[0x1D] = 0xFF;  // NR33
        this.io[0x1E] = 0xBF;  // NR34
        this.io[0x20] = 0xFF;  // NR41
        this.io[0x21] = 0x00;  // NR42
        this.io[0x22] = 0x00;  // NR43
        this.io[0x23] = 0xBF;  // NR44
        this.io[0x24] = 0x77;  // NR50
        this.io[0x25] = 0xF3;  // NR51
        this.io[0x26] = 0xF1;  // NR52
        
        // IE register (not in the io array)
        this.ie = 0x00;
    }
    
    connectComponents(components) {
        this.components = components;
        logger.log('MMU connected to components');
    }
    
    // Read a byte from memory
    read(addr) {
        // Memory map:
        // 0x0000 - 0x7FFF : ROM (cartridge)
        // 0x8000 - 0x9FFF : VRAM
        // 0xA000 - 0xBFFF : External RAM (cartridge)
        // 0xC000 - 0xDFFF : Work RAM
        // 0xE000 - 0xFDFF : Echo RAM (mirror of 0xC000 - 0xDDFF)
        // 0xFE00 - 0xFE9F : OAM (sprite attribute table)
        // 0xFEA0 - 0xFEFF : Not usable
        // 0xFF00 - 0xFF7F : I/O registers
        // 0xFF80 - 0xFFFE : High RAM
        // 0xFFFF         : Interrupt Enable register
        
        if (addr <= 0x7FFF) {
            // ROM (handled by cartridge)
            if (this.components && this.components.cartridge) {
                return this.components.cartridge.read(addr);
            }
            return this.rom[addr] || 0xFF; // Fallback if cartridge not ready
        } 
        else if (addr <= 0x9FFF) {
            // VRAM
            // Check if GPU is in mode 3 (cannot access VRAM during pixel transfer)
            if (this.components && this.components.gpu) {
                const gpuMode = this.components.gpu.getMode();
                if (gpuMode === 3) {
                    logger.log("Warning: VRAM access during pixel transfer");
                    return 0xFF; // GPU is transferring data to LCD, returns empty value
                }
            }
            return this.vram[addr - 0x8000];
        } 
        else if (addr <= 0xBFFF) {
            // External RAM (in cartridge)
            if (this.components && this.components.cartridge) {
                return this.components.cartridge.read(addr);
            }
            return this.extRam[addr - 0xA000] || 0xFF;
        } 
        else if (addr <= 0xDFFF) {
            // Work RAM
            return this.wram[addr - 0xC000];
        } 
        else if (addr <= 0xFDFF) {
            // Echo RAM (mirror of 0xC000 - 0xDDFF)
            return this.wram[addr - 0xE000];
        } 
        else if (addr <= 0xFE9F) {
            // OAM
            // Check if GPU is in mode 2 or 3 (cannot access OAM during these modes)
            if (this.components && this.components.gpu) {
                const gpuMode = this.components.gpu.getMode();
                if (gpuMode === 2 || gpuMode === 3) {
                    logger.log("Warning: OAM access during scanning or pixel transfer");
                    return 0xFF; // GPU is using OAM, returns empty value
                }
            }
            return this.oam[addr - 0xFE00];
        } 
        else if (addr <= 0xFEFF) {
            // Not usable area
            return 0xFF;
        } 
        else if (addr <= 0xFF7F) {
            // I/O registers
            if (addr === 0xFF00 && this.components && this.components.input) {
                // Joypad register (handled by Input)
                return this.components.input.readJoypadRegister();
            }
            // Handle other special I/O registers as needed
            return this.io[addr - 0xFF00];
        } 
        else if (addr <= 0xFFFE) {
            // High RAM
            return this.hram[addr - 0xFF80];
        } 
        else {
            // 0xFFFF: Interrupt Enable register
            return this.ie;
        }
    }
    
    // Write a byte to memory
    write(addr, value) {
        value = value & 0xFF; // Ensure value is a byte
        
        if (addr <= 0x7FFF) {
            // ROM - Cartridge ROM, possibly a bank switch
            if (this.components && this.components.cartridge) {
                this.components.cartridge.write(addr, value);
            }
        } 
        else if (addr <= 0x9FFF) {
            // VRAM
            if (this.components && this.components.gpu) {
                const gpuMode = this.components.gpu.getMode();
                if (gpuMode === 3) {
                    logger.log("Warning: VRAM write during pixel transfer ignored");
                    return; // Cannot write to VRAM during pixel transfer
                }
            }
            this.vram[addr - 0x8000] = value;
            // Notify GPU of tile data update if in tile address range
            if (addr >= 0x8000 && addr < 0x9800 && this.components && this.components.gpu) {
                this.components.gpu.updateTileData(addr);
            }
        } 
        else if (addr <= 0xBFFF) {
            // External RAM (in cartridge)
            if (this.components && this.components.cartridge) {
                this.components.cartridge.write(addr, value);
            } else {
                this.extRam[addr - 0xA000] = value;
            }
        } 
        else if (addr <= 0xDFFF) {
            // Work RAM
            this.wram[addr - 0xC000] = value;
        } 
        else if (addr <= 0xFDFF) {
            // Echo RAM (mirror of 0xC000 - 0xDDFF)
            this.wram[addr - 0xE000] = value;
        } 
        else if (addr <= 0xFE9F) {
            // OAM
            if (this.components && this.components.gpu) {
                const gpuMode = this.components.gpu.getMode();
                if (gpuMode === 2 || gpuMode === 3) {
                    logger.log("Warning: OAM write during scanning or pixel transfer ignored");
                    return; // Cannot write to OAM during these modes
                }
            }
            this.oam[addr - 0xFE00] = value;
            // Notify GPU of OAM update
            if (this.components && this.components.gpu) {
                this.components.gpu.updateOAM(addr - 0xFE00);
            }
        } 
        else if (addr <= 0xFEFF) {
            // Not usable area
            // Writes are ignored
        } 
        else if (addr <= 0xFF7F) {
            // I/O registers
            const ioAddr = addr - 0xFF00;
            
            // Handle special I/O registers
            switch (addr) {
                case 0xFF00: // JOYP - Joypad
                    if (this.components && this.components.input) {
                        this.components.input.writeJoypadRegister(value);
                    } else {
                        this.io[0x00] = value;
                    }
                    break;
                    
                case 0xFF04: // DIV - Divider Register
                    // Writing any value to DIV resets it to 0
                    this.io[0x04] = 0;
                    if (this.components && this.components.timer) {
                        this.components.timer.resetDivider();
                    }
                    break;
                    
                case 0xFF07: // TAC - Timer Control
                    // Writing to TAC may change the timer frequency
                    this.io[0x07] = value;
                    if (this.components && this.components.timer) {
                        this.components.timer.updateTimerFrequency();
                    }
                    break;
                    
                case 0xFF40: // LCDC - LCD Control
                    // Check if LCD is being turned on/off
                    const oldLCDC = this.io[0x40];
                    const wasLCDEnabled = (oldLCDC & 0x80) !== 0;
                    const isLCDEnabled = (value & 0x80) !== 0;
                    
                    // Log LCDC change for debugging
                    if (oldLCDC !== value) {
                        logger.log(`LCDC changed: 0x${oldLCDC.toString(16)} -> 0x${value.toString(16)}`);
                    }
                    
                    this.io[0x40] = value;
                    
                    // Notify GPU if LCD status changed
                    if (wasLCDEnabled !== isLCDEnabled && this.components && this.components.gpu) {
                        this.components.gpu.setLCDStatus(isLCDEnabled);
                    }
                    break;
                    
                case 0xFF41: // STAT - LCDC Status
                    // Only bits 3-6 are writable
                    this.io[0x41] = (value & 0x78) | (this.io[0x41] & 0x87);
                    break;
                    
                case 0xFF44: // LY - LCDC Y-Coordinate
                    // Writing to LY resets it to 0
                    this.io[0x44] = 0;
                    break;
                    
                case 0xFF46: // DMA - DMA Transfer
                    // Start DMA transfer
                    this.doDMATransfer(value);
                    break;
                    
                case 0xFF47: // BGP - Background Palette
                    // Log palette changes for debugging
                    if (this.io[0x47] !== value) {
                        logger.log(`BGP changed: 0x${this.io[0x47].toString(16)} -> 0x${value.toString(16)}`);
                    }
                    this.io[0x47] = value;
                    break;
                    
                // Sound registers
                case 0xFF10: case 0xFF11: case 0xFF12: case 0xFF13: case 0xFF14: // Channel 1
                case 0xFF16: case 0xFF17: case 0xFF18: case 0xFF19: // Channel 2
                case 0xFF1A: case 0xFF1B: case 0xFF1C: case 0xFF1D: case 0xFF1E: // Channel 3
                case 0xFF20: case 0xFF21: case 0xFF22: case 0xFF23: // Channel 4
                case 0xFF24: case 0xFF25: // Sound control
                case 0xFF26: // Sound on/off
                    this.io[ioAddr] = value;
                    if (this.components && this.components.apu) {
                        this.components.apu.writeRegister(addr, value);
                    }
                    break;
                    
                default:
                    // Handle other I/O registers normally
                    this.io[ioAddr] = value;
                    break;
            }
        } 
        else if (addr <= 0xFFFE) {
            // High RAM
            this.hram[addr - 0xFF80] = value;
        } 
        else {
            // 0xFFFF: Interrupt Enable register
            this.ie = value;
        }
    }
    
    // Read a 16-bit word from memory (little endian)
    readWord(addr) {
        const low = this.read(addr);
        const high = this.read(addr + 1);
        return (high << 8) | low;
    }
    
    // Write a 16-bit word to memory (little endian)
    writeWord(addr, value) {
        this.write(addr, value & 0xFF);
        this.write(addr + 1, (value >> 8) & 0xFF);
    }
    
    // Handle DMA transfer (from XX00-XX9F to FE00-FE9F) where XX is the value
    doDMATransfer(value) {
        const sourceStart = value << 8; // value * 0x100
        
        // DMA transfer takes 160 microseconds, but we do it instantly here
        for (let i = 0; i < 0xA0; i++) {
            this.write(0xFE00 + i, this.read(sourceStart + i));
        }
        
        // Store the value in the DMA register
        this.io[0x46] = value;
        
        logger.log(`DMA transfer from 0x${sourceStart.toString(16).toUpperCase()} to 0xFE00`);
    }
    
    // Debug method to dump memory
    dumpMemory(start, length) {
        try {
            // Create an array to hold memory contents
            const memoryBytes = new Uint8Array(length);
            
            // Read memory contents
            for (let i = 0; i < length; i++) {
                if (start + i < 0x10000) { // Ensure address is valid
                    memoryBytes[i] = this.read(start + i);
                }
            }
            
            // Format as hex dump
            return formatHexDump(memoryBytes, 0, length, 16);
        } catch (error) {
            logger.error('Error dumping memory:', error);
            return `Error dumping memory: ${error.message}`;
        }
    }
}