// CB-prefixed instruction set (bit operations)
export const cbInstructions = [];

// RLC r - Rotate left with carry (0x00-0x07)
cbInstructions[0x00] = function() { this.b = this.RLC(this.b); return 2; }; // RLC B
cbInstructions[0x01] = function() { this.c = this.RLC(this.c); return 2; }; // RLC C
cbInstructions[0x02] = function() { this.d = this.RLC(this.d); return 2; }; // RLC D
cbInstructions[0x03] = function() { this.e = this.RLC(this.e); return 2; }; // RLC E
cbInstructions[0x04] = function() { this.h = this.RLC(this.h); return 2; }; // RLC H
cbInstructions[0x05] = function() { this.l = this.RLC(this.l); return 2; }; // RLC L
cbInstructions[0x06] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RLC(value)); 
    return 4; 
}; // RLC (HL)
cbInstructions[0x07] = function() { this.a = this.RLC(this.a); return 2; }; // RLC A

// RRC r - Rotate right with carry (0x08-0x0F)
cbInstructions[0x08] = function() { this.b = this.RRC(this.b); return 2; }; // RRC B
cbInstructions[0x09] = function() { this.c = this.RRC(this.c); return 2; }; // RRC C
cbInstructions[0x0A] = function() { this.d = this.RRC(this.d); return 2; }; // RRC D
cbInstructions[0x0B] = function() { this.e = this.RRC(this.e); return 2; }; // RRC E
cbInstructions[0x0C] = function() { this.h = this.RRC(this.h); return 2; }; // RRC H
cbInstructions[0x0D] = function() { this.l = this.RRC(this.l); return 2; }; // RRC L
cbInstructions[0x0E] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RRC(value)); 
    return 4; 
}; // RRC (HL)
cbInstructions[0x0F] = function() { this.a = this.RRC(this.a); return 2; }; // RRC A

// RL r - Rotate left through carry (0x10-0x17)
cbInstructions[0x10] = function() { this.b = this.RL(this.b); return 2; }; // RL B
cbInstructions[0x11] = function() { this.c = this.RL(this.c); return 2; }; // RL C
cbInstructions[0x12] = function() { this.d = this.RL(this.d); return 2; }; // RL D
cbInstructions[0x13] = function() { this.e = this.RL(this.e); return 2; }; // RL E
cbInstructions[0x14] = function() { this.h = this.RL(this.h); return 2; }; // RL H
cbInstructions[0x15] = function() { this.l = this.RL(this.l); return 2; }; // RL L
cbInstructions[0x16] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RL(value)); 
    return 4; 
}; // RL (HL)
cbInstructions[0x17] = function() { this.a = this.RL(this.a); return 2; }; // RL A

// RR r - Rotate right through carry (0x18-0x1F)
cbInstructions[0x18] = function() { this.b = this.RR(this.b); return 2; }; // RR B
cbInstructions[0x19] = function() { this.c = this.RR(this.c); return 2; }; // RR C
cbInstructions[0x1A] = function() { this.d = this.RR(this.d); return 2; }; // RR D
cbInstructions[0x1B] = function() { this.e = this.RR(this.e); return 2; }; // RR E
cbInstructions[0x1C] = function() { this.h = this.RR(this.h); return 2; }; // RR H
cbInstructions[0x1D] = function() { this.l = this.RR(this.l); return 2; }; // RR L
cbInstructions[0x1E] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RR(value)); 
    return 4; 
}; // RR (HL)
cbInstructions[0x1F] = function() { this.a = this.RR(this.a); return 2; }; // RR A

// SLA r - Shift left arithmetic (0x20-0x27)
cbInstructions[0x20] = function() { this.b = this.SLA(this.b); return 2; }; // SLA B
cbInstructions[0x21] = function() { this.c = this.SLA(this.c); return 2; }; // SLA C
cbInstructions[0x22] = function() { this.d = this.SLA(this.d); return 2; }; // SLA D
cbInstructions[0x23] = function() { this.e = this.SLA(this.e); return 2; }; // SLA E
cbInstructions[0x24] = function() { this.h = this.SLA(this.h); return 2; }; // SLA H
cbInstructions[0x25] = function() { this.l = this.SLA(this.l); return 2; }; // SLA L
cbInstructions[0x26] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.SLA(value)); 
    return 4; 
}; // SLA (HL)
cbInstructions[0x27] = function() { this.a = this.SLA(this.a); return 2; }; // SLA A

