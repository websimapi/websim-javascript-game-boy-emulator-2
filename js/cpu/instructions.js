import { signedByte } from '../utils.js';

// Main instruction set (non-CB prefixed)
export const instructions = [
    // 0x00: NOP
    function() { return 1; },
    
    // 0x01: LD BC,nn
    function() { this.bc = this.fetchWord(); return 3; },
    
    // 0x02: LD (BC),A
    function() { this.writeByte(this.bc, this.a); return 2; },
    
    // 0x03: INC BC
    function() { this.bc = (this.bc + 1) & 0xFFFF; return 2; },
    
    // 0x04: INC B
    function() { this.b = this.INC_8(this.b); return 1; },
    
    // 0x05: DEC B
    function() { this.b = this.DEC_8(this.b); return 1; },
    
    // 0x06: LD B,n
    function() { this.b = this.fetchByte(); return 2; },
    
    // 0x07: RLCA
    function() { 
        this.a = this.RLC(this.a); 
        this.zeroFlag = false; // RLCA resets Z flag, unlike RLC r
        return 1; 
    },
    
    // 0x08: LD (nn),SP
    function() {
        const addr = this.fetchWord();
        this.writeWord(addr, this.sp);
        return 5;
    },
    
    // 0x09: ADD HL,BC
    function() { return this.ADD_HL(this.bc); },
    
    // 0x0A: LD A,(BC)
    function() { this.a = this.readByte(this.bc); return 2; },
    
    // 0x0B: DEC BC
    function() { this.bc = (this.bc - 1) & 0xFFFF; return 2; },
    
    // 0x0C: INC C
    function() { this.c = this.INC_8(this.c); return 1; },
    
    // 0x0D: DEC C
    function() { this.c = this.DEC_8(this.c); return 1; },
    
    // 0x0E: LD C,n
    function() { this.c = this.fetchByte(); return 2; },
    
    // 0x0F: RRCA
    function() { 
        this.a = this.RRC(this.a); 
        this.zeroFlag = false; // RRCA resets Z flag, unlike RRC r
        return 1; 
    },
    
    // 0x10: STOP
    function() {
        // Fetch and discard next byte (typically 0x00)
        this.fetchByte();
        this.stopped = true;
        return 1;
    },
    
    // 0x11: LD DE,nn
    function() { this.de = this.fetchWord(); return 3; },
    
    // 0x12: LD (DE),A
    function() { this.writeByte(this.de, this.a); return 2; },
    
    // 0x13: INC DE
    function() { this.de = (this.de + 1) & 0xFFFF; return 2; },
    
    // 0x14: INC D
    function() { this.d = this.INC_8(this.d); return 1; },
    
    // 0x15: DEC D
    function() { this.d = this.DEC_8(this.d); return 1; },
    
    // 0x16: LD D,n
    function() { this.d = this.fetchByte(); return 2; },
    
    // 0x17: RLA
    function() { 
        this.a = this.RL(this.a); 
        this.zeroFlag = false; // RLA resets Z flag, unlike RL r
        return 1; 
    },
    
    // 0x18: JR e
    function() {
        const offset = signedByte(this.fetchByte());
        this.pc = (this.pc + offset) & 0xFFFF;
        return 3;
    },
    
    // 0x19: ADD HL,DE
    function() { return this.ADD_HL(this.de); },
    
    // 0x1A: LD A,(DE)
    function() { this.a = this.readByte(this.de); return 2; },
    
    // 0x1B: DEC DE
    function() { this.de = (this.de - 1) & 0xFFFF; return 2; },
    
    // 0x1C: INC E
    function() { this.e = this.INC_8(this.e); return 1; },
    
    // 0x1D: DEC E
    function() { this.e = this.DEC_8(this.e); return 1; },
    
    // 0x1E: LD E,n
    function() { this.e = this.fetchByte(); return 2; },
    
    // 0x1F: RRA
    function() { 
        this.a = this.RR(this.a); 
        this.zeroFlag = false; // RRA resets Z flag, unlike RR r
        return 1; 
    },
    
    // 0x20: JR NZ,e
    function() { return this.JR_cc(!this.zeroFlag); },
    
    // 0x21: LD HL,nn
    function() { this.hl = this.fetchWord(); return 3; },
    
    // 0x22: LD (HL+),A
    function() { 
        this.writeByte(this.hl, this.a); 
        this.hl = (this.hl + 1) & 0xFFFF; 
        return 2; 
    },
    
    // 0x23: INC HL
    function() { this.hl = (this.hl + 1) & 0xFFFF; return 2; },
    
    // 0x24: INC H
    function() { this.h = this.INC_8(this.h); return 1; },
    
    // 0x25: DEC H
    function() { this.h = this.DEC_8(this.h); return 1; },
    
    // 0x26: LD H,n
    function() { this.h = this.fetchByte(); return 2; },
    
    // 0x27: DAA
    function() { 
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
    },
    
    // 0x28: JR Z,e
    function() { return this.JR_cc(this.zeroFlag); },
    
    // 0x29: ADD HL,HL
    function() { return this.ADD_HL(this.hl); },
    
    // 0x2A: LD A,(HL+)
    function() { 
        this.a = this.readByte(this.hl); 
        this.hl = (this.hl + 1) & 0xFFFF; 
        return 2; 
    },
    
    // 0x2B: DEC HL
    function() { this.hl = (this.hl - 1) & 0xFFFF; return 2; },
    
    // 0x2C: INC L
    function() { this.l = this.INC_8(this.l); return 1; },
    
    // 0x2D: DEC L
    function() { this.l = this.DEC_8(this.l); return 1; },
    
    // 0x2E: LD L,n
    function() { this.l = this.fetchByte(); return 2; },
    
    // 0x2F: CPL
    function() { 
        this.a = (~this.a) & 0xFF;
        this.subtractFlag = true;
        this.halfCarryFlag = true;
        return 1;
    },
    
    // 0x30: JR NC,e
    function() { return this.JR_cc(!this.carryFlag); },
    
    // 0x31: LD SP,nn
    function() { this.sp = this.fetchWord(); return 3; },
    
    // 0x32: LD (HL-),A
    function() { 
        this.writeByte(this.hl, this.a); 
        this.hl = (this.hl - 1) & 0xFFFF; 
        return 2; 
    },
    
    // 0x33: INC SP
    function() { this.sp = (this.sp + 1) & 0xFFFF; return 2; },
    
    // 0x34: INC (HL)
    function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.INC_8(value)); 
        return 3; 
    },
    
    // 0x35: DEC (HL)
    function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.DEC_8(value)); 
        return 3; 
    },
    
    // 0x36: LD (HL),n
    function() { this.writeByte(this.hl, this.fetchByte()); return 3; },
    
    // 0x37: SCF
    function() { 
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = true;
        return 1;
    },
    
    // 0x38: JR C,e
    function() { return this.JR_cc(this.carryFlag); },
    
    // 0x39: ADD HL,SP
    function() { return this.ADD_HL(this.sp); },
    
    // 0x3A: LD A,(HL-)
    function() { 
        this.a = this.readByte(this.hl); 
        this.hl = (this.hl - 1) & 0xFFFF; 
        return 2; 
    },
    
    // 0x3B: DEC SP
    function() { this.sp = (this.sp - 1) & 0xFFFF; return 2; },
    
    // 0x3C: INC A
    function() { this.a = this.INC_8(this.a); return 1; },
    
    // 0x3D: DEC A
    function() { this.a = this.DEC_8(this.a); return 1; },
    
    // 0x3E: LD A,n
    function() { this.a = this.fetchByte(); return 2; },
    
    // 0x3F: CCF
    function() { 
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = !this.carryFlag;
        return 1;
    },
    
    // 0x40: LD B,B
    function() { this.b = this.b; return 1; },
    
    // 0x41: LD B,C
    function() { this.b = this.c; return 1; },
    
    // 0x42: LD B,D
    function() { this.b = this.d; return 1; },
    
    // 0x43: LD B,E
    function() { this.b = this.e; return 1; },
    
    // 0x44: LD B,H
    function() { this.b = this.h; return 1; },
    
    // 0x45: LD B,L
    function() { this.b = this.l; return 1; },
    
    // 0x46: LD B,(HL)
    function() { this.b = this.readByte(this.hl); return 2; },
    
    // 0x47: LD B,A
    function() { this.b = this.a; return 1; },
    
    // 0x48: LD C,B
    function() { this.c = this.b; return 1; },
    
    // 0x49: LD C,C
    function() { this.c = this.c; return 1; },
    
    // 0x4A: LD C,D
    function() { this.c = this.d; return 1; },
    
    // 0x4B: LD C,E
    function() { this.c = this.e; return 1; },
    
    // 0x4C: LD C,H
    function() { this.c = this.h; return 1; },
    
    // 0x4D: LD C,L
    function() { this.c = this.l; return 1; },
    
    // 0x4E: LD C,(HL)
    function() { this.c = this.readByte(this.hl); return 2; },
    
    // 0x4F: LD C,A
    function() { this.c = this.a; return 1; },
    
    // 0x50: LD D,B
    function() { this.d = this.b; return 1; },
    
    // 0x51: LD D,C
    function() { this.d = this.c; return 1; },
    
    // 0x52: LD D,D
    function() { this.d = this.d; return 1; },
    
    // 0x53: LD D,E
    function() { this.d = this.e; return 1; },
    
    // 0x54: LD D,H
    function() { this.d = this.h; return 1; },
    
    // 0x55: LD D,L
    function() { this.d = this.l; return 1; },
    
    // 0x56: LD D,(HL)
    function() { this.d = this.readByte(this.hl); return 2; },
    
    // 0x57: LD D,A
    function() { this.d = this.a; return 1; },
    
    // 0x58: LD E,B
    function() { this.e = this.b; return 1; },
    
    // 0x59: LD E,C
    function() { this.e = this.c; return 1; },
    
    // 0x5A: LD E,D
    function() { this.e = this.d; return 1; },
    
    // 0x5B: LD E,E
    function() { this.e = this.e; return 1; },
    
    // 0x5C: LD E,H
    function() { this.e = this.h; return 1; },
    
    // 0x5D: LD E,L
    function() { this.e = this.l; return 1; },
    
    // 0x5E: LD E,(HL)
    function() { this.e = this.readByte(this.hl); return 2; },
    
    // 0x5F: LD E,A
    function() { this.e = this.a; return 1; },
    
    // 0x60: LD H,B
    function() { this.h = this.b; return 1; },
    
    // 0x61: LD H,C
    function() { this.h = this.c; return 1; },
    
    // 0x62: LD H,D
    function() { this.h = this.d; return 1; },
    
    // 0x63: LD H,E
    function() { this.h = this.e; return 1; },
    
    // 0x64: LD H,H
    function() { this.h = this.h; return 1; },
    
    // 0x65: LD H,L
    function() { this.h = this.l; return 1; },
    
    // 0x66: LD H,(HL)
    function() { this.h = this.readByte(this.hl); return 2; },
    
    // 0x67: LD H,A
    function() { this.h = this.a; return 1; },
    
    // 0x68: LD L,B
    function() { this.l = this.b; return 1; },
    
    // 0x69: LD L,C
    function() { this.l = this.c; return 1; },
    
    // 0x6A: LD L,D
    function() { this.l = this.d; return 1; },
    
    // 0x6B: LD L,E
    function() { this.l = this.e; return 1; },
    
    // 0x6C: LD L,H
    function() { this.l = this.h; return 1; },
    
    // 0x6D: LD L,L
    function() { this.l = this.l; return 1; },
    
    // 0x6E: LD L,(HL)
    function() { this.l = this.readByte(this.hl); return 2; },
    
    // 0x6F: LD L,A
    function() { this.l = this.a; return 1; },
    
    // 0x70: LD (HL),B
    function() { this.writeByte(this.hl, this.b); return 2; },
    
    // 0x71: LD (HL),C
    function() { this.writeByte(this.hl, this.c); return 2; },
    
    // 0x72: LD (HL),D
    function() { this.writeByte(this.hl, this.d); return 2; },
    
    // 0x73: LD (HL),E
    function() { this.writeByte(this.hl, this.e); return 2; },
    
    // 0x74: LD (HL),H
    function() { this.writeByte(this.hl, this.h); return 2; },
    
    // 0x75: LD (HL),L
    function() { this.writeByte(this.hl, this.l); return 2; },
    
    // 0x76: HALT
    function() {
        this.halted = true;
        return 1;
    },
    
    // 0x77: LD (HL),A
    function() { this.writeByte(this.hl, this.a); return 2; },
    
    // 0x78: LD A,B
    function() { this.a = this.b; return 1; },
    
    // 0x79: LD A,C
    function() { this.a = this.c; return 1; },
    
    // 0x7A: LD A,D
    function() { this.a = this.d; return 1; },
    
    // 0x7B: LD A,E
    function() { this.a = this.e; return 1; },
    
    // 0x7C: LD A,H
    function() { this.a = this.h; return 1; },
    
    // 0x7D: LD A,L
    function() { this.a = this.l; return 1; },
    
    // 0x7E: LD A,(HL)
    function() { this.a = this.readByte(this.hl); return 2; },
    
    // 0x7F: LD A,A
    function() { this.a = this.a; return 1; },
    
    // 0x80: ADD A,B
    function() { return this.ADD_A(this.b); },
    
    // 0x81: ADD A,C
    function() { return this.ADD_A(this.c); },
    
    // 0x82: ADD A,D
    function() { return this.ADD_A(this.d); },
    
    // 0x83: ADD A,E
    function() { return this.ADD_A(this.e); },
    
    // 0x84: ADD A,H
    function() { return this.ADD_A(this.h); },
    
    // 0x85: ADD A,L
    function() { return this.ADD_A(this.l); },
    
    // 0x86: ADD A,(HL)
    function() { return this.ADD_A(this.readByte(this.hl), 2); },
    
    // 0x87: ADD A,A
    function() { return this.ADD_A(this.a); },
    
    // 0x88: ADC A,B
    function() { return this.ADC_A(this.b); },
    
    // 0x89: ADC A,C
    function() { return this.ADC_A(this.c); },
    
    // 0x8A: ADC A,D
    function() { return this.ADC_A(this.d); },
    
    // 0x8B: ADC A,E
    function() { return this.ADC_A(this.e); },
    
    // 0x8C: ADC A,H
    function() { return this.ADC_A(this.h); },
    
    // 0x8D: ADC A,L
    function() { return this.ADC_A(this.l); },
    
    // 0x8E: ADC A,(HL)
    function() { return this.ADC_A(this.readByte(this.hl), 2); },
    
    // 0x8F: ADC A,A
    function() { return this.ADC_A(this.a); },
    
    // 0x90: SUB B
    function() { return this.SUB_A(this.b); },
    
    // 0x91: SUB C
    function() { return this.SUB_A(this.c); },
    
    // 0x92: SUB D
    function() { return this.SUB_A(this.d); },
    
    // 0x93: SUB E
    function() { return this.SUB_A(this.e); },
    
    // 0x94: SUB H
    function() { return this.SUB_A(this.h); },
    
    // 0x95: SUB L
    function() { return this.SUB_A(this.l); },
    
    // 0x96: SUB (HL)
    function() { return this.SUB_A(this.readByte(this.hl), 2); },
    
    // 0x97: SUB A
    function() { return this.SUB_A(this.a); },
    
    // 0x98: SBC A,B
    function() { return this.SBC_A(this.b); },
    
    // 0x99: SBC A,C
    function() { return this.SBC_A(this.c); },
    
    // 0x9A: SBC A,D
    function() { return this.SBC_A(this.d); },
    
    // 0x9B: SBC A,E
    function() { return this.SBC_A(this.e); },
    
    // 0x9C: SBC A,H
    function() { return this.SBC_A(this.h); },
    
    // 0x9D: SBC A,L
    function() { return this.SBC_A(this.l); },
    
    // 0x9E: SBC A,(HL)
    function() { return this.SBC_A(this.readByte(this.hl), 2); },
    
    // 0x9F: SBC A,A
    function() { return this.SBC_A(this.a); },
    
    // 0xA0: AND B
    function() { return this.AND_A(this.b); },
    
    // 0xA1: AND C
    function() { return this.AND_A(this.c); },
    
    // 0xA2: AND D
    function() { return this.AND_A(this.d); },
    
    // 0xA3: AND E
    function() { return this.AND_A(this.e); },
    
    // 0xA4: AND H
    function() { return this.AND_A(this.h); },
    
    // 0xA5: AND L
    function() { return this.AND_A(this.l); },
    
    // 0xA6: AND (HL)
    function() { return this.AND_A(this.readByte(this.hl), 2); },
    
    // 0xA7: AND A
    function() { return this.AND_A(this.a); },
    
    // 0xA8: XOR B
    function() { return this.XOR_A(this.b); },
    
    // 0xA9: XOR C
    function() { return this.XOR_A(this.c); },
    
    // 0xAA: XOR D
    function() { return this.XOR_A(this.d); },
    
    // 0xAB: XOR E
    function() { return this.XOR_A(this.e); },
    
    // 0xAC: XOR H
    function() { return this.XOR_A(this.h); },
    
    // 0xAD: XOR L
    function() { return this.XOR_A(this.l); },
    
    // 0xAE: XOR (HL)
    function() { return this.XOR_A(this.readByte(this.hl), 2); },
    
    // 0xAF: XOR A
    function() { return this.XOR_A(this.a); },
    
    // 0xB0: OR B
    function() { return this.OR_A(this.b); },
    
    // 0xB1: OR C
    function() { return this.OR_A(this.c); },
    
    // 0xB2: OR D
    function() { return this.OR_A(this.d); },
    
    // 0xB3: OR E
    function() { return this.OR_A(this.e); },
    
    // 0xB4: OR H
    function() { return this.OR_A(this.h); },
    
    // 0xB5: OR L
    function() { return this.OR_A(this.l); },
    
    // 0xB6: OR (HL)
    function() { return this.OR_A(this.readByte(this.hl), 2); },
    
    // 0xB7: OR A
    function() { return this.OR_A(this.a); },
    
    // 0xB8: CP B
    function() { return this.CP_A(this.b); },
    
    // 0xB9: CP C
    function() { return this.CP_A(this.c); },
    
    // 0xBA: CP D
    function() { return this.CP_A(this.d); },
    
    // 0xBB: CP E
    function() { return this.CP_A(this.e); },
    
    // 0xBC: CP H
    function() { return this.CP_A(this.h); },
    
    // 0xBD: CP L
    function() { return this.CP_A(this.l); },
    
    // 0xBE: CP (HL)
    function() { return this.CP_A(this.readByte(this.hl), 2); },
    
    // 0xBF: CP A
    function() { return this.CP_A(this.a); },
    
    // 0xC0: RET NZ
    function() { return this.RET_cc(!this.zeroFlag); },
    
    // 0xC1: POP BC
    function() { this.bc = this.popWord(); return 3; },
    
    // 0xC2: JP NZ,nn
    function() { return this.JP_cc(!this.zeroFlag); },
    
    // 0xC3: JP nn
    function() {
        this.pc = this.fetchWord();
        return 4;
    },
    
    // 0xC4: CALL NZ,nn
    function() { return this.CALL_cc(!this.zeroFlag); },
    
    // 0xC5: PUSH BC
    function() { this.pushWord(this.bc); return 4; },
    
    // 0xC6: ADD A,n
    function() { return this.ADD_A(this.fetchByte(), 2); },
    
    // 0xC7: RST 00h
    function() { return this.RST(0x00); },
    
    // 0xC8: RET Z
    function() { return this.RET_cc(this.zeroFlag); },
    
    // 0xC9: RET
    function() {
        this.pc = this.popWord();
        return 4;
    },
    
    // 0xCA: JP Z,nn
    function() { return this.JP_cc(this.zeroFlag); },
    
    // 0xCB: Prefix for CB-prefixed opcodes
    function() {
        const cbOpcode = this.fetchByte();
        const cbInstruction = this.cbInstructions[cbOpcode];
        
        if (!cbInstruction) {
            throw new Error(`Unknown CB-prefixed opcode: 0xCB ${cbOpcode.toString(16).padStart(2, '0').toUpperCase()}`);
        }
        
        return cbInstruction.call(this);
    },
    
    // 0xCC: CALL Z,nn
    function() { return this.CALL_cc(this.zeroFlag); },
    
    // 0xCD: CALL nn
    function() {
        const addr = this.fetchWord();
        this.pushWord(this.pc);
        this.pc = addr;
        return 6;
    },
    
    // 0xCE: ADC A,n
    function() { return this.ADC_A(this.fetchByte(), 2); },
    
    // 0xCF: RST 08h
    function() { return this.RST(0x08); },
    
    // 0xD0: RET NC
    function() { return this.RET_cc(!this.carryFlag); },
    
    // 0xD1: POP DE
    function() { this.de = this.popWord(); return 3; },
    
    // 0xD2: JP NC,nn
    function() { return this.JP_cc(!this.carryFlag); },
    
    // 0xD3: (Unused)
    null,
    
    // 0xD4: CALL NC,nn
    function() { return this.CALL_cc(!this.carryFlag); },
    
    // 0xD5: PUSH DE
    function() { this.pushWord(this.de); return 4; },
    
    // 0xD6: SUB n
    function() { return this.SUB_A(this.fetchByte(), 2); },
    
    // 0xD7: RST 10h
    function() { return this.RST(0x10); },
    
    // 0xD8: RET C
    function() { return this.RET_cc(this.carryFlag); },
    
    // 0xD9: RETI
    function() {
        this.pc = this.popWord();
        this.ime = true;
        return 4;
    },
    
    // 0xDA: JP C,nn
    function() { return this.JP_cc(this.carryFlag); },
    
    // 0xDB: (Unused)
    null,
    
    // 0xDC: CALL C,nn
    function() { return this.CALL_cc(this.carryFlag); },
    
    // 0xDD: (Unused)
    null,
    
    // 0xDE: SBC A,n
    function() { return this.SBC_A(this.fetchByte(), 2); },
    
    // 0xDF: RST 18h
    function() { return this.RST(0x18); },
    
    // 0xE0: LDH (n),A
    function() { this.writeByte(0xFF00 + this.fetchByte(), this.a); return 3; },
    
    // 0xE1: POP HL
    function() { this.hl = this.popWord(); return 3; },
    
    // 0xE2: LDH (C),A
    function() { this.writeByte(0xFF00 + this.c, this.a); return 2; },
    
    // 0xE3: (Unused)
    null,
    
    // 0xE4: (Unused)
    null,
    
    // 0xE5: PUSH HL
    function() { this.pushWord(this.hl); return 4; },
    
    // 0xE6: AND n
    function() { return this.AND_A(this.fetchByte(), 2); },
    
    // 0xE7: RST 20h
    function() { return this.RST(0x20); },
    
    // 0xE8: ADD SP,n
    function() {
        const n = signedByte(this.fetchByte());
        
        // Set flags
        this.zeroFlag = false;
        this.subtractFlag = false;
        this.halfCarryFlag = ((this.sp & 0xF) + (n & 0xF)) > 0xF;
        this.carryFlag = ((this.sp & 0xFF) + (n & 0xFF)) > 0xFF;
        
        this.sp = (this.sp + n) & 0xFFFF;
        return 4;
    },
    
    // 0xE9: JP (HL)
    function() {
        this.pc = this.hl;
        return 1;
    },
    
    // 0xEA: LD (nn),A
    function() { this.writeByte(this.fetchWord(), this.a); return 4; },
    
    // 0xEB: (Unused)
    null,
    
    // 0xEC: (Unused)
    null,
    
    // 0xED: (Unused)
    null,
    
    // 0xEE: XOR n
    function() { return this.XOR_A(this.fetchByte(), 2); },
    
    // 0xEF: RST 28h
    function() { return this.RST(0x28); },
    
    // 0xF0: LDH A,(n)
    function() { this.a = this.readByte(0xFF00 + this.fetchByte()); return 3; },
    
    // 0xF1: POP AF
    function() { this.af = this.popWord() & 0xFFF0; return 3; },
    
    // 0xF2: LDH A,(C)
    function() { this.a = this.readByte(0xFF00 + this.c); return 2; },
    
    // 0xF3: DI
    function() {
        this.ime = false;
        this.pendingIME = false;
        return 1;
    },
    
    // 0xF4: (Unused)
    null,
    
    // 0xF5: PUSH AF
    function() { this.pushWord(this.af); return 4; },
    
    // 0xF6: OR n
    function() { return this.OR_A(this.fetchByte(), 2); },
    
    // 0xF7: RST 30h
    function() { return this.RST(0x30); },
    
    // 0xF8: LD HL,SP+n
    function() {
        const offset = signedByte(this.fetchByte());
        
        // Set flags
        this.zeroFlag = false;
        this.subtractFlag = false;
        this.halfCarryFlag = ((this.sp & 0xF) + (offset & 0xF)) > 0xF;
        this.carryFlag = ((this.sp & 0xFF) + (offset & 0xFF)) > 0xFF;
        
        this.hl = (this.sp + offset) & 0xFFFF;
        return 3;
    },
    
    // 0xF9: LD SP,HL
    function() { this.sp = this.hl; return 2; },
    
    // 0xFA: LD A,(nn)
    function() { this.a = this.readByte(this.fetchWord()); return 4; },
    
    // 0xFB: EI
    function() {
        // EI enables interrupts after the next instruction
        this.pendingIME = true;
        return 1;
    },
    
    // 0xFC: (Unused)
    null,
    
    // 0xFD: (Unused)
    null,
    
    // 0xFE: CP n
    function() { return this.CP_A(this.fetchByte(), 2); },
    
    // 0xFF: RST 38h
    function() { return this.RST(0x38); },
];

// Fill in any remaining opcodes with null to prevent issues
for (let i = 0; i < 256; i++) {
    if (!instructions[i]) {
        instructions[i] = null;
    }
}