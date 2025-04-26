import { bytesToWord, wordToBytes, signedByte, testBit, setBit, resetBit, toHex2, toHex4, logger } from 'utils';
import { instructions } from './cpu/instructions.js';
import { cbInstructions } from './cpu/cb_instructions.js';
import { ArithmeticOperations } from './cpu/arithmetic.js';
import { ControlOperations } from './cpu/control.js';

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
        
        // Apply operation mixins
        Object.assign(this, ArithmeticOperations);
        Object.assign(this, ControlOperations);
        
        // Initialize instruction set
        this.instructions = instructions;
        this.cbInstructions = cbInstructions;
        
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
    
    // Utility method for instructions
    signedByte(byte) {
        return signedByte(byte);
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
}