// SRA r - Shift right arithmetic (0x28-0x2F)
cbInstructions[0x28] = function() { this.b = this.SRA(this.b); return 2; }; // SRA B
cbInstructions[0x29] = function() { this.c = this.SRA(this.c); return 2; }; // SRA C
cbInstructions[0x2A] = function() { this.d = this.SRA(this.d); return 2; }; // SRA D
cbInstructions[0x2B] = function() { this.e = this.SRA(this.e); return 2; }; // SRA E
cbInstructions[0x2C] = function() { this.h = this.SRA(this.h); return 2; }; // SRA H
cbInstructions[0x2D] = function() { this.l = this.SRA(this.l); return 2; }; // SRA L
cbInstructions[0x2E] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.SRA(value)); 
    return 4; 
}; // SRA (HL)
cbInstructions[0x2F] = function() { this.a = this.SRA(this.a); return 2; }; // SRA A

// SWAP r - Swap nibbles (0x30-0x37)
cbInstructions[0x30] = function() { this.b = this.SWAP(this.b); return 2; }; // SWAP B
cbInstructions[0x31] = function() { this.c = this.SWAP(this.c); return 2; }; // SWAP C
cbInstructions[0x32] = function() { this.d = this.SWAP(this.d); return 2; }; // SWAP D
cbInstructions[0x33] = function() { this.e = this.SWAP(this.e); return 2; }; // SWAP E
cbInstructions[0x34] = function() { this.h = this.SWAP(this.h); return 2; }; // SWAP H
cbInstructions[0x35] = function() { this.l = this.SWAP(this.l); return 2; }; // SWAP L
cbInstructions[0x36] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.SWAP(value)); 
    return 4; 
}; // SWAP (HL)
cbInstructions[0x37] = function() { this.a = this.SWAP(this.a); return 2; }; // SWAP A

// SRL r - Shift right logical (0x38-0x3F)
cbInstructions[0x38] = function() { this.b = this.SRL(this.b); return 2; }; // SRL B
cbInstructions[0x39] = function() { this.c = this.SRL(this.c); return 2; }; // SRL C
cbInstructions[0x3A] = function() { this.d = this.SRL(this.d); return 2; }; // SRL D
cbInstructions[0x3B] = function() { this.e = this.SRL(this.e); return 2; }; // SRL E
cbInstructions[0x3C] = function() { this.h = this.SRL(this.h); return 2; }; // SRL H
cbInstructions[0x3D] = function() { this.l = this.SRL(this.l); return 2; }; // SRL L
cbInstructions[0x3E] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.SRL(value)); 
    return 4; 
}; // SRL (HL)
cbInstructions[0x3F] = function() { this.a = this.SRL(this.a); return 2; }; // SRL A

// BIT b,r - Test bit b in register r (0x40-0x7F)
cbInstructions[0x40] = function() { this.BIT(0, this.b); return 2; }; // BIT 0,B
cbInstructions[0x41] = function() { this.BIT(0, this.c); return 2; }; // BIT 0,C
cbInstructions[0x42] = function() { this.BIT(0, this.d); return 2; }; // BIT 0,D
cbInstructions[0x43] = function() { this.BIT(0, this.e); return 2; }; // BIT 0,E
cbInstructions[0x44] = function() { this.BIT(0, this.h); return 2; }; // BIT 0,H
cbInstructions[0x45] = function() { this.BIT(0, this.l); return 2; }; // BIT 0,L
cbInstructions[0x46] = function() { this.BIT(0, this.readByte(this.hl)); return 3; }; // BIT 0,(HL)
cbInstructions[0x47] = function() { this.BIT(0, this.a); return 2; }; // BIT 0,A

