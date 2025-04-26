import { bytesToWord, wordToBytes, signedByte, testBit, setBit, resetBit, toHex2, toHex4, logger } from 'utils';

export class CPU {
    constructor(mmu) {
        this.mmu = mmu;
        
        // CPU registers
        this.registers = {
            a: 0, // Accumulator
            f: 0, // Flags: Zero (Z), Subtract (N), Half Carry (H), Carry (C)
            b: 0,
            c: 0,
            d: 0,
            e: 0,
            h: 0,
            l: 0,
            pc: 0, // Program Counter
            sp: 0  // Stack Pointer
        };
        
        // Interrupt Master Enable flag
        this.ime = false;
        this.pendingIME = false; // For EI delayed effect
        
        // Halt and stop states
        this.halted = false;
        this.stopped = false;
        
        // Cycle count
        this.cycles = 0;
        
        // Initialize instruction set
        this.initInstructions();
        
        // Reset CPU to initial state
        this.reset();
    }
    
    reset() {
        // Initialize registers similar to after boot ROM
        this.registers.a = 0x01;
        this.registers.f = 0xB0; // Z:1, N:0, H:1, C:1
        this.registers.b = 0x00;
        this.registers.c = 0x13;
        this.registers.d = 0x00;
        this.registers.e = 0xD8;
        this.registers.h = 0x01;
        this.registers.l = 0x4D;
        this.registers.sp = 0xFFFE;
        this.registers.pc = 0x0100; // Skip boot ROM, start at 0x0100
        
        this.ime = true;
        this.pendingIME = false;
        this.halted = false;
        this.stopped = false;
        this.cycles = 0;
    }
    
    // Register getters/setters
    get a() { return this.registers.a; }
    set a(val) { this.registers.a = val & 0xFF; }
    
    get f() { return this.registers.f; }
    set f(val) { this.registers.f = val & 0xF0; } // Lower 4 bits always 0
    
    get b() { return this.registers.b; }
    set b(val) { this.registers.b = val & 0xFF; }
    
    get c() { return this.registers.c; }
    set c(val) { this.registers.c = val & 0xFF; }
    
    get d() { return this.registers.d; }
    set d(val) { this.registers.d = val & 0xFF; }
    
    get e() { return this.registers.e; }
    set e(val) { this.registers.e = val & 0xFF; }
    
    get h() { return this.registers.h; }
    set h(val) { this.registers.h = val & 0xFF; }
    
    get l() { return this.registers.l; }
    set l(val) { this.registers.l = val & 0xFF; }
    
    get pc() { return this.registers.pc; }
    set pc(val) { this.registers.pc = val & 0xFFFF; }
    
    get sp() { return this.registers.sp; }
    set sp(val) { this.registers.sp = val & 0xFFFF; }
    
    // 16-bit register pair getters/setters
    get af() { return (this.a << 8) | this.f; }
    set af(val) { 
        this.a = (val >> 8) & 0xFF;
        this.f = val & 0xF0; // Lower 4 bits always 0
    }
    
    get bc() { return (this.b << 8) | this.c; }
    set bc(val) {
        this.b = (val >> 8) & 0xFF;
        this.c = val & 0xFF;
    }
    
    get de() { return (this.d << 8) | this.e; }
    set de(val) {
        this.d = (val >> 8) & 0xFF;
        this.e = val & 0xFF;
    }
    
    get hl() { return (this.h << 8) | this.l; }
    set hl(val) {
        this.h = (val >> 8) & 0xFF;
        this.l = val & 0xFF;
    }
    
    // Flag getters/setters
    get zeroFlag() { return (this.f & 0x80) !== 0; }
    set zeroFlag(val) {
        if (val) {
            this.f |= 0x80;
        } else {
            this.f &= ~0x80;
        }
    }
    
    get subtractFlag() { return (this.f & 0x40) !== 0; }
    set subtractFlag(val) {
        if (val) {
            this.f |= 0x40;
        } else {
            this.f &= ~0x40;
        }
    }
    
    get halfCarryFlag() { return (this.f & 0x20) !== 0; }
    set halfCarryFlag(val) {
        if (val) {
            this.f |= 0x20;
        } else {
            this.f &= ~0x20;
        }
    }
    
    get carryFlag() { return (this.f & 0x10) !== 0; }
    set carryFlag(val) {
        if (val) {
            this.f |= 0x10;
        } else {
            this.f &= ~0x10;
        }
    }
    
    // Memory access helpers
    readByte(addr) {
        return this.mmu.read(addr);
    }
    
    writeByte(addr, value) {
        this.mmu.write(addr, value);
    }
    
    readWord(addr) {
        const low = this.readByte(addr);
        const high = this.readByte(addr + 1);
        return (high << 8) | low;
    }
    
    writeWord(addr, value) {
        this.writeByte(addr, value & 0xFF);
        this.writeByte(addr + 1, (value >> 8) & 0xFF);
    }
    
    // Stack operations
    pushWord(value) {
        this.sp = (this.sp - 2) & 0xFFFF;
        this.writeWord(this.sp, value);
    }
    
    popWord() {
        const value = this.readWord(this.sp);
        this.sp = (this.sp + 2) & 0xFFFF;
        return value;
    }
    
    // Fetch the next byte from memory at PC and increment PC
    fetchByte() {
        const byte = this.readByte(this.pc);
        this.pc = (this.pc + 1) & 0xFFFF;
        return byte;
    }
    
    // Fetch the next word (2 bytes) from memory at PC and increment PC by 2
    fetchWord() {
        const word = this.readWord(this.pc);
        this.pc = (this.pc + 2) & 0xFFFF;
        return word;
    }
    
    // Request an interrupt
    requestInterrupt(interruptBit) {
        // Set the requested interrupt bit in IF register (0xFF0F)
        let interruptFlags = this.readByte(0xFF0F);
        interruptFlags = setBit(interruptFlags, interruptBit);
        this.writeByte(0xFF0F, interruptFlags);
        
        // If halted, the CPU should resume
        if (this.halted) {
            this.halted = false;
        }
    }
    
    // Handle interrupts
    handleInterrupts() {
        if (!this.ime) return false;
        
        const interruptFlags = this.readByte(0xFF0F);
        const interruptEnable = this.readByte(0xFFFF);
        
        // If no enabled interrupts are requested, return
        if ((interruptFlags & interruptEnable & 0x1F) === 0) return false;
        
        // Handle requested and enabled interrupts
        for (let i = 0; i < 5; i++) {
            if (testBit(interruptFlags, i) && testBit(interruptEnable, i)) {
                // Disable further interrupts
                this.ime = false;
                
                // Clear the interrupt flag
                this.writeByte(0xFF0F, resetBit(interruptFlags, i));
                
                // Push PC onto stack
                this.pushWord(this.pc);
                
                // Jump to interrupt handler
                switch (i) {
                    case 0: this.pc = 0x0040; break; // V-Blank
                    case 1: this.pc = 0x0048; break; // STAT
                    case 2: this.pc = 0x0050; break; // Timer
                    case 3: this.pc = 0x0058; break; // Serial
                    case 4: this.pc = 0x0060; break; // Joypad
                }
                
                // Interrupt takes 5 machine cycles (20 clock cycles)
                return true;
            }
        }
        
        return false;
    }
    
