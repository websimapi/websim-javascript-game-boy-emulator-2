// Arithmetic and logic instructions
export const arithmeticInstructions = {
    // INC BC (0x03)
    '03': function() { this.bc = (this.bc + 1) & 0xFFFF; return 2; },

    // INC B (0x04)
    '04': function() { this.b = this.INC_8(this.b); return 1; },

    // DEC B (0x05)
    '05': function() { this.b = this.DEC_8(this.b); return 1; },

    // ADD HL,BC (0x09)
    '09': function() { return this.ADD_HL(this.bc); },

    // DEC BC (0x0B)
    '0B': function() { this.bc = (this.bc - 1) & 0xFFFF; return 2; },

    // INC C (0x0C)
    '0C': function() { this.c = this.INC_8(this.c); return 1; },

    // DEC C (0x0D)
    '0D': function() { this.c = this.DEC_8(this.c); return 1; },

    // INC DE (0x13)
    '13': function() { this.de = (this.de + 1) & 0xFFFF; return 2; },

    // INC D (0x14)
    '14': function() { this.d = this.INC_8(this.d); return 1; },

    // DEC D (0x15)
    '15': function() { this.d = this.DEC_8(this.d); return 1; },

    // ADD HL,DE (0x19)
    '19': function() { return this.ADD_HL(this.de); },

    // DEC DE (0x1B)
    '1B': function() { this.de = (this.de - 1) & 0xFFFF; return 2; },

    // INC E (0x1C)
    '1C': function() { this.e = this.INC_8(this.e); return 1; },

    // DEC E (0x1D)
    '1D': function() { this.e = this.DEC_8(this.e); return 1; },

    // INC HL (0x23)
    '23': function() { this.hl = (this.hl + 1) & 0xFFFF; return 2; },

    // INC H (0x24)
    '24': function() { this.h = this.INC_8(this.h); return 1; },

    // DEC H (0x25)
    '25': function() { this.h = this.DEC_8(this.h); return 1; },

    // DAA (0x27)
    '27': function() { 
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

    // ADD HL,HL (0x29)
    '29': function() { return this.ADD_HL(this.hl); },

    // DEC HL (0x2B)
    '2B': function() { this.hl = (this.hl - 1) & 0xFFFF; return 2; },

    // INC L (0x2C)
    '2C': function() { this.l = this.INC_8(this.l); return 1; },

    // DEC L (0x2D)
    '2D': function() { this.l = this.DEC_8(this.l); return 1; },

    // CPL (0x2F)
    '2F': function() { 
        this.a = (~this.a) & 0xFF;
        this.subtractFlag = true;
        this.halfCarryFlag = true;
        return 1;
    },
    
    // INC SP (0x33)
    '33': function() { this.sp = (this.sp + 1) & 0xFFFF; return 2; },

    // INC (HL) (0x34)
    '34': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.INC_8(value)); 
        return 3; 
    },

    // DEC (HL) (0x35)
    '35': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.DEC_8(value)); 
        return 3; 
    },

    // SCF (0x37)
    '37': function() { 
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = true;
        return 1;
    },

    // ADD HL,SP (0x39)
    '39': function() { return this.ADD_HL(this.sp); },

    // DEC SP (0x3B)
    '3B': function() { this.sp = (this.sp - 1) & 0xFFFF; return 2; },

    // INC A (0x3C)
    '3C': function() { this.a = this.INC_8(this.a); return 1; },

    // DEC A (0x3D)
    '3D': function() { this.a = this.DEC_8(this.a); return 1; },

    // CCF (0x3F)
    '3F': function() { 
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = !this.carryFlag;
        return 1;
    },

    // ADD/ADC/SUB/SBC/AND/XOR/OR/CP group (0x80-0xBF)
    '80': function() { return this.ADD_A(this.b); }, // ADD A,B
    '81': function() { return this.ADD_A(this.c); }, // ADD A,C
    '82': function() { return this.ADD_A(this.d); }, // ADD A,D
    '83': function() { return this.ADD_A(this.e); }, // ADD A,E
    '84': function() { return this.ADD_A(this.h); }, // ADD A,H
    '85': function() { return this.ADD_A(this.l); }, // ADD A,L
    '86': function() { return this.ADD_A(this.readByte(this.hl), 2); }, // ADD A,(HL)
    '87': function() { return this.ADD_A(this.a); }, // ADD A,A
    '88': function() { return this.ADC_A(this.b); }, // ADC A,B
    '89': function() { return this.ADC_A(this.c); }, // ADC A,C
    '8A': function() { return this.ADC_A(this.d); }, // ADC A,D
    '8B': function() { return this.ADC_A(this.e); }, // ADC A,E
    '8C': function() { return this.ADC_A(this.h); }, // ADC A,H
    '8D': function() { return this.ADC_A(this.l); }, // ADC A,L
    '8E': function() { return this.ADC_A(this.readByte(this.hl), 2); }, // ADC A,(HL)
    '8F': function() { return this.ADC_A(this.a); }, // ADC A,A
    '90': function() { return this.SUB_A(this.b); }, // SUB B
    '91': function() { return this.SUB_A(this.c); }, // SUB C
    '92': function() { return this.SUB_A(this.d); }, // SUB D
    '93': function() { return this.SUB_A(this.e); }, // SUB E
    '94': function() { return this.SUB_A(this.h); }, // SUB H
    '95': function() { return this.SUB_A(this.l); }, // SUB L
    '96': function() { return this.SUB_A(this.readByte(this.hl), 2); }, // SUB (HL)
    '97': function() { return this.SUB_A(this.a); }, // SUB A
    '98': function() { return this.SBC_A(this.b); }, // SBC A,B
    '99': function() { return this.SBC_A(this.c); }, // SBC A,C
    '9A': function() { return this.SBC_A(this.d); }, // SBC A,D
    '9B': function() { return this.SBC_A(this.e); }, // SBC A,E
    '9C': function() { return this.SBC_A(this.h); }, // SBC A,H
    '9D': function() { return this.SBC_A(this.l); }, // SBC A,L
    '9E': function() { return this.SBC_A(this.readByte(this.hl), 2); }, // SBC A,(HL)
    '9F': function() { return this.SBC_A(this.a); }, // SBC A,A
    'A0': function() { return this.AND_A(this.b); }, // AND B
    'A1': function() { return this.AND_A(this.c); }, // AND C
    'A2': function() { return this.AND_A(this.d); }, // AND D
    'A3': function() { return this.AND_A(this.e); }, // AND E
    'A4': function() { return this.AND_A(this.h); }, // AND H
    'A5': function() { return this.AND_A(this.l); }, // AND L
    'A6': function() { return this.AND_A(this.readByte(this.hl), 2); }, // AND (HL)
    'A7': function() { return this.AND_A(this.a); }, // AND A
    'A8': function() { return this.XOR_A(this.b); }, // XOR B
    'A9': function() { return this.XOR_A(this.c); }, // XOR C
    'AA': function() { return this.XOR_A(this.d); }, // XOR D
    'AB': function() { return this.XOR_A(this.e); }, // XOR E
    'AC': function() { return this.XOR_A(this.h); }, // XOR H
    'AD': function() { return this.XOR_A(this.l); }, // XOR L
    'AE': function() { return this.XOR_A(this.readByte(this.hl), 2); }, // XOR (HL)
    'AF': function() { return this.XOR_A(this.a); }, // XOR A
    'B0': function() { return this.OR_A(this.b); }, // OR B
    'B1': function() { return this.OR_A(this.c); }, // OR C
    'B2': function() { return this.OR_A(this.d); }, // OR D
    'B3': function() { return this.OR_A(this.e); }, // OR E
    'B4': function() { return this.OR_A(this.h); }, // OR H
    'B5': function() { return this.OR_A(this.l); }, // OR L
    'B6': function() { return this.OR_A(this.readByte(this.hl), 2); }, // OR (HL)
    'B7': function() { return this.OR_A(this.a); }, // OR A
    'B8': function() { return this.CP_A(this.b); }, // CP B
    'B9': function() { return this.CP_A(this.c); }, // CP C
    'BA': function() { return this.CP_A(this.d); }, // CP D
    'BB': function() { return this.CP_A(this.e); }, // CP E
    'BC': function() { return this.CP_A(this.h); }, // CP H
    'BD': function() { return this.CP_A(this.l); }, // CP L
    'BE': function() { return this.CP_A(this.readByte(this.hl), 2); }, // CP (HL)
    'BF': function() { return this.CP_A(this.a); }, // CP A

    // Immediate arithmetic (arithmetic with immediate operands)
    'C6': function() { return this.ADD_A(this.fetchByte(), 2); }, // ADD A,n
    'CE': function() { return this.ADC_A(this.fetchByte(), 2); }, // ADC A,n
    'D6': function() { return this.SUB_A(this.fetchByte(), 2); }, // SUB n
    'DE': function() { return this.SBC_A(this.fetchByte(), 2); }, // SBC A,n
    'E6': function() { return this.AND_A(this.fetchByte(), 2); }, // AND n
    'EE': function() { return this.XOR_A(this.fetchByte(), 2); }, // XOR n
    'F6': function() { return this.OR_A(this.fetchByte(), 2); }, // OR n
    'FE': function() { return this.CP_A(this.fetchByte(), 2); }, // CP n

    // ADD SP,n (0xE8)
    'E8': function() {
        const n = this.signedByte(this.fetchByte());
        this.zeroFlag = false;
        this.subtractFlag = false;
        this.halfCarryFlag = ((this.sp & 0xF) + (n & 0xF)) > 0xF;
        this.carryFlag = ((this.sp & 0xFF) + (n & 0xFF)) > 0xFF;
        this.sp = (this.sp + n) & 0xFFFF;
        return 4;
    },
};