cbInstructions[0x48] = function() { this.BIT(1, this.b); return 2; }; // BIT 1,B
cbInstructions[0x49] = function() { this.BIT(1, this.c); return 2; }; // BIT 1,C
cbInstructions[0x4A] = function() { this.BIT(1, this.d); return 2; }; // BIT 1,D
cbInstructions[0x4B] = function() { this.BIT(1, this.e); return 2; }; // BIT 1,E
cbInstructions[0x4C] = function() { this.BIT(1, this.h); return 2; }; // BIT 1,H
cbInstructions[0x4D] = function() { this.BIT(1, this.l); return 2; }; // BIT 1,L
cbInstructions[0x4E] = function() { this.BIT(1, this.readByte(this.hl)); return 3; }; // BIT 1,(HL)
cbInstructions[0x4F] = function() { this.BIT(1, this.a); return 2; }; // BIT 1,A

cbInstructions[0x50] = function() { this.BIT(2, this.b); return 2; }; // BIT 2,B
cbInstructions[0x51] = function() { this.BIT(2, this.c); return 2; }; // BIT 2,C
cbInstructions[0x52] = function() { this.BIT(2, this.d); return 2; }; // BIT 2,D
cbInstructions[0x53] = function() { this.BIT(2, this.e); return 2; }; // BIT 2,E
cbInstructions[0x54] = function() { this.BIT(2, this.h); return 2; }; // BIT 2,H
cbInstructions[0x55] = function() { this.BIT(2, this.l); return 2; }; // BIT 2,L
cbInstructions[0x56] = function() { this.BIT(2, this.readByte(this.hl)); return 3; }; // BIT 2,(HL)
cbInstructions[0x57] = function() { this.BIT(2, this.a); return 2; }; // BIT 2,A

cbInstructions[0x58] = function() { this.BIT(3, this.b); return 2; }; // BIT 3,B
cbInstructions[0x59] = function() { this.BIT(3, this.c); return 2; }; // BIT 3,C
cbInstructions[0x5A] = function() { this.BIT(3, this.d); return 2; }; // BIT 3,D
cbInstructions[0x5B] = function() { this.BIT(3, this.e); return 2; }; // BIT 3,E
cbInstructions[0x5C] = function() { this.BIT(3, this.h); return 2; }; // BIT 3,H
cbInstructions[0x5D] = function() { this.BIT(3, this.l); return 2; }; // BIT 3,L
cbInstructions[0x5E] = function() { this.BIT(3, this.readByte(this.hl)); return 3; }; // BIT 3,(HL)
cbInstructions[0x5F] = function() { this.BIT(3, this.a); return 2; }; // BIT 3,A

cbInstructions[0x60] = function() { this.BIT(4, this.b); return 2; }; // BIT 4,B
cbInstructions[0x61] = function() { this.BIT(4, this.c); return 2; }; // BIT 4,C
cbInstructions[0x62] = function() { this.BIT(4, this.d); return 2; }; // BIT 4,D
cbInstructions[0x63] = function() { this.BIT(4, this.e); return 2; }; // BIT 4,E
cbInstructions[0x64] = function() { this.BIT(4, this.h); return 2; }; // BIT 4,H
cbInstructions[0x65] = function() { this.BIT(4, this.l); return 2; }; // BIT 4,L
cbInstructions[0x66] = function() { this.BIT(4, this.readByte(this.hl)); return 3; }; // BIT 4,(HL)
cbInstructions[0x67] = function() { this.BIT(4, this.a); return 2; }; // BIT 4,A

cbInstructions[0x68] = function() { this.BIT(5, this.b); return 2; }; // BIT 5,B
cbInstructions[0x69] = function() { this.BIT(5, this.c); return 2; }; // BIT 5,C
cbInstructions[0x6A] = function() { this.BIT(5, this.d); return 2; }; // BIT 5,D
cbInstructions[0x6B] = function() { this.BIT(5, this.e); return 2; }; // BIT 5,E
cbInstructions[0x6C] = function() { this.BIT(5, this.h); return 2; }; // BIT 5,H
cbInstructions[0x6D] = function() { this.BIT(5, this.l); return 2; }; // BIT 5,L
cbInstructions[0x6E] = function() { this.BIT(5, this.readByte(this.hl)); return 3; }; // BIT 5,(HL)
cbInstructions[0x6F] = function() { this.BIT(5, this.a); return 2; }; // BIT 5,A

