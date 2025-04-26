import { signedByte } from '../utils.js';

// Control flow operations for the CPU
export const ControlOperations = {
    JP_cc(condition) {
        const addr = this.fetchWord();
        if (condition) {
            this.pc = addr;
            return 4; // Condition met: 4 cycles
        }
        return 3; // Condition not met: 3 cycles
    },
    
    JR_cc(condition) {
        const offset = signedByte(this.fetchByte());
        if (condition) {
            this.pc = (this.pc + offset) & 0xFFFF;
            return 3; // Condition met: 3 cycles
        }
        return 2; // Condition not met: 2 cycles
    },
    
    CALL_cc(condition) {
        const addr = this.fetchWord();
        if (condition) {
            this.pushWord(this.pc);
            this.pc = addr;
            return 6; // Condition met: 6 cycles
        }
        return 3; // Condition not met: 3 cycles
    },
    
    RET_cc(condition) {
        if (condition) {
            this.pc = this.popWord();
            return 5; // Condition met: 5 cycles
        }
        return 2; // Condition not met: 2 cycles
    },
    
    RST(addr) {
        this.pushWord(this.pc);
        this.pc = addr;
        return 4;
    }
};

