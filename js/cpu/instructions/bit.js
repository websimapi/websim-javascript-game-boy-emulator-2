// Bit manipulation instructions
export const bitInstructions = {
    // RLCA (0x07)
    '07': function() { 
        this.a = this.RLC(this.a); 
        this.zeroFlag = false; // RLCA resets Z flag, unlike RLC r
        return 1; 
    },

    // RRCA (0x0F)
    '0F': function() { 
        this.a = this.RRC(this.a); 
        this.zeroFlag = false; // RRCA resets Z flag, unlike RRC r
        return 1; 
    },

    // RLA (0x17)
    '17': function() { 
        this.a = this.RL(this.a); 
        this.zeroFlag = false; // RLA resets Z flag, unlike RL r
        return 1; 
    },

    // RRA (0x1F)
    '1F': function() { 
        this.a = this.RR(this.a); 
        this.zeroFlag = false; // RRA resets Z flag, unlike RR r
        return 1; 
    },

    // CB-prefix (0xCB) - handled in the step() method of CPU
    'CB': function() {
        const cbOpcode = this.fetchByte();
        const cbInstruction = this.cbInstructions[cbOpcode];
        
        if (!cbInstruction) {
            throw new Error(`Unknown CB-prefixed opcode: 0xCB ${cbOpcode.toString(16).padStart(2, '0').toUpperCase()}`);
        }
        
        return cbInstruction.call(this);
    },
};