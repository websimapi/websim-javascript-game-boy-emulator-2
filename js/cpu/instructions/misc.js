// Miscellaneous instructions
export const miscInstructions = {
    // NOP (0x00)
    '00': function() { return 1; },

    // STOP (0x10)
    '10': function() {
        // Fetch and discard next byte (typically 0x00)
        this.fetchByte();
        this.stopped = true;
        return 1;
    },

    // HALT (0x76)
    '76': function() {
        this.halted = true;
        return 1;
    },

    // DI (0xF3)
    'F3': function() {
        this.ime = false;
        this.pendingIME = false;
        return 1;
    },

    // EI (0xFB)
    'FB': function() {
        // EI enables interrupts after the next instruction
        this.pendingIME = true;
        return 1;
    },

    // Unused opcodes
    'D3': null, // (Unused)
    'DB': null, // (Unused)
    'DD': null, // (Unused)
    'E3': null, // (Unused)
    'E4': null, // (Unused)
    'EB': null, // (Unused)
    'EC': null, // (Unused)
    'ED': null, // (Unused)
    'F4': null, // (Unused)
    'FC': null, // (Unused)
    'FD': null, // (Unused)
};