cbInstructions[0x70] = function() { this.BIT(6, this.b); return 2; }; // BIT 6,B
cbInstructions[0x71] = function() { this.BIT(6, this.c); return 2; }; // BIT 6,C
cbInstructions[0x72] = function() { this.BIT(6, this.d); return 2; }; // BIT 6,D
cbInstructions[0x73] = function() { this.BIT(6, this.e); return 2; }; // BIT 6,E
cbInstructions[0x74] = function() { this.BIT(6, this.h); return 2; }; // BIT 6,H
cbInstructions[0x75] = function() { this.BIT(6, this.l); return 2; }; // BIT 6,L
cbInstructions[0x76] = function() { this.BIT(6, this.readByte(this.hl)); return 3; }; // BIT 6,(HL)
cbInstructions[0x77] = function() { this.BIT(6, this.a); return 2; }; // BIT 6,A

cbInstructions[0x78] = function() { this.BIT(7, this.b); return 2; }; // BIT 7,B
cbInstructions[0x79] = function() { this.BIT(7, this.c); return 2; }; // BIT 7,C
cbInstructions[0x7A] = function() { this.BIT(7, this.d); return 2; }; // BIT 7,D
cbInstructions[0x7B] = function() { this.BIT(7, this.e); return 2; }; // BIT 7,E
cbInstructions[0x7C] = function() { this.BIT(7, this.h); return 2; }; // BIT 7,H
cbInstructions[0x7D] = function() { this.BIT(7, this.l); return 2; }; // BIT 7,L
cbInstructions[0x7E] = function() { this.BIT(7, this.readByte(this.hl)); return 3; }; // BIT 7,(HL)
cbInstructions[0x7F] = function() { this.BIT(7, this.a); return 2; }; // BIT 7,A

// RES b,r - Reset bit b in register r (0x80-0xBF)
cbInstructions[0x80] = function() { this.b = this.RES(0, this.b); return 2; }; // RES 0,B
cbInstructions[0x81] = function() { this.c = this.RES(0, this.c); return 2; }; // RES 0,C
cbInstructions[0x82] = function() { this.d = this.RES(0, this.d); return 2; }; // RES 0,D
cbInstructions[0x83] = function() { this.e = this.RES(0, this.e); return 2; }; // RES 0,E
cbInstructions[0x84] = function() { this.h = this.RES(0, this.h); return 2; }; // RES 0,H
cbInstructions[0x85] = function() { this.l = this.RES(0, this.l); return 2; }; // RES 0,L
cbInstructions[0x86] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(0, value)); 
    return 4; 
}; // RES 0,(HL)
cbInstructions[0x87] = function() { this.a = this.RES(0, this.a); return 2; }; // RES 0,A

cbInstructions[0x88] = function() { this.b = this.RES(1, this.b); return 2; }; // RES 1,B
cbInstructions[0x89] = function() { this.c = this.RES(1, this.c); return 2; }; // RES 1,C
cbInstructions[0x8A] = function() { this.d = this.RES(1, this.d); return 2; }; // RES 1,D
cbInstructions[0x8B] = function() { this.e = this.RES(1, this.e); return 2; }; // RES 1,E
cbInstructions[0x8C] = function() { this.h = this.RES(1, this.h); return 2; }; // RES 1,H
cbInstructions[0x8D] = function() { this.l = this.RES(1, this.l); return 2; }; // RES 1,L
cbInstructions[0x8E] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(1, value)); 
    return 4; 
}; // RES 1,(HL)
cbInstructions[0x8F] = function() { this.a = this.RES(1, this.a); return 2; }; // RES 1,A

