// Rotate operations (RLC, RRC, RL, RR)
export const rotateInstructions = {
    // RLC r - Rotate left with carry (0x00-0x07)
    '00': function() { this.b = this.RLC(this.b); return 2; }, // RLC B
    '01': function() { this.c = this.RLC(this.c); return 2; }, // RLC C
    '02': function() { this.d = this.RLC(this.d); return 2; }, // RLC D
    '03': function() { this.e = this.RLC(this.e); return 2; }, // RLC E
    '04': function() { this.h = this.RLC(this.h); return 2; }, // RLC H
    '05': function() { this.l = this.RLC(this.l); return 2; }, // RLC L
    '06': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.RLC(value)); 
        return 4; 
    }, // RLC (HL)
    '07': function() { this.a = this.RLC(this.a); return 2; }, // RLC A

    // RRC r - Rotate right with carry (0x08-0x0F)
    '08': function() { this.b = this.RRC(this.b); return 2; }, // RRC B
    '09': function() { this.c = this.RRC(this.c); return 2; }, // RRC C
    '0A': function() { this.d = this.RRC(this.d); return 2; }, // RRC D
    '0B': function() { this.e = this.RRC(this.e); return 2; }, // RRC E
    '0C': function() { this.h = this.RRC(this.h); return 2; }, // RRC H
    '0D': function() { this.l = this.RRC(this.l); return 2; }, // RRC L
    '0E': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.RRC(value)); 
        return 4; 
    }, // RRC (HL)
    '0F': function() { this.a = this.RRC(this.a); return 2; }, // RRC A

    // RL r - Rotate left through carry (0x10-0x17)
    '10': function() { this.b = this.RL(this.b); return 2; }, // RL B
    '11': function() { this.c = this.RL(this.c); return 2; }, // RL C
    '12': function() { this.d = this.RL(this.d); return 2; }, // RL D
    '13': function() { this.e = this.RL(this.e); return 2; }, // RL E
    '14': function() { this.h = this.RL(this.h); return 2; }, // RL H
    '15': function() { this.l = this.RL(this.l); return 2; }, // RL L
    '16': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.RL(value)); 
        return 4; 
    }, // RL (HL)
    '17': function() { this.a = this.RL(this.a); return 2; }, // RL A

    // RR r - Rotate right through carry (0x18-0x1F)
    '18': function() { this.b = this.RR(this.b); return 2; }, // RR B
    '19': function() { this.c = this.RR(this.c); return 2; }, // RR C
    '1A': function() { this.d = this.RR(this.d); return 2; }, // RR D
    '1B': function() { this.e = this.RR(this.e); return 2; }, // RR E
    '1C': function() { this.h = this.RR(this.h); return 2; }, // RR H
    '1D': function() { this.l = this.RR(this.l); return 2; }, // RR L
    '1E': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.RR(value)); 
        return 4; 
    }, // RR (HL)
    '1F': function() { this.a = this.RR(this.a); return 2; }, // RR A
};