    // Execute a single instruction and return the number of machine cycles used
    step() {
        // Apply pending IME change from EI instruction
        if (this.pendingIME) {
            this.ime = true;
            this.pendingIME = false;
        }
        
        // Handle interrupts (if any)
        if (this.handleInterrupts()) {
            this.cycles += 5; // Interrupts take 5 machine cycles
            return 20; // Return clock cycles (5 machine cycles = 20 clock cycles)
        }
        
        // If CPU is halted, return 1 machine cycle (4 clock cycles)
        if (this.halted) {
            this.cycles += 1;
            return 4;
        }
        
        // Fetch opcode
        const opcode = this.fetchByte();
        
        // Check for CB-prefixed opcode
        if (opcode === 0xCB) {
            const cbOpcode = this.fetchByte();
            const cbInstruction = this.cbInstructions[cbOpcode];
            
            if (!cbInstruction) {
                throw new Error(`Unknown CB-prefixed opcode: 0xCB ${cbOpcode.toString(16).padStart(2, '0').toUpperCase()}`);
            }
            
            const machineCycles = cbInstruction.call(this);
            this.cycles += machineCycles;
            return machineCycles * 4; // Return clock cycles
        }
        
        // Regular opcode
        const instruction = this.instructions[opcode];
        
        if (!instruction) {
            throw new Error(`Unknown opcode: ${opcode.toString(16).padStart(2, '0').toUpperCase()}`);
        }
        
        const machineCycles = instruction.call(this);
        this.cycles += machineCycles;
        return machineCycles * 4; // Return clock cycles
    }
    
    // CPU state for debugging
    getState() {
        return {
            a: this.a,
            f: this.f,
            b: this.b,
            c: this.c,
            d: this.d,
            e: this.e,
            h: this.h,
            l: this.l,
            pc: this.pc,
            sp: this.sp,
            flags: {
                z: this.zeroFlag,
                n: this.subtractFlag,
                h: this.halfCarryFlag,
                c: this.carryFlag
            },
            ime: this.ime,
            halted: this.halted,
            cycles: this.cycles
        };
    }
    
