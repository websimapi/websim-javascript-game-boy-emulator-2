// Arithmetic operations for the CPU
export const ArithmeticOperations = {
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
    },
    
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
    },
    
    SUB_A(value, cycles = 1) {
        const oldA = this.a;
        const result = oldA - value;
        
        this.zeroFlag = (result & 0xFF) === 0;
        this.subtractFlag = true;
        this.halfCarryFlag = ((oldA & 0xF) - (value & 0xF)) < 0;
        this.carryFlag = result < 0;
        
        this.a = result & 0xFF;
        return cycles;
    },
    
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
    },
    
    AND_A(value, cycles = 1) {
        this.a &= value;
        
        this.zeroFlag = this.a === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = true;
        this.carryFlag = false;
        
        return cycles;
    },
    
    XOR_A(value, cycles = 1) {
        this.a ^= value;
        
        this.zeroFlag = this.a === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = false;
        
        return cycles;
    },
    
    OR_A(value, cycles = 1) {
        this.a |= value;
        
        this.zeroFlag = this.a === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = false;
        
        return cycles;
    },
    
    CP_A(value, cycles = 1) {
        const result = this.a - value;
        
        this.zeroFlag = (result & 0xFF) === 0;
        this.subtractFlag = true;
        this.halfCarryFlag = ((this.a & 0xF) - (value & 0xF)) < 0;
        this.carryFlag = result < 0;
        
        return cycles;
    },
    
    INC_8(value) {
        const result = (value + 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = (value & 0xF) === 0xF;
        
        return result;
    },
    
    DEC_8(value) {
        const result = (value - 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = true;
        this.halfCarryFlag = (value & 0xF) === 0;
        
        return result;
    },
    
    // 16-bit arithmetic
    ADD_HL(value) {
        const oldHL = this.hl;
        const result = oldHL + value;
        
        this.subtractFlag = false;
        this.halfCarryFlag = ((oldHL & 0xFFF) + (value & 0xFFF)) > 0xFFF;
        this.carryFlag = result > 0xFFFF;
        
        this.hl = result & 0xFFFF;
        return 2;
    },
    
    // CB-prefixed bit operations
    RLC(value) {
        const bit7 = (value & 0x80) >> 7;
        const result = ((value << 1) | bit7) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit7 !== 0;
        
        return result;
    },
    
    RRC(value) {
        const bit0 = value & 0x1;
        const result = ((value >> 1) | (bit0 << 7)) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    },
    
    RL(value) {
        const bit7 = (value & 0x80) >> 7;
        const result = ((value << 1) | (this.carryFlag ? 1 : 0)) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit7 !== 0;
        
        return result;
    },
    
    RR(value) {
        const bit0 = value & 0x1;
        const result = ((value >> 1) | (this.carryFlag ? 0x80 : 0)) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    },
    
    SLA(value) {
        const bit7 = (value & 0x80) >> 7;
        const result = (value << 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit7 !== 0;
        
        return result;
    },
    
    SRA(value) {
        const bit0 = value & 0x1;
        const bit7 = value & 0x80;
        const result = ((value >> 1) | bit7) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    },
    
    SWAP(value) {
        const result = ((value & 0xF) << 4) | ((value & 0xF0) >> 4);
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = false;
        
        return result;
    },
    
    SRL(value) {
        const bit0 = value & 0x1;
        const result = (value >> 1) & 0xFF;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = false;
        this.carryFlag = bit0 !== 0;
        
        return result;
    },
    
    BIT(bit, value) {
        const result = (value >> bit) & 1;
        
        this.zeroFlag = result === 0;
        this.subtractFlag = false;
        this.halfCarryFlag = true;
        // Carry flag not affected
    }
};

