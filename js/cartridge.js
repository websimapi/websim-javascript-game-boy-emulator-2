import { logger, toHex2, formatHexDump } from 'utils';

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
        
        // ROM header info
        this.headerInfo = null;
        this.title = "";
        
        logger.log('Cartridge component initialized');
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
                    
                    // Validate ROM basics
                    if (romData.length < 0x150) {
                        throw new Error(`Invalid ROM file: too small (${romData.length} bytes)`);
                    }
                    
                    logger.log(`ROM data loaded, size: ${romData.length} bytes`);
                    logger.log(`ROM first 16 bytes: ${Array.from(romData.slice(0, 16)).map(b => toHex2(b)).join(' ')}`);
                    
                    const success = this.loadROM(romData);
                    if (!success) {
                        throw new Error('Failed to load ROM data into cartridge');
                    }
                    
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
            return this.loadROM(this.rom);
        }
        return false;
    }
    
    // Load ROM data
    loadROM(romData) {
        // Validate ROM size
        if (romData.length < 0x150) {
            throw new Error('Invalid ROM: file too small');
        }
        
        this.rom = romData;
        
        // Read the cartridge header
        try {
            this.readCartridgeHeader();
        } catch (error) {
            logger.error('Error reading cartridge header:', error);
            throw new Error(`Failed to read cartridge header: ${error.message}`);
        }
        
        // Initialize RAM
        this.initializeRAM();
        
        // Reset MBC state
        this.reset();
        
        logger.log(`ROM loaded: ${this.getTitle()}`);
        logger.log(`MBC Type: ${this.mbcType} (${this.getROMTypeName()})`);
        logger.log(`ROM Size: ${this.romSize / 1024}KB (${this.romBanks} banks)`);
        logger.log(`RAM Size: ${this.ramSize / 1024}KB (${this.ramBanks} banks)`);
        
        // Log more detailed ROM info for debugging
        logger.log(`ROM Header: ${Array.from(romData.slice(0x100, 0x150)).map(b => toHex2(b)).join(' ')}`);
        
        const nintendoLogoValid = this.verifyNintendoLogo();
        const headerChecksumValid = this.verifyHeaderChecksum();
        
        logger.log(`Nintendo Logo check: ${nintendoLogoValid ? 'PASSED' : 'FAILED'}`);
        logger.log(`Header Checksum: ${headerChecksumValid ? 'VALID' : 'INVALID'}`);
        
        if (!nintendoLogoValid || !headerChecksumValid) {
            logger.warn('ROM validation issues detected, but continuing anyway');
        }
        
        // Verify basic ROM integrity
        this.verifyROM();
        
        // Dump the first few bytes of the game code for debugging
        const entryPoint = romData.slice(0x100, 0x150);
        logger.log(`Game entry point: ${Array.from(entryPoint).map(b => toHex2(b)).join(' ')}`);
        
        return true;
    }
    
    // Verify Nintendo logo in the ROM header
    verifyNintendoLogo() {
        // The Nintendo logo is stored at 0x0104-0x0133
        const logoData = [
            0xCE, 0xED, 0x66, 0x66, 0xCC, 0x0D, 0x00, 0x0B, 0x03, 0x73, 0x00, 0x83, 0x00, 0x0C, 0x00, 0x0D,
            0x00, 0x08, 0x11, 0x1F, 0x88, 0x89, 0x00, 0x0E, 0xDC, 0xCC, 0x6E, 0xE6, 0xDD, 0xDD, 0xD9, 0x99,
            0xBB, 0xBB, 0x67, 0x63, 0x6E, 0x0E, 0xEC, 0xCC, 0xDD, 0xDC, 0x99, 0x9F, 0xBB, 0xB9, 0x33, 0x3E
        ];
        
        for (let i = 0; i < logoData.length; i++) {
            if (this.rom[0x0104 + i] !== logoData[i]) {
                return false;
            }
        }
        
        return true;
    }
    
    // Verify header checksum
    verifyHeaderChecksum() {
        let checksum = 0;
        
        // Calculate checksum of addresses 0x0134-0x014C
        for (let i = 0x0134; i <= 0x014C; i++) {
            checksum = ((checksum - this.rom[i] - 1) & 0xFF);
        }
        
        // Compare with stored checksum at 0x014D
        return checksum === this.rom[0x014D];
    }
    
    // Verify global checksum (informational only, not enforced by device)
    verifyGlobalChecksum() {
        let checksum = 0;
        
        // Calculate checksum of the entire ROM (except the checksum bytes)
        for (let i = 0; i < this.rom.length; i++) {
            if (i !== 0x014E && i !== 0x014F) {
                checksum += this.rom[i];
            }
        }
        
        // Get the stored checksum
        const storedChecksum = (this.rom[0x014E] << 8) | this.rom[0x014F];
        
        // Compare (lower 16 bits only)
        return (checksum & 0xFFFF) === storedChecksum;
    }
    
    // Verify basic ROM integrity
    verifyROM() {
        // Check if ROM size is consistent with header
        if (this.rom.length < this.romSize) {
            logger.warn(`ROM file size (${this.rom.length}) is smaller than expected from header (${this.romSize})`);
        }
        
        // Check for valid MBC type
        const mbcImplementation = this.getMBCImplementation();
        if (mbcImplementation === 'unknown') {
            logger.warn(`MBC type ${toHex2(this.mbcType)} is not fully supported`);
        } else {
            logger.log(`Using MBC implementation: ${mbcImplementation}`);
        }
        
        // Global checksum is only informational
        const globalChecksumValid = this.verifyGlobalChecksum();
        logger.log(`Global checksum: ${globalChecksumValid ? 'VALID' : 'INVALID (often ignored)'}`);
        
        // Do a sample read to make sure ROM is accessible
        try {
            const entryPoint = this.read(0x100);
            logger.log(`ROM entry point: 0x${toHex2(entryPoint)}`);
        } catch (error) {
            logger.error('Failed to read ROM entry point:', error);
            throw new Error('Failed to verify ROM read access');
        }
    }
    
    // Check if a ROM is loaded
    isLoaded() {
        return this.rom !== null;
    }
    
    // Read the cartridge header to determine ROM/RAM size and MBC type
    readCartridgeHeader() {
        if (!this.rom || this.rom.length < 0x150) {
            throw new Error('Invalid ROM: cannot read header');
        }
        
        // Create header info object
        this.headerInfo = {};
        
        // Get ROM title (0x0134-0x0143)
        this.title = '';
        let titleEnd = 0x0143;
        
        // CGB flag check - if CGB flag is present, title ends at 0x013E
        const cgbFlag = this.rom[0x0143];
        if (cgbFlag === 0x80 || cgbFlag === 0xC0) {
            titleEnd = 0x013E;
        }
        
        // Read title
        for (let i = 0x0134; i <= titleEnd; i++) {
            const charCode = this.rom[i];
            if (charCode === 0) break;
            this.title += String.fromCharCode(charCode);
        }
        
        this.headerInfo.title = this.title;
        
        // Get manufacturer code (0x013F-0x0142)
        let manufacturerCode = '';
        for (let i = 0x013F; i <= 0x0142; i++) {
            if (i <= titleEnd) continue; // Skip if part of the title
            manufacturerCode += String.fromCharCode(this.rom[i]);
        }
        this.headerInfo.manufacturerCode = manufacturerCode;
        
        // Get CGB flag (0x0143)
        this.headerInfo.cgbFlag = cgbFlag === 0x80 ? 'CGB Compatible' :
                                 cgbFlag === 0xC0 ? 'CGB Only' : 'Not CGB';
        
        // Get SGB flag (0x0146)
        this.headerInfo.sgbFlag = this.rom[0x0146] === 0x03 ? 'SGB Compatible' : 'Not SGB';
        
        // Get cartridge type (0x0147)
        this.mbcType = this.rom[0x0147];
        this.headerInfo.mbcType = this.mbcType;
        this.headerInfo.type = this.getROMTypeName();
        
        // Get ROM size (0x0148)
        const romSizeCode = this.rom[0x0148];
        
        if (romSizeCode <= 0x08) {
            this.romBanks = Math.pow(2, romSizeCode + 1);
            this.romSize = this.romBanks * 16 * 1024; // each bank is 16KB
        } else {
            // Special cases for larger ROMs
            switch (romSizeCode) {
                case 0x52: this.romBanks = 72; this.romSize = 72 * 16 * 1024; break;  // 1.1MB
                case 0x53: this.romBanks = 80; this.romSize = 80 * 16 * 1024; break;  // 1.2MB
                case 0x54: this.romBanks = 96; this.romSize = 96 * 16 * 1024; break;  // 1.5MB
                default: this.romBanks = 2; this.romSize = 32 * 1024; // Default to 32KB
            }
        }
        
        this.headerInfo.romSize = this.romSize / 1024;
        this.headerInfo.romBanks = this.romBanks;
        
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
        
        this.headerInfo.ramSize = this.ramSize / 1024;
        this.headerInfo.ramBanks = this.ramBanks;
        
        // Get destination code (0x014A)
        this.headerInfo.region = this.rom[0x014A] === 0 ? 'Japan' : 'Non-Japan';
        
        // Get ROM version (0x014C)
        this.headerInfo.version = this.rom[0x014C];
        
        // Get header checksum (0x014D)
        this.headerInfo.headerChecksum = this.rom[0x014D];
        
        // Get global checksum (0x014E-0x014F)
        this.headerInfo.globalChecksum = (this.rom[0x014E] << 8) | this.rom[0x014F];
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
            default: return `UNKNOWN (${toHex2(this.mbcType)})`;
        }
    }
    
    // Get the MBC controller implementation type
    getMBCImplementation() {
        if (this.mbcType === 0x00) return 'none';
        if (this.mbcType >= 0x01 && this.mbcType <= 0x03) return 'mbc1';
        if (this.mbcType === 0x05 || this.mbcType === 0x06) return 'mbc2';
        if (this.mbcType >= 0x0F && this.mbcType <= 0x13) return 'mbc3';
        if (this.mbcType >= 0x19 && this.mbcType <= 0x1E) return 'mbc5';
        return 'unknown';
    }
    
    // Get all ROM info as an object for display
    getROMInfo() {
        if (!this.headerInfo) {
            return { error: 'No ROM header information available' };
        }
        
        return {
            ...this.headerInfo,
            bankingMode: this.romBankingMode ? 'ROM Banking' : 'RAM Banking',
            ramEnabled: this.ramEnabled ? 'Yes' : 'No',
            mbcImplementation: this.getMBCImplementation()
        };
    }
    
    // Read from ROM/RAM
    read(addr) {
        if (!this.rom) {
            logger.error(`Attempt to read from cartridge at 0x${addr.toString(16)} when no ROM is loaded`);
            return 0xFF;
        }
        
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
        if (!this.rom) {
            logger.error(`Attempt to write to cartridge at 0x${addr.toString(16)} when no ROM is loaded`);
            return;
        }
        
        if (addr <= 0x1FFF) {
            // RAM Enable (0x0000-0x1FFF)
            this.handleRamEnable(addr, value);
        } 
        else if (addr <= 0x3FFF) {
            // ROM Bank Number (0x2000-0x3FFF)
            this.handleRomBankChange(addr, value);
        } 
        else if (addr <= 0x5FFF) {
            // RAM Bank Number or Upper ROM Bank bits (0x4000-0x5FFF)
            this.handleRamBankChange(addr, value);
        } 
        else if (addr <= 0x7FFF) {
            // ROM/RAM Mode Select (0x6000-0x7FFF)
            this.handleBankingModeChange(addr, value);
        } 
        else if (addr >= 0xA000 && addr <= 0xBFFF) {
            // External RAM write (0xA000-0xBFFF)
            this.handleRamWrite(addr, value);
        }
    }
    
    // Handle RAM Enable register
    handleRamEnable(addr, value) {
        const mbcImpl = this.getMBCImplementation();
        
        if (mbcImpl === 'none') return; // ROM only cartridge
        
        // For most MBCs, RAM is enabled when the lower 4 bits are 0x0A
        if (mbcImpl === 'mbc1' || mbcImpl === 'mbc3' || mbcImpl === 'mbc5') {
            this.ramEnabled = (value & 0x0F) === 0x0A;
            logger.log(`RAM ${this.ramEnabled ? 'enabled' : 'disabled'}`);
        }
        else if (mbcImpl === 'mbc2') {
            // For MBC2, bit 4 of the address must be 0
            if ((addr & 0x10) === 0) {
                this.ramEnabled = (value & 0x0F) === 0x0A;
                logger.log(`MBC2 RAM ${this.ramEnabled ? 'enabled' : 'disabled'}`);
            }
        }
    }
    
    // Handle ROM Bank Number register
    handleRomBankChange(addr, value) {
        const oldBank = this.romBank;
        const mbcImpl = this.getMBCImplementation();
        
        if (mbcImpl === 'none') return; // ROM only cartridge
        
        if (mbcImpl === 'mbc1') {
            // MBC1: 5-bit bank number
            this.romBank = (this.romBank & 0x60) | (value & 0x1F);
            if (this.romBank === 0) this.romBank = 1; // Bank 0 maps to bank 1
        } 
        else if (mbcImpl === 'mbc2') {
            // MBC2: 4-bit bank number
            if (addr & 0x0100) { // Bit 8 of address must be 1
                this.romBank = value & 0x0F;
                if (this.romBank === 0) this.romBank = 1;
            }
        } 
        else if (mbcImpl === 'mbc3') {
            // MBC3: 7-bit bank number
            this.romBank = value & 0x7F;
            if (this.romBank === 0) this.romBank = 1;
        } 
        else if (mbcImpl === 'mbc5') {
            // MBC5: 9-bit bank number (this is the lower 8 bits)
            this.romBank = (this.romBank & 0x100) | value;
        }
        
        // Ensure the ROM bank is within valid range
        this.romBank %= this.romBanks;
        if (this.romBank === 0) this.romBank = 1;
        
        if (oldBank !== this.romBank) {
            logger.log(`ROM bank changed: ${oldBank} -> ${this.romBank}`);
        }
    }
    
    // Handle RAM Bank Number or Upper ROM Bank bits
    handleRamBankChange(addr, value) {
        const mbcImpl = this.getMBCImplementation();
        
        if (mbcImpl === 'none') return; // ROM only cartridge
        
        if (mbcImpl === 'mbc1') {
            // MBC1: 2-bit RAM bank or upper ROM bank bits
            if (this.romBankingMode) {
                // ROM Banking mode: use value as upper bits of ROM bank
                const oldBank = this.romBank;
                this.romBank = ((value & 0x03) << 5) | (this.romBank & 0x1F);
                if (this.romBank === 0) this.romBank = 1;
                if (oldBank !== this.romBank) {
                    logger.log(`ROM bank changed (upper bits): ${oldBank} -> ${this.romBank}`);
                }
            } else {
                // RAM Banking mode: use value as RAM bank number
                const oldBank = this.ramBank;
                this.ramBank = value & 0x03;
                if (oldBank !== this.ramBank) {
                    logger.log(`RAM bank changed: ${oldBank} -> ${this.ramBank}`);
                }
            }
        } 
        else if (mbcImpl === 'mbc3') {
            // MBC3: RAM bank (or RTC register select)
            if (value <= 0x03) {
                const oldBank = this.ramBank;
                this.ramBank = value;
                if (oldBank !== this.ramBank) {
                    logger.log(`RAM bank changed: ${oldBank} -> ${this.ramBank}`);
                }
            } else if (value >= 0x08 && value <= 0x0C) {
                // RTC register select - not implemented yet
                logger.log(`RTC register selected: ${toHex2(value)} (not implemented)`);
            }
        } 
        else if (mbcImpl === 'mbc5') {
            // MBC5: Upper bit of 9-bit ROM bank or RAM bank
            if (addr <= 0x2FFF) {
                // Upper bit of ROM bank (for MBC5 only)
                const oldBank = this.romBank;
                this.romBank = (this.romBank & 0xFF) | ((value & 0x01) << 8);
                if (oldBank !== this.romBank) {
                    logger.log(`ROM bank changed (upper bit): ${oldBank} -> ${this.romBank}`);
                }
            } else {
                // RAM bank
                const oldBank = this.ramBank;
                this.ramBank = value & 0x0F;
                if (oldBank !== this.ramBank) {
                    logger.log(`RAM bank changed: ${oldBank} -> ${this.ramBank}`);
                }
            }
        }
        
        // Ensure the banks are within valid range
        this.romBank %= this.romBanks;
        if (this.romBank === 0) this.romBank = 1;
        this.ramBank %= Math.max(1, this.ramBanks);
    }
    
    // Handle ROM/RAM Mode Select
    handleBankingModeChange(addr, value) {
        if (this.getMBCImplementation() === 'mbc1') {
            // MBC1: ROM/RAM mode select
            const oldMode = this.romBankingMode;
            this.romBankingMode = (value & 0x01) === 0;
            
            if (oldMode !== this.romBankingMode) {
                logger.log(`Banking mode changed: ${oldMode ? 'ROM' : 'RAM'} -> ${this.romBankingMode ? 'ROM' : 'RAM'}`);
            }
            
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
    
    // Initialize RAM based on the size determined from the header
    initializeRAM() {
        if (this.ramSize > 0) {
            this.ram = new Uint8Array(this.ramSize);
            // Initialize RAM with a pattern for debugging
            for (let i = 0; i < this.ramSize; i++) {
                this.ram[i] = 0xFF;
            }
            logger.log(`Initialized ${this.ramSize / 1024}KB of cartridge RAM`);
        } else {
            this.ram = null;
            logger.log('No cartridge RAM to initialize');
        }
    }
}