    // Initialize instruction set
    initInstructions() {
        // Regular instructions (non-CB prefixed)
        this.instructions = [];
        
        // LD r,r' - Load register to register
        // 8-bit loads
        this.instructions[0x40] = function() { this.b = this.b; return 1; }; // LD B,B
        this.instructions[0x41] = function() { this.b = this.c; return 1; }; // LD B,C
        this.instructions[0x42] = function() { this.b = this.d; return 1; }; // LD B,D
        this.instructions[0x43] = function() { this.b = this.e; return 1; }; // LD B,E
        this.instructions[0x44] = function() { this.b = this.h; return 1; }; // LD B,H
        this.instructions[0x45] = function() { this.b = this.l; return 1; }; // LD B,L
        this.instructions[0x46] = function() { this.b = this.readByte(this.hl); return 2; }; // LD B,(HL)
        this.instructions[0x47] = function() { this.b = this.a; return 1; }; // LD B,A
        
        this.instructions[0x48] = function() { this.c = this.b; return 1; }; // LD C,B
        this.instructions[0x49] = function() { this.c = this.c; return 1; }; // LD C,C
        this.instructions[0x4A] = function() { this.c = this.d; return 1; }; // LD C,D
        this.instructions[0x4B] = function() { this.c = this.e; return 1; }; // LD C,E
        this.instructions[0x4C] = function() { this.c = this.h; return 1; }; // LD C,H
        this.instructions[0x4D] = function() { this.c = this.l; return 1; }; // LD C,L
        this.instructions[0x4E] = function() { this.c = this.readByte(this.hl); return 2; }; // LD C,(HL)
        this.instructions[0x4F] = function() { this.c = this.a; return 1; }; // LD C,A
        
        this.instructions[0x50] = function() { this.d = this.b; return 1; }; // LD D,B
        this.instructions[0x51] = function() { this.d = this.c; return 1; }; // LD D,C
        this.instructions[0x52] = function() { this.d = this.d; return 1; }; // LD D,D
        this.instructions[0x53] = function() { this.d = this.e; return 1; }; // LD D,E
        this.instructions[0x54] = function() { this.d = this.h; return 1; }; // LD D,H
        this.instructions[0x55] = function() { this.d = this.l; return 1; }; // LD D,L
        this.instructions[0x56] = function() { this.d = this.readByte(this.hl); return 2; }; // LD D,(HL)
        this.instructions[0x57] = function() { this.d = this.a; return 1; }; // LD D,A
        
        this.instructions[0x58] = function() { this.e = this.b; return 1; }; // LD E,B
        this.instructions[0x59] = function() { this.e = this.c; return 1; }; // LD E,C
        this.instructions[0x5A] = function() { this.e = this.d; return 1; }; // LD E,D
        this.instructions[0x5B] = function() { this.e = this.e; return 1; }; // LD E,E
        this.instructions[0x5C] = function() { this.e = this.h; return 1; }; // LD E,H
        this.instructions[0x5D] = function() { this.e = this.l; return 1; }; // LD E,L
        this.instructions[0x5E] = function() { this.e = this.readByte(this.hl); return 2; }; // LD E,(HL)
        this.instructions[0x5F] = function() { this.e = this.a; return 1; }; // LD E,A
        
        this.instructions[0x60] = function() { this.h = this.b; return 1; }; // LD H,B
        this.instructions[0x61] = function() { this.h = this.c; return 1; }; // LD H,C
        this.instructions[0x62] = function() { this.h = this.d; return 1; }; // LD H,D
        this.instructions[0x63] = function() { this.h = this.e; return 1; }; // LD H,E
        this.instructions[0x64] = function() { this.h = this.h; return 1; }; // LD H,H
        this.instructions[0x65] = function() { this.h = this.l; return 1; }; // LD H,L
        this.instructions[0x66] = function() { this.h = this.readByte(this.hl); return 2; }; // LD H,(HL)
        this.instructions[0x67] = function() { this.h = this.a; return 1; }; // LD H,A
        
        this.instructions[0x68] = function() { this.l = this.b; return 1; }; // LD L,B
        this.instructions[0x69] = function() { this.l = this.c; return 1; }; // LD L,C
        this.instructions[0x6A] = function() { this.l = this.d; return 1; }; // LD L,D
        this.instructions[0x6B] = function() { this.l = this.e; return 1; }; // LD L,E
        this.instructions[0x6C] = function() { this.l = this.h; return 1; }; // LD L,H
        this.instructions[0x6D] = function() { this.l = this.l; return 1; }; // LD L,L
        this.instructions[0x6E] = function() { this.l = this.readByte(this.hl); return 2; }; // LD L,(HL)
        this.instructions[0x6F] = function() { this.l = this.a; return 1; }; // LD L,A
        
        this.instructions[0x70] = function() { this.writeByte(this.hl, this.b); return 2; }; // LD (HL),B
        this.instructions[0x71] = function() { this.writeByte(this.hl, this.c); return 2; }; // LD (HL),C
        this.instructions[0x72] = function() { this.writeByte(this.hl, this.d); return 2; }; // LD (HL),D
        this.instructions[0x73] = function() { this.writeByte(this.hl, this.e); return 2; }; // LD (HL),E
        this.instructions[0x74] = function() { this.writeByte(this.hl, this.h); return 2; }; // LD (HL),H
        this.instructions[0x75] = function() { this.writeByte(this.hl, this.l); return 2; }; // LD (HL),L
        this.instructions[0x77] = function() { this.writeByte(this.hl, this.a); return 2; }; // LD (HL),A
        
        this.instructions[0x78] = function() { this.a = this.b; return 1; }; // LD A,B
        this.instructions[0x79] = function() { this.a = this.c; return 1; }; // LD A,C
        this.instructions[0x7A] = function() { this.a = this.d; return 1; }; // LD A,D
        this.instructions[0x7B] = function() { this.a = this.e; return 1; }; // LD A,E
        this.instructions[0x7C] = function() { this.a = this.h; return 1; }; // LD A,H
        this.instructions[0x7D] = function() { this.a = this.l; return 1; }; // LD A,L
        this.instructions[0x7E] = function() { this.a = this.readByte(this.hl); return 2; }; // LD A,(HL)
        this.instructions[0x7F] = function() { this.a = this.a; return 1; }; // LD A,A
        
        // LD r,n - Load immediate
        this.instructions[0x06] = function() { this.b = this.fetchByte(); return 2; }; // LD B,n
        this.instructions[0x0E] = function() { this.c = this.fetchByte(); return 2; }; // LD C,n
        this.instructions[0x16] = function() { this.d = this.fetchByte(); return 2; }; // LD D,n
        this.instructions[0x1E] = function() { this.e = this.fetchByte(); return 2; }; // LD E,n
        this.instructions[0x26] = function() { this.h = this.fetchByte(); return 2; }; // LD H,n
        this.instructions[0x2E] = function() { this.l = this.fetchByte(); return 2; }; // LD L,n
        this.instructions[0x36] = function() { this.writeByte(this.hl, this.fetchByte()); return 3; }; // LD (HL),n
        this.instructions[0x3E] = function() { this.a = this.fetchByte(); return 2; }; // LD A,n
        
        // LD A,(rr) - Load indirect
        this.instructions[0x0A] = function() { this.a = this.readByte(this.bc); return 2; }; // LD A,(BC)
        this.instructions[0x1A] = function() { this.a = this.readByte(this.de); return 2; }; // LD A,(DE)
        this.instructions[0xFA] = function() { this.a = this.readByte(this.fetchWord()); return 4; }; // LD A,(nn)
        
        // LD (rr),A - Store indirect
        this.instructions[0x02] = function() { this.writeByte(this.bc, this.a); return 2; }; // LD (BC),A
        this.instructions[0x12] = function() { this.writeByte(this.de, this.a); return 2; }; // LD (DE),A
        this.instructions[0xEA] = function() { this.writeByte(this.fetchWord(), this.a); return 4; }; // LD (nn),A
        
        // LDH A,(n) / LDH (n),A - Load/Store high RAM
        this.instructions[0xF0] = function() { this.a = this.readByte(0xFF00 + this.fetchByte()); return 3; }; // LDH A,(n)
        this.instructions[0xE0] = function() { this.writeByte(0xFF00 + this.fetchByte(), this.a); return 3; }; // LDH (n),A
        
        // LDH A,(C) / LDH (C),A - Load/Store high RAM with C offset
        this.instructions[0xF2] = function() { this.a = this.readByte(0xFF00 + this.c); return 2; }; // LD A,(C)
        this.instructions[0xE2] = function() { this.writeByte(0xFF00 + this.c, this.a); return 2; }; // LD (C),A
        
        // LD (HL+),A / LD (HL-),A - Load/Store with increment/decrement
        this.instructions[0x22] = function() { 
            this.writeByte(this.hl, this.a); 
            this.hl = (this.hl + 1) & 0xFFFF; 
            return 2; 
        }; // LD (HL+),A
        
        this.instructions[0x32] = function() { 
            this.writeByte(this.hl, this.a); 
            this.hl = (this.hl - 1) & 0xFFFF; 
            return 2; 
        }; // LD (HL-),A
        
        // LD A,(HL+) / LD A,(HL-) - Load with increment/decrement
        this.instructions[0x2A] = function() { 
            this.a = this.readByte(this.hl); 
            this.hl = (this.hl + 1) & 0xFFFF; 
            return 2; 
        }; // LD A,(HL+)
        
        this.instructions[0x3A] = function() { 
            this.a = this.readByte(this.hl); 
            this.hl = (this.hl - 1) & 0xFFFF; 
            return 2; 
        }; // LD A,(HL-)
        
        // 16-bit loads
        this.instructions[0x01] = function() { this.bc = this.fetchWord(); return 3; }; // LD BC,nn
        this.instructions[0x11] = function() { this.de = this.fetchWord(); return 3; }; // LD DE,nn
        this.instructions[0x21] = function() { this.hl = this.fetchWord(); return 3; }; // LD HL,nn
        this.instructions[0x31] = function() { this.sp = this.fetchWord(); return 3; }; // LD SP,nn
        
        this.instructions[0xF9] = function() { this.sp = this.hl; return 2; }; // LD SP,HL
        
        // 0xF8 - LD HL,SP+n
        this.instructions[0xF8] = function() {
            const offset = signedByte(this.fetchByte());
            const result = (this.sp + offset) & 0xFFFF;
            
            // Set flags
            this.zeroFlag = false;
            this.subtractFlag = false;
            this.halfCarryFlag = ((this.sp & 0xF) + (offset & 0xF)) > 0xF;
            this.carryFlag = ((this.sp & 0xFF) + (offset & 0xFF)) > 0xFF;
            
            this.hl = result;
            return 3;
        };
        
        // 0x08 - LD (nn),SP
        this.instructions[0x08] = function() {
            const addr = this.fetchWord();
            this.writeWord(addr, this.sp);
            return 5;
        };
        
        // Stack operations
        // PUSH rr
        this.instructions[0xF5] = function() { this.pushWord(this.af); return 4; }; // PUSH AF
        this.instructions[0xC5] = function() { this.pushWord(this.bc); return 4; }; // PUSH BC
        this.instructions[0xD5] = function() { this.pushWord(this.de); return 4; }; // PUSH DE
        this.instructions[0xE5] = function() { this.pushWord(this.hl); return 4; }; // PUSH HL
        
        // POP rr
        this.instructions[0xF1] = function() { this.af = this.popWord() & 0xFFF0; return 3; }; // POP AF (F register lower 4 bits always zero)
        this.instructions[0xC1] = function() { this.bc = this.popWord(); return 3; }; // POP BC
        this.instructions[0xD1] = function() { this.de = this.popWord(); return 3; }; // POP DE
        this.instructions[0xE1] = function() { this.hl = this.popWord(); return 3; }; // POP HL
        
        // 8-bit arithmetic/logic operations
        // ADD A,r
        this.instructions[0x80] = function() { return this.ADD_A(this.b); }; // ADD A,B
        this.instructions[0x81] = function() { return this.ADD_A(this.c); }; // ADD A,C
        this.instructions[0x82] = function() { return this.ADD_A(this.d); }; // ADD A,D
        this.instructions[0x83] = function() { return this.ADD_A(this.e); }; // ADD A,E
        this.instructions[0x84] = function() { return this.ADD_A(this.h); }; // ADD A,H
        this.instructions[0x85] = function() { return this.ADD_A(this.l); }; // ADD A,L
        this.instructions[0x86] = function() { return this.ADD_A(this.readByte(this.hl), 2); }; // ADD A,(HL)
        this.instructions[0x87] = function() { return this.ADD_A(this.a); }; // ADD A,A
        this.instructions[0xC6] = function() { return this.ADD_A(this.fetchByte(), 2); }; // ADD A,n
        
        // ADC A,r
        this.instructions[0x88] = function() { return this.ADC_A(this.b); }; // ADC A,B
        this.instructions[0x89] = function() { return this.ADC_A(this.c); }; // ADC A,C
        this.instructions[0x8A] = function() { return this.ADC_A(this.d); }; // ADC A,D
        this.instructions[0x8B] = function() { return this.ADC_A(this.e); }; // ADC A,E
        this.instructions[0x8C] = function() { return this.ADC_A(this.h); }; // ADC A,H
        this.instructions[0x8D] = function() { return this.ADC_A(this.l); }; // ADC A,L
        this.instructions[0x8E] = function() { return this.ADC_A(this.readByte(this.hl), 2); }; // ADC A,(HL)
        this.instructions[0x8F] = function() { return this.ADC_A(this.a); }; // ADC A,A
        this.instructions[0xCE] = function() { return this.ADC_A(this.fetchByte(), 2); }; // ADC A,n
        
        // SUB A,r
        this.instructions[0x90] = function() { return this.SUB_A(this.b); }; // SUB A,B
        this.instructions[0x91] = function() { return this.SUB_A(this.c); }; // SUB A,C
        this.instructions[0x92] = function() { return this.SUB_A(this.d); }; // SUB A,D
        this.instructions[0x93] = function() { return this.SUB_A(this.e); }; // SUB A,E
        this.instructions[0x94] = function() { return this.SUB_A(this.h); }; // SUB A,H
        this.instructions[0x95] = function() { return this.SUB_A(this.l); }; // SUB A,L
        this.instructions[0x96] = function() { return this.SUB_A(this.readByte(this.hl), 2); }; // SUB A,(HL)
        this.instructions[0x97] = function() { return this.SUB_A(this.a); }; // SUB A,A
        this.instructions[0xD6] = function() { return this.SUB_A(this.fetchByte(), 2); }; // SUB A,n
        
        // SBC A,r
        this.instructions[0x98] = function() { return this.SBC_A(this.b); }; // SBC A,B
        this.instructions[0x99] = function() { return this.SBC_A(this.c); }; // SBC A,C
        this.instructions[0x9A] = function() { return this.SBC_A(this.d); }; // SBC A,D
        this.instructions[0x9B] = function() { return this.SBC_A(this.e); }; // SBC A,E
        this.instructions[0x9C] = function() { return this.SBC_A(this.h); }; // SBC A,H
        this.instructions[0x9D] = function() { return this.SBC_A(this.l); }; // SBC A,L
        this.instructions[0x9E] = function() { return this.SBC_A(this.readByte(this.hl), 2); }; // SBC A,(HL)
        this.instructions[0x9F] = function() { return this.SBC_A(this.a); }; // SBC A,A
        this.instructions[0xDE] = function() { return this.SBC_A(this.fetchByte(), 2); }; // SBC A,n
        
        // AND A,r
        this.instructions[0xA0] = function() { return this.AND_A(this.b); }; // AND A,B
        this.instructions[0xA1] = function() { return this.AND_A(this.c); }; // AND A,C
        this.instructions[0xA2] = function() { return this.AND_A(this.d); }; // AND A,D
        this.instructions[0xA3] = function() { return this.AND_A(this.e); }; // AND A,E
        this.instructions[0xA4] = function() { return this.AND_A(this.h); }; // AND A,H
        this.instructions[0xA5] = function() { return this.AND_A(this.l); }; // AND A,L
        this.instructions[0xA6] = function() { return this.AND_A(this.readByte(this.hl), 2); }; // AND A,(HL)
        this.instructions[0xA7] = function() { return this.AND_A(this.a); }; // AND A,A
        this.instructions[0xE6] = function() { return this.AND_A(this.fetchByte(), 2); }; // AND A,n
        
        // XOR A,r
        this.instructions[0xA8] = function() { return this.XOR_A(this.b); }; // XOR A,B
        this.instructions[0xA9] = function() { return this.XOR_A(this.c); }; // XOR A,C
        this.instructions[0xAA] = function() { return this.XOR_A(this.d); }; // XOR A,D
        this.instructions[0xAB] = function() { return this.XOR_A(this.e); }; // XOR A,E
        this.instructions[0xAC] = function() { return this.XOR_A(this.h); }; // XOR A,H
        this.instructions[0xAD] = function() { return this.XOR_A(this.l); }; // XOR A,L
        this.instructions[0xAE] = function() { return this.XOR_A(this.readByte(this.hl), 2); }; // XOR A,(HL)
        this.instructions[0xAF] = function() { return this.XOR_A(this.a); }; // XOR A,A
        this.instructions[0xEE] = function() { return this.XOR_A(this.fetchByte(), 2); }; // XOR A,n
        
        // OR A,r
        this.instructions[0xB0] = function() { return this.OR_A(this.b); }; // OR A,B
        this.instructions[0xB1] = function() { return this.OR_A(this.c); }; // OR A,C
        this.instructions[0xB2] = function() { return this.OR_A(this.d); }; // OR A,D
        this.instructions[0xB3] = function() { return this.OR_A(this.e); }; // OR A,E
        this.instructions[0xB4] = function() { return this.OR_A(this.h); }; // OR A,H
        this.instructions[0xB5] = function() { return this.OR_A(this.l); }; // OR A,L
        this.instructions[0xB6] = function() { return this.OR_A(this.readByte(this.hl), 2); }; // OR A,(HL)
        this.instructions[0xB7] = function() { return this.OR_A(this.a); }; // OR A,A
        this.instructions[0xF6] = function() { return this.OR_A(this.fetchByte(), 2); }; // OR A,n
        
        // CP A,r (Compare)
        this.instructions[0xB8] = function() { return this.CP_A(this.b); }; // CP A,B
        this.instructions[0xB9] = function() { return this.CP_A(this.c); }; // CP A,C
        this.instructions[0xBA] = function() { return this.CP_A(this.d); }; // CP A,D
        this.instructions[0xBB] = function() { return this.CP_A(this.e); }; // CP A,E
        this.instructions[0xBC] = function() { return this.CP_A(this.h); }; // CP A,H
        this.instructions[0xBD] = function() { return this.CP_A(this.l); }; // CP A,L
        this.instructions[0xBE] = function() { return this.CP_A(this.readByte(this.hl), 2); }; // CP A,(HL)
        this.instructions[0xBF] = function() { return this.CP_A(this.a); }; // CP A,A
        this.instructions[0xFE] = function() { return this.CP_A(this.fetchByte(), 2); }; // CP A,n
        
        // INC r (8-bit)
        this.instructions[0x04] = function() { this.b = this.INC_8(this.b); return 1; }; // INC B
        this.instructions[0x0C] = function() { this.c = this.INC_8(this.c); return 1; }; // INC C
        this.instructions[0x14] = function() { this.d = this.INC_8(this.d); return 1; }; // INC D
        this.instructions[0x1C] = function() { this.e = this.INC_8(this.e); return 1; }; // INC E
        this.instructions[0x24] = function() { this.h = this.INC_8(this.h); return 1; }; // INC H
        this.instructions[0x2C] = function() { this.l = this.INC_8(this.l); return 1; }; // INC L
        this.instructions[0x34] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.INC_8(value)); 
            return 3; 
        }; // INC (HL)
        this.instructions[0x3C] = function() { this.a = this.INC_8(this.a); return 1; }; // INC A
        
        // DEC r (8-bit)
        this.instructions[0x05] = function() { this.b = this.DEC_8(this.b); return 1; }; // DEC B
        this.instructions[0x0D] = function() { this.c = this.DEC_8(this.c); return 1; }; // DEC C
        this.instructions[0x15] = function() { this.d = this.DEC_8(this.d); return 1; }; // DEC D
        this.instructions[0x1D] = function() { this.e = this.DEC_8(this.e); return 1; }; // DEC E
        this.instructions[0x25] = function() { this.h = this.DEC_8(this.h); return 1; }; // DEC H
        this.instructions[0x2D] = function() { this.l = this.DEC_8(this.l); return 1; }; // DEC L
        this.instructions[0x35] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.DEC_8(value)); 
            return 3; 
        }; // DEC (HL)
        this.instructions[0x3D] = function() { this.a = this.DEC_8(this.a); return 1; }; // DEC A
        
        // 16-bit arithmetic
        // ADD HL,rr
        this.instructions[0x09] = function() { return this.ADD_HL(this.bc); }; // ADD HL,BC
        this.instructions[0x19] = function() { return this.ADD_HL(this.de); }; // ADD HL,DE
        this.instructions[0x29] = function() { return this.ADD_HL(this.hl); }; // ADD HL,HL
        this.instructions[0x39] = function() { return this.ADD_HL(this.sp); }; // ADD HL,SP
        
        // 16-bit INC/DEC
        this.instructions[0x03] = function() { this.bc = (this.bc + 1) & 0xFFFF; return 2; }; // INC BC
        this.instructions[0x13] = function() { this.de = (this.de + 1) & 0xFFFF; return 2; }; // INC DE
        this.instructions[0x23] = function() { this.hl = (this.hl + 1) & 0xFFFF; return 2; }; // INC HL
        this.instructions[0x33] = function() { this.sp = (this.sp + 1) & 0xFFFF; return 2; }; // INC SP
        
        this.instructions[0x0B] = function() { this.bc = (this.bc - 1) & 0xFFFF; return 2; }; // DEC BC
        this.instructions[0x1B] = function() { this.de = (this.de - 1) & 0xFFFF; return 2; }; // DEC DE
        this.instructions[0x2B] = function() { this.hl = (this.hl - 1) & 0xFFFF; return 2; }; // DEC HL
        this.instructions[0x3B] = function() { this.sp = (this.sp - 1) & 0xFFFF; return 2; }; // DEC SP
        
        // ADD SP,n
        this.instructions[0xE8] = function() {
            const n = signedByte(this.fetchByte());
            
            // Set flags
            this.zeroFlag = false;
            this.subtractFlag = false;
            this.halfCarryFlag = ((this.sp & 0xF) + (n & 0xF)) > 0xF;
            this.carryFlag = ((this.sp & 0xFF) + (n & 0xFF)) > 0xFF;
            
            this.sp = (this.sp + n) & 0xFFFF;
            return 4;
        };
        
        // Jumps and calls
        // JP nn - Absolute jump
        this.instructions[0xC3] = function() {
            this.pc = this.fetchWord();
            return 4;
        };
        
        // Conditional jumps
        this.instructions[0xC2] = function() { return this.JP_cc(!this.zeroFlag); }; // JP NZ,nn
        this.instructions[0xCA] = function() { return this.JP_cc(this.zeroFlag); }; // JP Z,nn
        this.instructions[0xD2] = function() { return this.JP_cc(!this.carryFlag); }; // JP NC,nn
        this.instructions[0xDA] = function() { return this.JP_cc(this.carryFlag); }; // JP C,nn
        
        // JP (HL) - Jump to address in HL
        this.instructions[0xE9] = function() {
            this.pc = this.hl;
            return 1;
        };
        
        // JR n - Relative jump
        this.instructions[0x18] = function() {
            const offset = signedByte(this.fetchByte());
            this.pc = (this.pc + offset) & 0xFFFF;
            return 3;
        };
        
        // Conditional relative jumps
        this.instructions[0x20] = function() { return this.JR_cc(!this.zeroFlag); }; // JR NZ,n
        this.instructions[0x28] = function() { return this.JR_cc(this.zeroFlag); }; // JR Z,n
        this.instructions[0x30] = function() { return this.JR_cc(!this.carryFlag); }; // JR NC,n
        this.instructions[0x38] = function() { return this.JR_cc(this.carryFlag); }; // JR C,n
        
        // Calls
        // CALL nn - Call subroutine
        this.instructions[0xCD] = function() {
            const addr = this.fetchWord();
            this.pushWord(this.pc);
            this.pc = addr;
            return 6;
        };
        
        // Conditional calls
        this.instructions[0xC4] = function() { return this.CALL_cc(!this.zeroFlag); }; // CALL NZ,nn
        this.instructions[0xCC] = function() { return this.CALL_cc(this.zeroFlag); }; // CALL Z,nn
        this.instructions[0xD4] = function() { return this.CALL_cc(!this.carryFlag); }; // CALL NC,nn
        this.instructions[0xDC] = function() { return this.CALL_cc(this.carryFlag); }; // CALL C,nn
        
        // Returns
        // RET - Return from subroutine
        this.instructions[0xC9] = function() {
            this.pc = this.popWord();
            return 4;
        };
        
        // Conditional returns
        this.instructions[0xC0] = function() { return this.RET_cc(!this.zeroFlag); }; // RET NZ
        this.instructions[0xC8] = function() { return this.RET_cc(this.zeroFlag); }; // RET Z
        this.instructions[0xD0] = function() { return this.RET_cc(!this.carryFlag); }; // RET NC
        this.instructions[0xD8] = function() { return this.RET_cc(this.carryFlag); }; // RET C
        
        // RETI - Return from interrupt
        this.instructions[0xD9] = function() {
            this.pc = this.popWord();
            this.ime = true;
            return 4;
        };
        
        // RST n - Call restart vector
        this.instructions[0xC7] = function() { return this.RST(0x00); }; // RST 00h
        this.instructions[0xCF] = function() { return this.RST(0x08); }; // RST 08h
        this.instructions[0xD7] = function() { return this.RST(0x10); }; // RST 10h
        this.instructions[0xDF] = function() { return this.RST(0x18); }; // RST 18h
        this.instructions[0xE7] = function() { return this.RST(0x20); }; // RST 20h
        this.instructions[0xEF] = function() { return this.RST(0x28); }; // RST 28h
        this.instructions[0xF7] = function() { return this.RST(0x30); }; // RST 30h
        this.instructions[0xFF] = function() { return this.RST(0x38); }; // RST 38h
        
        // Miscellaneous
        // NOP - No operation
        this.instructions[0x00] = function() { return 1; }; // NOP
        
        // HALT - Halt CPU until interrupt
        this.instructions[0x76] = function() {
            this.halted = true;
            return 1;
        };
        
        // STOP - Stop CPU and LCD until button press
        this.instructions[0x10] = function() {
            // Fetch and discard next byte (typically 0x00)
            this.fetchByte();
            this.stopped = true;
            return 1;
        };
        
        // DI/EI - Disable/Enable interrupts
        this.instructions[0xF3] = function() {
            this.ime = false;
            this.pendingIME = false;
            return 1;
        }; // DI
        
        this.instructions[0xFB] = function() {
            // EI enables interrupts after the next instruction
            this.pendingIME = true;
            return 1;
        }; // EI
        
        // CCF - Complement carry flag
        this.instructions[0x3F] = function() {
            this.subtractFlag = false;
            this.halfCarryFlag = false;
            this.carryFlag = !this.carryFlag;
            return 1;
        };
        
        // SCF - Set carry flag
        this.instructions[0x37] = function() {
            this.subtractFlag = false;
            this.halfCarryFlag = false;
            this.carryFlag = true;
            return 1;
        };
        
        // DAA - Decimal adjust A
        this.instructions[0x27] = function() {
            let a = this.a;
            
            if (!this.subtractFlag) {
                // After an addition, adjust if half-carry occurred or if result is out of bounds
                if (this.halfCarryFlag || (a & 0x0F) > 9) {
                    a += 0x06;
                }
                if (this.carryFlag || a > 0x9F) {
                    a += 0x60;
                    this.carryFlag = true;
                }
            } else {
                // After a subtraction, adjust if half-carry occurred
                if (this.halfCarryFlag) {
                    a = (a - 0x06) & 0xFF;
                }
                if (this.carryFlag) {
                    a = (a - 0x60) & 0xFF;
                }
            }
            
            this.halfCarryFlag = false;
            this.zeroFlag = (a === 0);
            this.a = a;
            return 1;
        };
        
        // CPL - Complement A register
        this.instructions[0x2F] = function() {
            this.a = (~this.a) & 0xFF;
            this.subtractFlag = true;
            this.halfCarryFlag = true;
            return 1;
        };
        
        // CB-prefixed instructions (bit operations)
        this.cbInstructions = [];
        
        // RLC r - Rotate left with carry
        this.cbInstructions[0x00] = function() { this.b = this.RLC(this.b); return 2; }; // RLC B
        this.cbInstructions[0x01] = function() { this.c = this.RLC(this.c); return 2; }; // RLC C
        this.cbInstructions[0x02] = function() { this.d = this.RLC(this.d); return 2; }; // RLC D
        this.cbInstructions[0x03] = function() { this.e = this.RLC(this.e); return 2; }; // RLC E
        this.cbInstructions[0x04] = function() { this.h = this.RLC(this.h); return 2; }; // RLC H
        this.cbInstructions[0x05] = function() { this.l = this.RLC(this.l); return 2; }; // RLC L
        this.cbInstructions[0x06] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.RLC(value)); 
            return 4; 
        }; // RLC (HL)
        this.cbInstructions[0x07] = function() { this.a = this.RLC(this.a); return 2; }; // RLC A
        
        // RRC r - Rotate right with carry
        this.cbInstructions[0x08] = function() { this.b = this.RRC(this.b); return 2; }; // RRC B
        this.cbInstructions[0x09] = function() { this.c = this.RRC(this.c); return 2; }; // RRC C
        this.cbInstructions[0x0A] = function() { this.d = this.RRC(this.d); return 2; }; // RRC D
        this.cbInstructions[0x0B] = function() { this.e = this.RRC(this.e); return 2; }; // RRC E
        this.cbInstructions[0x0C] = function() { this.h = this.RRC(this.h); return 2; }; // RRC H
        this.cbInstructions[0x0D] = function() { this.l = this.RRC(this.l); return 2; }; // RRC L
        this.cbInstructions[0x0E] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.RRC(value)); 
            return 4; 
        }; // RRC (HL)
        this.cbInstructions[0x0F] = function() { this.a = this.RRC(this.a); return 2; }; // RRC A
        
        // RL r - Rotate left through carry
        this.cbInstructions[0x10] = function() { this.b = this.RL(this.b); return 2; }; // RL B
        this.cbInstructions[0x11] = function() { this.c = this.RL(this.c); return 2; }; // RL C
        this.cbInstructions[0x12] = function() { this.d = this.RL(this.d); return 2; }; // RL D
        this.cbInstructions[0x13] = function() { this.e = this.RL(this.e); return 2; }; // RL E
        this.cbInstructions[0x14] = function() { this.h = this.RL(this.h); return 2; }; // RL H
        this.cbInstructions[0x15] = function() { this.l = this.RL(this.l); return 2; }; // RL L
        this.cbInstructions[0x16] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.RL(value)); 
            return 4; 
        }; // RL (HL)
        this.cbInstructions[0x17] = function() { this.a = this.RL(this.a); return 2; }; // RL A
        
        // RR r - Rotate right through carry
        this.cbInstructions[0x18] = function() { this.b = this.RR(this.b); return 2; }; // RR B
        this.cbInstructions[0x19] = function() { this.c = this.RR(this.c); return 2; }; // RR C
        this.cbInstructions[0x1A] = function() { this.d = this.RR(this.d); return 2; }; // RR D
        this.cbInstructions[0x1B] = function() { this.e = this.RR(this.e); return 2; }; // RR E
        this.cbInstructions[0x1C] = function() { this.h = this.RR(this.h); return 2; }; // RR H
        this.cbInstructions[0x1D] = function() { this.l = this.RR(this.l); return 2; }; // RR L
        this.cbInstructions[0x1E] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.RR(value)); 
            return 4; 
        }; // RR (HL)
        this.cbInstructions[0x1F] = function() { this.a = this.RR(this.a); return 2; }; // RR A
        
        // SLA r - Shift left arithmetic
        this.cbInstructions[0x20] = function() { this.b = this.SLA(this.b); return 2; }; // SLA B
        this.cbInstructions[0x21] = function() { this.c = this.SLA(this.c); return 2; }; // SLA C
        this.cbInstructions[0x22] = function() { this.d = this.SLA(this.d); return 2; }; // SLA D
        this.cbInstructions[0x23] = function() { this.e = this.SLA(this.e); return 2; }; // SLA E
        this.cbInstructions[0x24] = function() { this.h = this.SLA(this.h); return 2; }; // SLA H
        this.cbInstructions[0x25] = function() { this.l = this.SLA(this.l); return 2; }; // SLA L
        this.cbInstructions[0x26] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.SLA(value)); 
            return 4; 
        }; // SLA (HL)
        this.cbInstructions[0x27] = function() { this.a = this.SLA(this.a); return 2; }; // SLA A
        
        // SRA r - Shift right arithmetic
        this.cbInstructions[0x28] = function() { this.b = this.SRA(this.b); return 2; }; // SRA B
        this.cbInstructions[0x29] = function() { this.c = this.SRA(this.c); return 2; }; // SRA C
        this.cbInstructions[0x2A] = function() { this.d = this.SRA(this.d); return 2; }; // SRA D
        this.cbInstructions[0x2B] = function() { this.e = this.SRA(this.e); return 2; }; // SRA E
        this.cbInstructions[0x2C] = function() { this.h = this.SRA(this.h); return 2; }; // SRA H
        this.cbInstructions[0x2D] = function() { this.l = this.SRA(this.l); return 2; }; // SRA L
        this.cbInstructions[0x2E] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.SRA(value)); 
            return 4; 
        }; // SRA (HL)
        this.cbInstructions[0x2F] = function() { this.a = this.SRA(this.a); return 2; }; // SRA A
        
        // SWAP r - Swap nibbles
        this.cbInstructions[0x30] = function() { this.b = this.SWAP(this.b); return 2; }; // SWAP B
        this.cbInstructions[0x31] = function() { this.c = this.SWAP(this.c); return 2; }; // SWAP C
        this.cbInstructions[0x32] = function() { this.d = this.SWAP(this.d); return 2; }; // SWAP D
        this.cbInstructions[0x33] = function() { this.e = this.SWAP(this.e); return 2; }; // SWAP E
        this.cbInstructions[0x34] = function() { this.h = this.SWAP(this.h); return 2; }; // SWAP H
        this.cbInstructions[0x35] = function() { this.l = this.SWAP(this.l); return 2; }; // SWAP L
        this.cbInstructions[0x36] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.SWAP(value)); 
            return 4; 
        }; // SWAP (HL)
        this.cbInstructions[0x37] = function() { this.a = this.SWAP(this.a); return 2; }; // SWAP A
        
        // SRL r - Shift right logical
        this.cbInstructions[0x38] = function() { this.b = this.SRL(this.b); return 2; }; // SRL B
        this.cbInstructions[0x39] = function() { this.c = this.SRL(this.c); return 2; }; // SRL C
        this.cbInstructions[0x3A] = function() { this.d = this.SRL(this.d); return 2; }; // SRL D
        this.cbInstructions[0x3B] = function() { this.e = this.SRL(this.e); return 2; }; // SRL E
        this.cbInstructions[0x3C] = function() { this.h = this.SRL(this.h); return 2; }; // SRL H
        this.cbInstructions[0x3D] = function() { this.l = this.SRL(this.l); return 2; }; // SRL L
        this.cbInstructions[0x3E] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, this.SRL(value)); 
            return 4; 
        }; // SRL (HL)
        this.cbInstructions[0x3F] = function() { this.a = this.SRL(this.a); return 2; }; // SRL A
        
        // BIT b,r - Test bit b in register r
        // BIT 0,r
        this.cbInstructions[0x40] = function() { this.BIT(0, this.b); return 2; }; // BIT 0,B
        this.cbInstructions[0x41] = function() { this.BIT(0, this.c); return 2; }; // BIT 0,C
        this.cbInstructions[0x42] = function() { this.BIT(0, this.d); return 2; }; // BIT 0,D
        this.cbInstructions[0x43] = function() { this.BIT(0, this.e); return 2; }; // BIT 0,E
        this.cbInstructions[0x44] = function() { this.BIT(0, this.h); return 2; }; // BIT 0,H
        this.cbInstructions[0x45] = function() { this.BIT(0, this.l); return 2; }; // BIT 0,L
        this.cbInstructions[0x46] = function() { this.BIT(0, this.readByte(this.hl)); return 3; }; // BIT 0,(HL)
        this.cbInstructions[0x47] = function() { this.BIT(0, this.a); return 2; }; // BIT 0,A
        
        // BIT 1,r
        this.cbInstructions[0x48] = function() { this.BIT(1, this.b); return 2; }; // BIT 1,B
        this.cbInstructions[0x49] = function() { this.BIT(1, this.c); return 2; }; // BIT 1,C
        this.cbInstructions[0x4A] = function() { this.BIT(1, this.d); return 2; }; // BIT 1,D
        this.cbInstructions[0x4B] = function() { this.BIT(1, this.e); return 2; }; // BIT 1,E
        this.cbInstructions[0x4C] = function() { this.BIT(1, this.h); return 2; }; // BIT 1,H
        this.cbInstructions[0x4D] = function() { this.BIT(1, this.l); return 2; }; // BIT 1,L
        this.cbInstructions[0x4E] = function() { this.BIT(1, this.readByte(this.hl)); return 3; }; // BIT 1,(HL)
        this.cbInstructions[0x4F] = function() { this.BIT(1, this.a); return 2; }; // BIT 1,A
        
        // BIT 2,r
        this.cbInstructions[0x50] = function() { this.BIT(2, this.b); return 2; }; // BIT 2,B
        this.cbInstructions[0x51] = function() { this.BIT(2, this.c); return 2; }; // BIT 2,C
        this.cbInstructions[0x52] = function() { this.BIT(2, this.d); return 2; }; // BIT 2,D
        this.cbInstructions[0x53] = function() { this.BIT(2, this.e); return 2; }; // BIT 2,E
        this.cbInstructions[0x54] = function() { this.BIT(2, this.h); return 2; }; // BIT 2,H
        this.cbInstructions[0x55] = function() { this.BIT(2, this.l); return 2; }; // BIT 2,L
        this.cbInstructions[0x56] = function() { this.BIT(2, this.readByte(this.hl)); return 3; }; // BIT 2,(HL)
        this.cbInstructions[0x57] = function() { this.BIT(2, this.a); return 2; }; // BIT 2,A
        
        // BIT 3,r
        this.cbInstructions[0x58] = function() { this.BIT(3, this.b); return 2; }; // BIT 3,B
        this.cbInstructions[0x59] = function() { this.BIT(3, this.c); return 2; }; // BIT 3,C
        this.cbInstructions[0x5A] = function() { this.BIT(3, this.d); return 2; }; // BIT 3,D
        this.cbInstructions[0x5B] = function() { this.BIT(3, this.e); return 2; }; // BIT 3,E
        this.cbInstructions[0x5C] = function() { this.BIT(3, this.h); return 2; }; // BIT 3,H
        this.cbInstructions[0x5D] = function() { this.BIT(3, this.l); return 2; }; // BIT 3,L
        this.cbInstructions[0x5E] = function() { this.BIT(3, this.readByte(this.hl)); return 3; }; // BIT 3,(HL)
        this.cbInstructions[0x5F] = function() { this.BIT(3, this.a); return 2; }; // BIT 3,A
        
        // BIT 4,r
        this.cbInstructions[0x60] = function() { this.BIT(4, this.b); return 2; }; // BIT 4,B
        this.cbInstructions[0x61] = function() { this.BIT(4, this.c); return 2; }; // BIT 4,C
        this.cbInstructions[0x62] = function() { this.BIT(4, this.d); return 2; }; // BIT 4,D
        this.cbInstructions[0x63] = function() { this.BIT(4, this.e); return 2; }; // BIT 4,E
        this.cbInstructions[0x64] = function() { this.BIT(4, this.h); return 2; }; // BIT 4,H
        this.cbInstructions[0x65] = function() { this.BIT(4, this.l); return 2; }; // BIT 4,L
        this.cbInstructions[0x66] = function() { this.BIT(4, this.readByte(this.hl)); return 3; }; // BIT 4,(HL)
        this.cbInstructions[0x67] = function() { this.BIT(4, this.a); return 2; }; // BIT 4,A
        
        // BIT 5,r
        this.cbInstructions[0x68] = function() { this.BIT(5, this.b); return 2; }; // BIT 5,B
        this.cbInstructions[0x69] = function() { this.BIT(5, this.c); return 2; }; // BIT 5,C
        this.cbInstructions[0x6A] = function() { this.BIT(5, this.d); return 2; }; // BIT 5,D
        this.cbInstructions[0x6B] = function() { this.BIT(5, this.e); return 2; }; // BIT 5,E
        this.cbInstructions[0x6C] = function() { this.BIT(5, this.h); return 2; }; // BIT 5,H
        this.cbInstructions[0x6D] = function() { this.BIT(5, this.l); return 2; }; // BIT 5,L
        this.cbInstructions[0x6E] = function() { this.BIT(5, this.readByte(this.hl)); return 3; }; // BIT 5,(HL)
        this.cbInstructions[0x6F] = function() { this.BIT(5, this.a); return 2; }; // BIT 5,A
        
        // BIT 6,r
        this.cbInstructions[0x70] = function() { this.BIT(6, this.b); return 2; }; // BIT 6,B
        this.cbInstructions[0x71] = function() { this.BIT(6, this.c); return 2; }; // BIT 6,C
        this.cbInstructions[0x72] = function() { this.BIT(6, this.d); return 2; }; // BIT 6,D
        this.cbInstructions[0x73] = function() { this.BIT(6, this.e); return 2; }; // BIT 6,E
        this.cbInstructions[0x74] = function() { this.BIT(6, this.h); return 2; }; // BIT 6,H
        this.cbInstructions[0x75] = function() { this.BIT(6, this.l); return 2; }; // BIT 6,L
        this.cbInstructions[0x76] = function() { this.BIT(6, this.readByte(this.hl)); return 3; }; // BIT 6,(HL)
        this.cbInstructions[0x77] = function() { this.BIT(6, this.a); return 2; }; // BIT 6,A
        
        // BIT 7,r
        this.cbInstructions[0x78] = function() { this.BIT(7, this.b); return 2; }; // BIT 7,B
        this.cbInstructions[0x79] = function() { this.BIT(7, this.c); return 2; }; // BIT 7,C
        this.cbInstructions[0x7A] = function() { this.BIT(7, this.d); return 2; }; // BIT 7,D
        this.cbInstructions[0x7B] = function() { this.BIT(7, this.e); return 2; }; // BIT 7,E
        this.cbInstructions[0x7C] = function() { this.BIT(7, this.h); return 2; }; // BIT 7,H
        this.cbInstructions[0x7D] = function() { this.BIT(7, this.l); return 2; }; // BIT 7,L
        this.cbInstructions[0x7E] = function() { this.BIT(7, this.readByte(this.hl)); return 3; }; // BIT 7,(HL)
        this.cbInstructions[0x7F] = function() { this.BIT(7, this.a); return 2; }; // BIT 7,A
        
        // RES b,r - Reset bit b in register r
        // RES 0,r
        this.cbInstructions[0x80] = function() { this.b = resetBit(this.b, 0); return 2; }; // RES 0,B
        this.cbInstructions[0x81] = function() { this.c = resetBit(this.c, 0); return 2; }; // RES 0,C
        this.cbInstructions[0x82] = function() { this.d = resetBit(this.d, 0); return 2; }; // RES 0,D
        this.cbInstructions[0x83] = function() { this.e = resetBit(this.e, 0); return 2; }; // RES 0,E
        this.cbInstructions[0x84] = function() { this.h = resetBit(this.h, 0); return 2; }; // RES 0,H
        this.cbInstructions[0x85] = function() { this.l = resetBit(this.l, 0); return 2; }; // RES 0,L
        this.cbInstructions[0x86] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, resetBit(value, 0)); 
            return 4; 
        }; // RES 0,(HL)
        this.cbInstructions[0x87] = function() { this.a = resetBit(this.a, 0); return 2; }; // RES 0,A
        
        // Generate RES instructions for bits 1-7 (similar pattern to bit 0)
        for (let bit = 1; bit <= 7; bit++) {
            const base = 0x80 + bit * 8;
            this.cbInstructions[base + 0] = function() { this.b = resetBit(this.b, bit); return 2; };
            this.cbInstructions[base + 1] = function() { this.c = resetBit(this.c, bit); return 2; };
            this.cbInstructions[base + 2] = function() { this.d = resetBit(this.d, bit); return 2; };
            this.cbInstructions[base + 3] = function() { this.e = resetBit(this.e, bit); return 2; };
            this.cbInstructions[base + 4] = function() { this.h = resetBit(this.h, bit); return 2; };
            this.cbInstructions[base + 5] = function() { this.l = resetBit(this.l, bit); return 2; };
            this.cbInstructions[base + 6] = function() { 
                const value = this.readByte(this.hl);
                this.writeByte(this.hl, resetBit(value, bit)); 
                return 4; 
            };
            this.cbInstructions[base + 7] = function() { this.a = resetBit(this.a, bit); return 2; };
        }
        
        // SET b,r - Set bit b in register r
        // SET 0,r
        this.cbInstructions[0xC0] = function() { this.b = setBit(this.b, 0); return 2; }; // SET 0,B
        this.cbInstructions[0xC1] = function() { this.c = setBit(this.c, 0); return 2; }; // SET 0,C
        this.cbInstructions[0xC2] = function() { this.d = setBit(this.d, 0); return 2; }; // SET 0,D
        this.cbInstructions[0xC3] = function() { this.e = setBit(this.e, 0); return 2; }; // SET 0,E
        this.cbInstructions[0xC4] = function() { this.h = setBit(this.h, 0); return 2; }; // SET 0,H
        this.cbInstructions[0xC5] = function() { this.l = setBit(this.l, 0); return 2; }; // SET 0,L
        this.cbInstructions[0xC6] = function() { 
            const value = this.readByte(this.hl);
            this.writeByte(this.hl, setBit(value, 0)); 
            return 4; 
        }; // SET 0,(HL)
        this.cbInstructions[0xC7] = function() { this.a = setBit(this.a, 0); return 2; }; // SET 0,A
        
        // Generate SET instructions for bits 1-7 (similar pattern to bit 0)
        for (let bit = 1; bit <= 7; bit++) {
            const base = 0xC0 + bit * 8;
            this.cbInstructions[base + 0] = function() { this.b = setBit(this.b, bit); return 2; };
            this.cbInstructions[base + 1] = function() { this.c = setBit(this.c, bit); return 2; };
            this.cbInstructions[base + 2] = function() { this.d = setBit(this.d, bit); return 2; };
            this.cbInstructions[base + 3] = function() { this.e = setBit(this.e, bit); return 2; };
            this.cbInstructions[base + 4] = function() { this.h = setBit(this.h, bit); return 2; };
            this.cbInstructions[base + 5] = function() { this.l = setBit(this.l, bit); return 2; };
            this.cbInstructions[base + 6] = function() { 
                const value = this.readByte(this.hl);
                this.writeByte(this.hl, setBit(value, bit)); 
                return 4; 
            };
            this.cbInstructions[base + 7] = function() { this.a = setBit(this.a, bit); return 2; };
        }
    }
    
    // Opcode implementations
    
    // 8-bit arithmetic
    ADD_A(value, cycles = 1) {
        const oldA = this.a;
        const result = oldA + value;
        
        this.zeroFlag = (result & 0xFF) === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = ((oldA & 0xF) + (value & 0xF)) > 0xF;
        this.carryFlag = result > 0xFF;
        
        this.a = result & 0xFF;
        return cycles;
    }
    
    ADC_A(value, cycles = 1) {
        const oldA = this.a;
        const carry = this.carryFlag ? 1 : 0;
        const result = oldA + value + carry;
        
        this.zeroFlag = (result & 0xFF) === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = ((oldA & 0xF) + (value & 0xF) + carry) > 0xF;
        this.carryFlag = result > 0xFF;
        
        this.a = result & 0xFF;
        return cycles;
    }
    
    SUB_A(value, cycles = 1) {
        const oldA = this.a;
        const result = oldA - value;
        
        this.zeroFlag = (result & 0xFF) === 0;
        this.subtractFlag = true;
        this.halfCarryFlag = ((oldA & 0xF) - (value & 0xF)) < 0;
        this.carryFlag = result < 0;
        
        this.a = result & 0xFF;
        return cycles;
    }
    
    SBC_A(value, cycles = 1) {
        const oldA = this.a;
        const carry = this.carryFlag ? 1 : 0;
        const result = oldA - value - carry;
        
        this.zeroFlag = (result & 0xFF) === 0;
        this.subtractFlag = true;
        this.halfCarryFlag = ((oldA & 0xF) - (value & 0xF) - carry) < 0;
        this.carryFlag = result < 0;
        
        this.a = result & 0xFF;
        return cycles;
    }
    
    AND_A(value, cycles = 1) {
        this.a &= value;
        
        this.zeroFlag = this.a === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = true;
        this.carryFlag = false;
        
        return cycles;
    }
    
    XOR_A(value, cycles = 1) {
        this.a ^= value;
        
        this.zeroFlag = this.a === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = false;
        
        return cycles;
    }
    
    OR_A(value, cycles = 1) {
        this.a |= value;
        
        this.zeroFlag = this.a === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = false;
        
        return cycles;
    }
    
    CP_A(value, cycles = 1) {
        const result = this.a - value;
        
        this.zeroFlag = (result & 0xFF) === 0;
        this.subtractFlag = true;
        this.halfCarryFlag = ((this.a & 0xF) - (value & 0xF)) < 0;
        this.carryFlag = result < 0;
        
        return cycles;
    }
    
    INC_8(value) {
        const result = (value + 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = (value & 0xF) === 0xF;
        
        return result;
    }
    
    DEC_8(value) {
        const result = (value - 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = true;
        this.halfCarryFlag = (value & 0xF) === 0;
        
        return result;
    }
    
    // 16-bit arithmetic
    ADD_HL(value) {
        const oldHL = this.hl;
        const result = oldHL + value;
        
        this.subtractFlag = false;
        this.halfCarryFlag = ((oldHL & 0xFFF) + (value & 0xFFF)) > 0xFFF;
        this.carryFlag = result > 0xFFFF;
        
        this.hl = result & 0xFFFF;
        return 2;
    }
    
    // CB-prefixed instructions
    RLC(value) {
        const bit7 = (value & 0x80) >> 7;
        const result = ((value << 1) | bit7) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit7 !== 0;
        
        return result;
    }
    
    RRC(value) {
        const bit0 = value & 0x1;
        const result = ((value >> 1) | (bit0 << 7)) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    }
    
    RL(value) {
        const bit7 = (value & 0x80) >> 7;
        const result = ((value << 1) | (this.carryFlag ? 1 : 0)) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit7 !== 0;
        
        return result;
    }
    
    RR(value) {
        const bit0 = value & 0x1;
        const result = ((value >> 1) | (this.carryFlag ? 0x80 : 0)) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    }
    
    SLA(value) {
        const bit7 = (value & 0x80) >> 7;
        const result = (value << 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit7 !== 0;
        
        return result;
    }
    
    SRA(value) {
        const bit0 = value & 0x1;
        const bit7 = value & 0x80;
        const result = ((value >> 1) | bit7) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    }
    
    SWAP(value) {
        const result = ((value & 0xF) << 4) | ((value & 0xF0) >> 4);
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = false;
        
        return result;
    }
    
    SRL(value) {
        const bit0 = value & 0x1;
        const result = (value >> 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    }
    
    BIT(bit, value) {
        const result = (value >> bit) & 1;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = true;
        // Carry flag not affected
    }
    
    // Control flow helpers
    JP_cc(condition) {
        const addr = this.fetchWord();
        if (condition) {
            this.pc = addr;
            return 4; // Condition met: 4 cycles
        }
        return 3; // Condition not met: 3 cycles
    }
    
    JR_cc(condition) {
        const offset = signedByte(this.fetchByte());
        if (condition) {
            this.pc = (this.pc + offset) & 0xFFFF;
            return 3; // Condition met: 3 cycles
        }
        return 2; // Condition not met: 2 cycles
    }
    
    CALL_cc(condition) {
        const addr = this.fetchWord();
        if (condition) {
            this.pushWord(this.pc);
            this.pc = addr;
            return 6; // Condition met: 6 cycles
        }
        return 3; // Condition not met: 3 cycles
    }
    
    RET_cc(condition) {
        if (condition) {
            this.pc = this.popWord();
            return 5; // Condition met: 5 cycles
        }
        return 2; // Condition not met: 2 cycles
    }
    
    RST(addr) {
        this.pushWord(this.pc);
        this.pc = addr;
        return 4;
    }
}

