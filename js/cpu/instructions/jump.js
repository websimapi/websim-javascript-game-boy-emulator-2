// Jump, call, and return instructions
import { signedByte } from '../../utils.js';

export const jumpInstructions = {
    // JR e (0x18)
    '18': function() {
        const offset = signedByte(this.fetchByte());
        this.pc = (this.pc + offset) & 0xFFFF;
        return 3;
    },

    // JR NZ,e (0x20)
    '20': function() { return this.JR_cc(!this.zeroFlag); },

    // JR Z,e (0x28)
    '28': function() { return this.JR_cc(this.zeroFlag); },

    // JR NC,e (0x30)
    '30': function() { return this.JR_cc(!this.carryFlag); },

    // JR C,e (0x38)
    '38': function() { return this.JR_cc(this.carryFlag); },

    // JP nn (0xC3)
    'C3': function() {
        this.pc = this.fetchWord();
        return 4;
    },

    // JP NZ,nn (0xC2)
    'C2': function() { return this.JP_cc(!this.zeroFlag); },

    // JP Z,nn (0xCA)
    'CA': function() { return this.JP_cc(this.zeroFlag); },

    // JP NC,nn (0xD2)
    'D2': function() { return this.JP_cc(!this.carryFlag); },

    // JP C,nn (0xDA)
    'DA': function() { return this.JP_cc(this.carryFlag); },

    // JP (HL) (0xE9)
    'E9': function() {
        this.pc = this.hl;
        return 1;
    },

    // CALL nn (0xCD)
    'CD': function() {
        const addr = this.fetchWord();
        this.pushWord(this.pc);
        this.pc = addr;
        return 6;
    },

    // CALL NZ,nn (0xC4)
    'C4': function() { return this.CALL_cc(!this.zeroFlag); },

    // CALL Z,nn (0xCC)
    'CC': function() { return this.CALL_cc(this.zeroFlag); },

    // CALL NC,nn (0xD4)
    'D4': function() { return this.CALL_cc(!this.carryFlag); },

    // CALL C,nn (0xDC)
    'DC': function() { return this.CALL_cc(this.carryFlag); },

    // RET (0xC9)
    'C9': function() {
        this.pc = this.popWord();
        return 4;
    },

    // RET NZ (0xC0)
    'C0': function() { return this.RET_cc(!this.zeroFlag); },

    // RET Z (0xC8)
    'C8': function() { return this.RET_cc(this.zeroFlag); },

    // RET NC (0xD0)
    'D0': function() { return this.RET_cc(!this.carryFlag); },

    // RET C (0xD8)
    'D8': function() { return this.RET_cc(this.carryFlag); },

    // RETI (0xD9)
    'D9': function() {
        this.pc = this.popWord();
        this.ime = true;
        return 4;
    },

    // RST vectors
    'C7': function() { return this.RST(0x00); }, // RST 00h
    'CF': function() { return this.RST(0x08); }, // RST 08h
    'D7': function() { return this.RST(0x10); }, // RST 10h
    'DF': function() { return this.RST(0x18); }, // RST 18h
    'E7': function() { return this.RST(0x20); }, // RST 20h
    'EF': function() { return this.RST(0x28); }, // RST 28h
    'F7': function() { return this.RST(0x30); }, // RST 30h
    'FF': function() { return this.RST(0x38); }, // RST 38h
};