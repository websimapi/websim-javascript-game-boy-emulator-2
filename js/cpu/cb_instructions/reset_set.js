// RES and SET operations
export const resetSetInstructions = {
    // RES b,r - Reset bit b in register r (0x80-0xBF)
    '80': function() { this.b = this.RES(0, this.b); return 2; }, // RES 0,B
    '81': function() { this.c = this.RES(0, this.c); return 2; }, // RES 0,C
    '82': function() { this.d = this.RES(0, this.d); return 2; }, // RES 0,D
    '83': function() { this.e = this.RES(0, this.e); return 2; }, // RES 0,E
    '84': function() { this.h = this.RES(0, this.h); return 2; }, // RES 0,H
    '85': function() { this.l = this.RES(0, this.l); return 2; }, // RES 0,L
    '86': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.RES(0, value)); 
        return 4; 
    }, // RES 0,(HL)
    '87': function() { this.a = this.RES(0, this.a); return 2; }, // RES 0,A

    // More RES instructions...
    // RES 1, RES 2, etc. (0x88-0xBF)
    // This pattern repeats for bits 1-7
    
    // SET b,r - Set bit b in register r (0xC0-0xFF)
    'C0': function() { this.b = this.SET(0, this.b); return 2; }, // SET 0,B
    'C1': function() { this.c = this.SET(0, this.c); return 2; }, // SET 0,C
    'C2': function() { this.d = this.SET(0, this.d); return 2; }, // SET 0,D
    'C3': function() { this.e = this.SET(0, this.e); return 2; }, // SET 0,E
    'C4': function() { this.h = this.SET(0, this.h); return 2; }, // SET 0,H
    'C5': function() { this.l = this.SET(0, this.l); return 2; }, // SET 0,L
    'C6': function() { 
        const value = this.readByte(this.hl);
        this.writeByte(this.hl, this.SET(0, value)); 
        return 4; 
    }, // SET 0,(HL)
    'C7': function() { this.a = this.SET(0, this.a); return 2; }, // SET 0,A

    // More SET instructions...
    // SET 1, SET 2, etc. (0xC8-0xFF)
    // This pattern repeats for bits 1-7
};

// Generate the rest of RES and SET instructions dynamically
for (let bit = 1; bit <= 7; bit++) {
    // RES instructions
    const resBase = 0x80 + bit * 8;
    for (let r = 0; r < 8; r++) {
        const opcode = (resBase + r).toString(16).padStart(2, '0').toUpperCase();
        if (r === 6) {
            // (HL) case
            resetSetInstructions[opcode] = function() {
                const value = this.readByte(this.hl);
                this.writeByte(this.hl, this.RES(bit, value)); 
                return 4;
            };
        } else {
            // Register case - map r index to register
            const regs = ['b', 'c', 'd', 'e', 'h', 'l', null, 'a'];
            const reg = regs[r];
            resetSetInstructions[opcode] = function() { 
                this[reg] = this.RES(bit, this[reg]); 
                return 2; 
            };
        }
    }
    
    // SET instructions
    const setBase = 0xC0 + bit * 8;
    for (let r = 0; r < 8; r++) {
        const opcode = (setBase + r).toString(16).padStart(2, '0').toUpperCase();
        if (r === 6) {
            // (HL) case
            resetSetInstructions[opcode] = function() {
                const value = this.readByte(this.hl);
                this.writeByte(this.hl, this.SET(bit, value)); 
                return 4;
            };
        } else {
            // Register case - map r index to register
            const regs = ['b', 'c', 'd', 'e', 'h', 'l', null, 'a'];
            const reg = regs[r];
            resetSetInstructions[opcode] = function() { 
                this[reg] = this.SET(bit, this[reg]); 
                return 2; 
            };
        }
    }
}