// Shift operations (SLA, SRA, SWAP, SRL)
export const shiftInstructions = {
    // SLA r - Shift left arithmetic (0x20-0x27)
    '20': function() { this.b = this.SLA(this.b); return 2; }, // SLA B
    '21': function() { this.c = this.SLA(this.c); return 2; }, // SLA C
    '22': function() { this.d = this.SLA(this.d); return 2; }, // SLA D
    '23': function() { this.e = this.SLA(this.e); return 2; }, // SLA E
    '24': function() { this.h = this.SLA(this.h); return 2; }, // SLA H
    '25': function() { this.l = this.SLA(this.l); return 2; }, // SLA L
    '26': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.SLA(value)); 
        return 4; 
    }, // SLA (HL)
    '27': function() { this.a = this.SLA(this.a); return 2; }, // SLA A

    // SRA r - Shift right arithmetic (0x28-0x2F)
    '28': function() { this.b = this.SRA(this.b); return 2; }, // SRA B
    '29': function() { this.c = this.SRA(this.c); return 2; }, // SRA C
    '2A': function() { this.d = this.SRA(this.d); return 2; }, // SRA D
    '2B': function() { this.e = this.SRA(this.e); return 2; }, // SRA E
    '2C': function() { this.h = this.SRA(this.h); return 2; }, // SRA H
    '2D': function() { this.l = this.SRA(this.l); return 2; }, // SRA L
    '2E': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.SRA(value)); 
        return 4; 
    }, // SRA (HL)
    '2F': function() { this.a = this.SRA(this.a); return 2; }, // SRA A

    // SWAP r - Swap nibbles (0x30-0x37)
    '30': function() { this.b = this.SWAP(this.b); return 2; }, // SWAP B
    '31': function() { this.c = this.SWAP(this.c); return 2; }, // SWAP C
    '32': function() { this.d = this.SWAP(this.d); return 2; }, // SWAP D
    '33': function() { this.e = this.SWAP(this.e); return 2; }, // SWAP E
    '34': function() { this.h = this.SWAP(this.h); return 2; }, // SWAP H
    '35': function() { this.l = this.SWAP(this.l); return 2; }, // SWAP L
    '36': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.SWAP(value)); 
        return 4; 
    }, // SWAP (HL)
    '37': function() { this.a = this.SWAP(this.a); return 2; }, // SWAP A

    // SRL r - Shift right logical (0x38-0x3F)
    '38': function() { this.b = this.SRL(this.b); return 2; }, // SRL B
    '39': function() { this.c = this.SRL(this.c); return 2; }, // SRL C
    '3A': function() { this.d = this.SRL(this.d); return 2; }, // SRL D
    '3B': function() { this.e = this.SRL(this.e); return 2; }, // SRL E
    '3C': function() { this.h = this.SRL(this.h); return 2; }, // SRL H
    '3D': function() { this.l = this.SRL(this.l); return 2; }, // SRL L
    '3E': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.SRL(value)); 
        return 4; 
    }, // SRL (HL)
    '3F': function() { this.a = this.SRL(this.a); return 2; }, // SRL A
};

