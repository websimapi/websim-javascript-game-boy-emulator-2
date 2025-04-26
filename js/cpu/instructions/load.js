// Load instructions (LD r,r', LD r,n, etc.)
export const loadInstructions = {
    // LD BC,nn (0x01)
    '01': function() { this.bc = this.fetchWord(); return 3; },

    // LD (BC),A (0x02)
    '02': function() { this.writeByte(this.bc, this.a); return 2; },

    // LD B,n (0x06)
    '06': function() { this.b = this.fetchByte(); return 2; },

    // LD (nn),SP (0x08)
    '08': function() {
        const addr = this.fetchWord();
        this.writeWord(addr, this.sp);
        return 5;
    },

    // LD A,(BC) (0x0A)
    '0A': function() { this.a = this.readByte(this.bc); return 2; },

    // LD C,n (0x0E)
    '0E': function() { this.c = this.fetchByte(); return 2; },

    // LD DE,nn (0x11)
    '11': function() { this.de = this.fetchWord(); return 3; },

    // LD (DE),A (0x12)
    '12': function() { this.writeByte(this.de, this.a); return 2; },

    // LD D,n (0x16)
    '16': function() { this.d = this.fetchByte(); return 2; },

    // LD A,(DE) (0x1A)
    '1A': function() { this.a = this.readByte(this.de); return 2; },

    // LD E,n (0x1E)
    '1E': function() { this.e = this.fetchByte(); return 2; },

    // LD HL,nn (0x21)
    '21': function() { this.hl = this.fetchWord(); return 3; },

    // LD (HL+),A (0x22)
    '22': function() { 
        this.writeByte(this.hl, this.a); 
        this.hl = (this.hl + 1) & 0xFFFF; 
        return 2; 
    },

    // LD H,n (0x26)
    '26': function() { this.h = this.fetchByte(); return 2; },

    // LD A,(HL+) (0x2A)
    '2A': function() { 
        this.a = this.readByte(this.hl); 
        this.hl = (this.hl + 1) & 0xFFFF; 
        return 2; 
    },

    // LD L,n (0x2E)
    '2E': function() { this.l = this.fetchByte(); return 2; },

    // LD SP,nn (0x31)
    '31': function() { this.sp = this.fetchWord(); return 3; },

    // LD (HL-),A (0x32)
    '32': function() { 
        this.writeByte(this.hl, this.a); 
        this.hl = (this.hl - 1) & 0xFFFF; 
        return 2; 
    },

    // LD (HL),n (0x36)
    '36': function() { this.writeByte(this.hl, this.fetchByte()); return 3; },

    // LD A,(HL-) (0x3A)
    '3A': function() { 
        this.a = this.readByte(this.hl); 
        this.hl = (this.hl - 1) & 0xFFFF; 
        return 2; 
    },

    // LD A,n (0x3E)
    '3E': function() { this.a = this.fetchByte(); return 2; },

    // Register-to-register loads (0x40-0x7F)
    '40': function() { this.b = this.b; return 1; }, // LD B,B
    '41': function() { this.b = this.c; return 1; }, // LD B,C
    '42': function() { this.b = this.d; return 1; }, // LD B,D
    '43': function() { this.b = this.e; return 1; }, // LD B,E
    '44': function() { this.b = this.h; return 1; }, // LD B,H
    '45': function() { this.b = this.l; return 1; }, // LD B,L
    '46': function() { this.b = this.readByte(this.hl); return 2; }, // LD B,(HL)
    '47': function() { this.b = this.a; return 1; }, // LD B,A
    '48': function() { this.c = this.b; return 1; }, // LD C,B
    '49': function() { this.c = this.c; return 1; }, // LD C,C
    '4A': function() { this.c = this.d; return 1; }, // LD C,D
    '4B': function() { this.c = this.e; return 1; }, // LD C,E
    '4C': function() { this.c = this.h; return 1; }, // LD C,H
    '4D': function() { this.c = this.l; return 1; }, // LD C,L
    '4E': function() { this.c = this.readByte(this.hl); return 2; }, // LD C,(HL)
    '4F': function() { this.c = this.a; return 1; }, // LD C,A
    '50': function() { this.d = this.b; return 1; }, // LD D,B
    '51': function() { this.d = this.c; return 1; }, // LD D,C
    '52': function() { this.d = this.d; return 1; }, // LD D,D
    '53': function() { this.d = this.e; return 1; }, // LD D,E
    '54': function() { this.d = this.h; return 1; }, // LD D,H
    '55': function() { this.d = this.l; return 1; }, // LD D,L
    '56': function() { this.d = this.readByte(this.hl); return 2; }, // LD D,(HL)
    '57': function() { this.d = this.a; return 1; }, // LD D,A
    '58': function() { this.e = this.b; return 1; }, // LD E,B
    '59': function() { this.e = this.c; return 1; }, // LD E,C
    '5A': function() { this.e = this.d; return 1; }, // LD E,D
    '5B': function() { this.e = this.e; return 1; }, // LD E,E
    '5C': function() { this.e = this.h; return 1; }, // LD E,H
    '5D': function() { this.e = this.l; return 1; }, // LD E,L
    '5E': function() { this.e = this.readByte(this.hl); return 2; }, // LD E,(HL)
    '5F': function() { this.e = this.a; return 1; }, // LD E,A
    '60': function() { this.h = this.b; return 1; }, // LD H,B
    '61': function() { this.h = this.c; return 1; }, // LD H,C
    '62': function() { this.h = this.d; return 1; }, // LD H,D
    '63': function() { this.h = this.e; return 1; }, // LD H,E
    '64': function() { this.h = this.h; return 1; }, // LD H,H
    '65': function() { this.h = this.l; return 1; }, // LD H,L
    '66': function() { this.h = this.readByte(this.hl); return 2; }, // LD H,(HL)
    '67': function() { this.h = this.a; return 1; }, // LD H,A
    '68': function() { this.l = this.b; return 1; }, // LD L,B
    '69': function() { this.l = this.c; return 1; }, // LD L,C
    '6A': function() { this.l = this.d; return 1; }, // LD L,D
    '6B': function() { this.l = this.e; return 1; }, // LD L,E
    '6C': function() { this.l = this.h; return 1; }, // LD L,H
    '6D': function() { this.l = this.l; return 1; }, // LD L,L
    '6E': function() { this.l = this.readByte(this.hl); return 2; }, // LD L,(HL)
    '6F': function() { this.l = this.a; return 1; }, // LD L,A
    '70': function() { this.writeByte(this.hl, this.b); return 2; }, // LD (HL),B
    '71': function() { this.writeByte(this.hl, this.c); return 2; }, // LD (HL),C
    '72': function() { this.writeByte(this.hl, this.d); return 2; }, // LD (HL),D
    '73': function() { this.writeByte(this.hl, this.e); return 2; }, // LD (HL),E
    '74': function() { this.writeByte(this.hl, this.h); return 2; }, // LD (HL),H
    '75': function() { this.writeByte(this.hl, this.l); return 2; }, // LD (HL),L
    '77': function() { this.writeByte(this.hl, this.a); return 2; }, // LD (HL),A
    '78': function() { this.a = this.b; return 1; }, // LD A,B
    '79': function() { this.a = this.c; return 1; }, // LD A,C
    '7A': function() { this.a = this.d; return 1; }, // LD A,D
    '7B': function() { this.a = this.e; return 1; }, // LD A,E
    '7C': function() { this.a = this.h; return 1; }, // LD A,H
    '7D': function() { this.a = this.l; return 1; }, // LD A,L
    '7E': function() { this.a = this.readByte(this.hl); return 2; }, // LD A,(HL)
    '7F': function() { this.a = this.a; return 1; }, // LD A,A

    // Stack operations (POP/PUSH)
    'C1': function() { this.bc = this.popWord(); return 3; }, // POP BC
    'C5': function() { this.pushWord(this.bc); return 4; }, // PUSH BC
    'D1': function() { this.de = this.popWord(); return 3; }, // POP DE
    'D5': function() { this.pushWord(this.de); return 4; }, // PUSH DE
    'E1': function() { this.hl = this.popWord(); return 3; }, // POP HL
    'E5': function() { this.pushWord(this.hl); return 4; }, // PUSH HL
    'F1': function() { this.af = this.popWord() & 0xFFF0; return 3; }, // POP AF
    'F5': function() { this.pushWord(this.af); return 4; }, // PUSH AF

    // Special loads
    'E0': function() { this.writeByte(0xFF00 + this.fetchByte(), this.a); return 3; }, // LDH (n),A
    'E2': function() { this.writeByte(0xFF00 + this.c, this.a); return 2; }, // LDH (C),A
    'EA': function() { this.writeByte(this.fetchWord(), this.a); return 4; }, // LD (nn),A
    'F0': function() { this.a = this.readByte(0xFF00 + this.fetchByte()); return 3; }, // LDH A,(n)
    'F2': function() { this.a = this.readByte(0xFF00 + this.c); return 2; }, // LDH A,(C)
    'F8': function() {
        const offset = this.signedByte(this.fetchByte());
        this.zeroFlag = false;
        this.subtractFlag = false;
        this.halfCarryFlag = ((this.sp & 0xF) + (offset & 0xF)) > 0xF;
        this.carryFlag = ((this.sp & 0xFF) + (offset & 0xFF)) > 0xFF;
        this.hl = (this.sp + offset) & 0xFFFF;
        return 3;
    }, // LD HL,SP+n
    'F9': function() { this.sp = this.hl; return 2; }, // LD SP,HL
    'FA': function() { this.a = this.readByte(this.fetchWord()); return 4; }, // LD A,(nn)
};