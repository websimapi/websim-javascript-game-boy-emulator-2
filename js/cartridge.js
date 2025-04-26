import { logger } from 'utils';

export class Cartridge {
    constructor(mmu) {
        this.mmu = mmu;
        
        // ROM and RAM data
        this.rom = null;
        this.ram = null;
        
        // MBC state
        this.mbcType = 0;
        this.romBanks = 2;
        this.ramBanks = 0;
        this.romSize = 0;
        this.ramSize = 0;
        
        // Current bank numbers
        this.romBank = 1;
        this.ramBank = 0;
        
        // Memory banking flags
        this.ramEnabled = false;
        this.romBankingMode = true; // true = ROM banking, false = RAM banking (for MBC1)
        
        // Cached ROM file
        this.cachedRomFile = null;
    }
    
    reset() {
        this.romBank = 1;
        this.ramBank = 0;
        this.ramEnabled = false;
        this.romBankingMode = true;
    }
    
    // Load ROM from a File object
    async loadFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const romData = new Uint8Array(e.target.result);
                    this.loadROM(romData);
                    this.cachedRomFile = file;
                    resolve(romData);
                } catch (error) {
                    reject(error);
                }
            };
            
            reader.onerror = (e) => {
                reject(new Error('Failed to read ROM file'));
            };
            
            reader.readAsArrayBuffer(file);
        });
    }
    
    // Reload the last loaded ROM
    reload() {
        if (this.rom) {
            this.loadROM(this.rom);
        }
    }
    
    // Load ROM data
    loadROM(romData) {
        // Validate ROM size
        if (romData.length < 0x150) {
            throw new Error('Invalid ROM: file too small');
        }
        
        this.rom = romData;
        
        // Read the cartridge header
        this.readCartridgeHeader();
        
        // Initialize RAM
        this.initializeRAM();
        
        // Reset MBC state
        this.reset();
        
        logger.log(`ROM loaded: ${this.getTitle()}`);
        logger.log(`MBC Type: ${this.mbcType} (${this.getROMTypeName()})`);
        logger.log(`ROM Size: ${this.romSize / 1024}KB (${this.romBanks} banks)`);
        logger.log(`RAM Size: ${this.ramSize / 1024}KB (${this.ramBanks} banks)`);
        
        return true;
    }
    
    // Check if a ROM is loaded
    isLoaded() {
        return this.rom !== null;
    }
    
    // Read the cartridge header to determine ROM/RAM size and MBC type
    readCartridgeHeader() {
        // Get ROM title (0x0134-0x0143)
        this.title = '';
        for (let i = 0x0134; i <= 0x0143; i++) {
            const charCode = this.rom[i];
            if (charCode === 0) break;
            this.title += String.fromCharCode(charCode);
        }
        
        // Get cartridge type (0x0147)
        this.mbcType = this.rom[0x0147];
        
        // Get ROM size (0x0148)
        const romSizeCode = this.rom[0x0148];
        this.romBanks = Math.pow(2, romSizeCode + 1);
        this.romSize = this.romBanks * 16 * 1024; // each bank is 16KB
        
        // Get RAM size (0x0149)
        const ramSizeCode = this.rom[0x0149];
        switch (ramSizeCode) {
            case 0: this.ramBanks = 0; this.ramSize = 0; break;          // No RAM
            case 1: this.ramBanks = 1; this.ramSize = 2 * 1024; break;   // 2KB (1 bank)
            case 2: this.ramBanks = 1; this.ramSize = 8 * 1024; break;   // 8KB (1 bank)
            case 3: this.ramBanks = 4; this.ramSize = 32 * 1024; break;  // 32KB (4 banks of 8KB each)
            case 4: this.ramBanks = 16; this.ramSize = 128 * 1024; break; // 128KB (16 banks)
            case 5: this.ramBanks = 8; this.ramSize = 64 * 1024; break;  // 64KB (8 banks)
            default: this.ramBanks = 0; this.ramSize = 0;
        }
    }
    
    // Initialize RAM based on the size determined from the header
    initializeRAM() {
        if (this.ramSize > 0) {
            this.ram = new Uint8Array(this.ramSize);
        } else {
            this.ram = null;
        }
    }
    
    // Get the title of the ROM
    getTitle() {
        return this.title;
    }
    
    // Get the MBC type name
    getROMTypeName() {
        switch (this.mbcType) {
            case 0x00: return 'ROM ONLY';
            case 0x01: return 'MBC1';
            case 0x02: return 'MBC1+RAM';
            case 0x03: return 'MBC1+RAM+BATTERY';
            case 0x05: return 'MBC2';
            case 0x06: return 'MBC2+BATTERY';
            case 0x08: return 'ROM+RAM';
            case 0x09: return 'ROM+RAM+BATTERY';
            case 0x0B: return 'MMM01';
            case 0x0C: return 'MMM01+RAM';
            case 0x0D: return 'MMM01+RAM+BATTERY';
            case 0x0F: return 'MBC3+TIMER+BATTERY';
            case 0x10: return 'MBC3+TIMER+RAM+BATTERY';
            case 0x11: return 'MBC3';
            case 0x12: return 'MBC3+RAM';
            case 0x13: return 'MBC3+RAM+BATTERY';
            case 0x19: return 'MBC5';
            case 0x1A: return 'MBC5+RAM';
            case 0x1B: return 'MBC5+RAM+BATTERY';
            case 0x1C: return 'MBC5+RUMBLE';
            case 0x1D: return 'MBC5+RUMBLE+RAM';
            case 0x1E: return 'MBC5+RUMBLE+RAM+BATTERY';
            case 0x20: return 'MBC6';
            case 0x22: return 'MBC7+SENSOR+RUMBLE+RAM+BATTERY';
            case 0xFC: return 'POCKET CAMERA';
            case 0xFD: return 'BANDAI TAMA5';
            case 0xFE: return 'HuC3';
            case 0xFF: return 'HuC1+RAM+BATTERY';
            default: return 'UNKNOWN';
        }
    }
    
    // Read from ROM/RAM
    read(addr) {
        if (addr <= 0x3FFF) {
            // ROM Bank 0 (fixed)
            return this.rom[addr] || 0xFF;
        } 
        else if (addr <= 0x7FFF) {
            // ROM Bank 1-N (switchable)
            const bankAddr = ((this.romBank * 0x4000) + (addr - 0x4000)) % this.rom.length;
            return this.rom[bankAddr] || 0xFF;
        } 
        else if (addr >= 0xA000 && addr <= 0xBFFF) {
            // External RAM (if enabled)
            if (this.ram && this.ramEnabled) {
                const ramAddr = (this.ramBank * 0x2000) + (addr - 0xA000);
                if (ramAddr < this.ramSize) {
                    return this.ram[ramAddr];
                }
            }
            return 0xFF; // RAM not enabled or out of bounds
        } 
        else {
            return 0xFF; // Out of cartridge range
        }
    }
    
    // Write to MBC registers or RAM
    write(addr, value) {
        if (addr <= 0x1FFF) {
            // RAM Enable (0x0000-0x1FFF)
            this.handleRamEnable(value);
        } 
        else if (addr <= 0x3FFF) {
            // ROM Bank Number (0x2000-0x3FFF)
            this.handleRomBankChange(value);
        } 
        else if (addr <= 0x5FFF) {
            // RAM Bank Number or Upper ROM Bank bits (0x4000-0x5FFF)
            this.handleRamBankChange(value);
        } 
        else if (addr <= 0x7FFF) {
            // ROM/RAM Mode Select (0x6000-0x7FFF)
            this.handleBankingModeChange(value);
        } 
        else if (addr >= 0xA000 && addr <= 0xBFFF) {
            // External RAM write (0xA000-0xBFFF)
            this.handleRamWrite(addr, value);
        }
    }
    
    // Handle RAM Enable register
    handleRamEnable(value) {
        // For most MBCs, RAM is enabled when the lower 4 bits are 0x0A
        if (this.mbcType >= 0x01 && this.mbcType <= 0x13) {
            this.ramEnabled = (value & 0x0F) === 0x0A;
        }
    }
    
    // Handle ROM Bank Number register
    handleRomBankChange(value) {
        if (this.mbcType >= 0x01 && this.mbcType <= 0x03) {
            // MBC1: 5-bit bank number
            this.romBank = (this.romBank & 0x60) | (value & 0x1F);
            if (this.romBank === 0) this.romBank = 1; // Bank 0 maps to bank 1
        } 
        else if (this.mbcType >= 0x05 && this.mbcType <= 0x06) {
            // MBC2: 4-bit bank number
            this.romBank = value & 0x0F;
            if (this.romBank === 0) this.romBank = 1;
        } 
        else if (this.mbcType >= 0x0F && this.mbcType <= 0x13) {
            // MBC3: 7-bit bank number
            this.romBank = value & 0x7F;
            if (this.romBank === 0) this.romBank = 1;
        } 
        else if (this.mbcType >= 0x19 && this.mbcType <= 0x1E) {
            // MBC5: 9-bit bank number
            this.romBank = (this.romBank & 0x100) | value;
        }
        
        // Ensure the ROM bank is within valid range
        this.romBank %= this.romBanks;
        if (this.romBank === 0) this.romBank = 1;
    }
    
    // Handle RAM Bank Number or Upper ROM Bank bits
    handleRamBankChange(value) {
        if (this.mbcType >= 0x01 && this.mbcType <= 0x03) {
            // MBC1: 2-bit RAM bank or upper ROM bank bits
            if (this.romBankingMode) {
                // ROM Banking mode: use value as upper bits of ROM bank
                this.romBank = ((value & 0x03) << 5) | (this.romBank & 0x1F);
                if (this.romBank === 0) this.romBank = 1;
            } else {
                // RAM Banking mode: use value as RAM bank number
                this.ramBank = value & 0x03;
            }
        } 
        else if (this.mbcType >= 0x0F && this.mbcType <= 0x13) {
            // MBC3: RAM bank (or RTC register select)
            if (value <= 0x03) {
                this.ramBank = value;
            } else if (value >= 0x08 && value <= 0x0C) {
                // RTC register select - not implemented yet
            }
        } 
        else if (this.mbcType >= 0x19 && this.mbcType <= 0x1E) {
            // MBC5: Upper bit of 9-bit ROM bank or RAM bank
            if (addr <= 0x2FFF) {
                // Upper bit of ROM bank (for MBC5 only)
                this.romBank = (this.romBank & 0xFF) | ((value & 0x01) << 8);
            } else {
                // RAM bank
                this.ramBank = value & 0x0F;
            }
        }
        
        // Ensure the banks are within valid range
        this.romBank %= this.romBanks;
        if (this.romBank === 0) this.romBank = 1;
        this.ramBank %= Math.max(1, this.ramBanks);
    }
    
    // Handle ROM/RAM Mode Select
    handleBankingModeChange(value) {
        if (this.mbcType >= 0x01 && this.mbcType <= 0x03) {
            // MBC1: ROM/RAM mode select
            this.romBankingMode = (value & 0x01) === 0;
            
            if (this.romBankingMode) {
                // ROM Banking mode: reset RAM bank to 0
                this.ramBank = 0;
            } else {
                // RAM Banking mode: apply current RAM bank
                this.ramBank = this.ramBank & 0x03;
            }
        }
    }
    
    // Handle writing to external RAM
    handleRamWrite(addr, value) {
        if (this.ram && this.ramEnabled) {
            const ramAddr = (this.ramBank * 0x2000) + (addr - 0xA000);
            if (ramAddr < this.ramSize) {
                this.ram[ramAddr] = value;
            }
        }
    }
}