cbInstructions[0x90] = function() { this.b = this.RES(2, this.b); return 2; }; // RES 2,B
cbInstructions[0x91] = function() { this.c = this.RES(2, this.c); return 2; }; // RES 2,C
cbInstructions[0x92] = function() { this.d = this.RES(2, this.d); return 2; }; // RES 2,D
cbInstructions[0x93] = function() { this.e = this.RES(2, this.e); return 2; }; // RES 2,E
cbInstructions[0x94] = function() { this.h = this.RES(2, this.h); return 2; }; // RES 2,H
cbInstructions[0x95] = function() { this.l = this.RES(2, this.l); return 2; }; // RES 2,L
cbInstructions[0x96] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(2, value)); 
    return 4; 
}; // RES 2,(HL)
cbInstructions[0x97] = function() { this.a = this.RES(2, this.a); return 2; }; // RES 2,A

cbInstructions[0x98] = function() { this.b = this.RES(3, this.b); return 2; }; // RES 3,B
cbInstructions[0x99] = function() { this.c = this.RES(3, this.c); return 2; }; // RES 3,C
cbInstructions[0x9A] = function() { this.d = this.RES(3, this.d); return 2; }; // RES 3,D
cbInstructions[0x9B] = function() { this.e = this.RES(3, this.e); return 2; }; // RES 3,E
cbInstructions[0x9C] = function() { this.h = this.RES(3, this.h); return 2; }; // RES 3,H
cbInstructions[0x9D] = function() { this.l = this.RES(3, this.l); return 2; }; // RES 3,L
cbInstructions[0x9E] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(3, value)); 
    return 4; 
}; // RES 3,(HL)
cbInstructions[0x9F] = function() { this.a = this.RES(3, this.a); return 2; }; // RES 3,A

cbInstructions[0xA0] = function() { this.b = this.RES(4, this.b); return 2; }; // RES 4,B
cbInstructions[0xA1] = function() { this.c = this.RES(4, this.c); return 2; }; // RES 4,C
cbInstructions[0xA2] = function() { this.d = this.RES(4, this.d); return 2; }; // RES 4,D
cbInstructions[0xA3] = function() { this.e = this.RES(4, this.e); return 2; }; // RES 4,E
cbInstructions[0xA4] = function() { this.h = this.RES(4, this.h); return 2; }; // RES 4,H
cbInstructions[0xA5] = function() { this.l = this.RES(4, this.l); return 2; }; // RES 4,L
cbInstructions[0xA6] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(4, value)); 
    return 4; 
}; // RES 4,(HL)
cbInstructions[0xA7] = function() { this.a = this.RES(4, this.a); return 2; }; // RES 4,A

cbInstructions[0xA8] = function() { this.b = this.RES(5, this.b); return 2; }; // RES 5,B
cbInstructions[0xA9] = function() { this.c = this.RES(5, this.c); return 2; }; // RES 5,C
cbInstructions[0xAA] = function() { this.d = this.RES(5, this.d); return 2; }; // RES 5,D
cbInstructions[0xAB] = function() { this.e = this.RES(5, this.e); return 2; }; // RES 5,E
cbInstructions[0xAC] = function() { this.h = this.RES(5, this.h); return 2; }; // RES 5,H
cbInstructions[0xAD] = function() { this.l = this.RES(5, this.l); return 2; }; // RES 5,L
cbInstructions[0xAE] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(5, value)); 
    return 4; 
}; // RES 5,(HL)
cbInstructions[0xAF] = function() { this.a = this.RES(5, this.a); return 2; }; // RES 5,A

cbInstructions[0xB0] = function() { this.b = this.RES(6, this.b); return 2; }; // RES 6,B
cbInstructions[0xB1] = function() { this.c = this.RES(6, this.c); return 2; }; // RES 6,C
cbInstructions[0xB2] = function() { this.d = this.RES(6, this.d); return 2; }; // RES 6,D
cbInstructions[0xB3] = function() { this.e = this.RES(6, this.e); return 2; }; // RES 6,E
cbInstructions[0xB4] = function() { this.h = this.RES(6, this.h); return 2; }; // RES 6,H
cbInstructions[0xB5] = function() { this.l = this.RES(6, this.l); return 2; }; // RES 6,L
cbInstructions[0xB6] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(6, value)); 
    return 4; 
}; // RES 6,(HL)
cbInstructions[0xB7] = function() { this.a = this.RES(6, this.a); return 2; }; // RES 6,A

cbInstructions[0xB8] = function() { this.b = this.RES(7, this.b); return 2; }; // RES 7,B
cbInstructions[0xB9] = function() { this.c = this.RES(7, this.c); return 2; }; // RES 7,C
cbInstructions[0xBA] = function() { this.d = this.RES(7, this.d); return 2; }; // RES 7,D
cbInstructions[0xBB] = function() { this.e = this.RES(7, this.e); return 2; }; // RES 7,E
cbInstructions[0xBC] = function() { this.h = this.RES(7, this.h); return 2; }; // RES 7,H
cbInstructions[0xBD] = function() { this.l = this.RES(7, this.l); return 2; }; // RES 7,L
cbInstructions[0xBE] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.RES(7, value)); 
    return 4; 
}; // RES 7,(HL)
cbInstructions[0xBF] = function() { this.a = this.RES(7, this.a); return 2; }; // RES 7,A

// SET b,r - Set bit b in register r (0xC0-0xFF)
cbInstructions[0xC0] = function() { this.b = this.SET(0, this.b); return 2; }; // SET 0,B
cbInstructions[0xC1] = function() { this.c = this.SET(0, this.c); return 2; }; // SET 0,C
cbInstructions[0xC2] = function() { this.d = this.SET(0, this.d); return 2; }; // SET 0,D
cbInstructions[0xC3] = function() { this.e = this.SET(0, this.e); return 2; }; // SET 0,E
cbInstructions[0xC4] = function() { this.h = this.SET(0, this.h); return 2; }; // SET 0,H
cbInstructions[0xC5] = function() { this.l = this.SET(0, this.l); return 2; }; // SET 0,L
cbInstructions[0xC6] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.SET(0, value)); 
    return 4; 
}; // SET 0,(HL)
cbInstructions[0xC7] = function() { this.a = this.SET(0, this.a); return 2; }; // SET 0,A

cbInstructions[0xC8] = function() { this.b = this.SET(1, this.b); return 2; }; // SET 1,B
cbInstructions[0xC9] = function() { this.c = this.SET(1, this.c); return 2; }; // SET 1,C
cbInstructions[0xCA] = function() { this.d = this.SET(1, this.d); return 2; }; // SET 1,D
cbInstructions[0xCB] = function() { this.e = this.SET(1, this.e); return 2; }; // SET 1,E
cbInstructions[0xCC] = function() { this.h = this.SET(1, this.h); return 2; }; // SET 1,H
cbInstructions[0xCD] = function() { this.l = this.SET(1, this.l); return 2; }; // SET 1,L
cbInstructions[0xCE] = function() { 
    const value = this.readByte(this.hl);
    this.writeByte(this.hl, this.SET(1, value)); 
    return 4; 
}; // SET 1,(HL)
cbInstructions[0xCF] = function() { this.a = this.SET(1, this.a); return 2; }; // SET 1,A

// Fill in the rest of the SET instructions
for (let bit = 2; bit <= 7; bit++) {
    const base = 0xC0 + bit * 8;
    cbInstructions[base + 0] = function() { this.b = this.SET(bit, this.b); return 2; };
    cbInstructions[base + 1] = function() { this.c = this.SET(bit, this.c); return 2; };
    cbInstructions[base + 2] = function() { this.d = this.SET(bit, this.d); return 2; };
    cbInstructions[base + 3] = function() { this.e = this.SET(bit, this.e); return 2; };
    cbInstructions[base + 4] = function() { this.h = this.SET(bit, this.h); return 2; };
    cbInstructions[base + 5] = function() { this.l = this.SET(bit, this.l); return 2; };
    cbInstructions[base + 6] = function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.SET(bit, value)); 
        return 4; 
    };
    cbInstructions[base + 7] = function() { this.a = this.SET(bit, this.a); return 2; };
}

// This is a simplified example - in reality, you would include all 256 CB-prefixed instructions here

// For now, a placeholder for missing opcodes to prevent issues
for (let i = 0; i < 256; i++) {
    if (!cbInstructions[i]) {
        cbInstructions[i] = null;
    }
}