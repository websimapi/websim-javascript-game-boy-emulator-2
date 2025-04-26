// Utility functions for the GB emulator

// Convert byte to signed byte (-128 to 127)
export function signedByte(byte) {
    return byte > 127 ? byte - 256 : byte;
}

// Get bit at specified position
export function getBit(value, bitPosition) {
    return (value >> bitPosition) & 1;
}

// Set bit at specified position
export function setBit(value, bitPosition) {
    return value | (1 << bitPosition);
}

// Reset bit at specified position
export function resetBit(value, bitPosition) {
    return value & ~(1 << bitPosition);
}

// Check if bit at specified position is set
export function testBit(value, bitPosition) {
    return ((value >> bitPosition) & 1) !== 0;
}

// Swap high and low nibbles of a byte
export function swapNibbles(byte) {
    return ((byte & 0x0F) << 4) | ((byte & 0xF0) >> 4);
}

// Convert two bytes to a 16-bit value (little endian)
export function bytesToWord(lowByte, highByte) {
    return (highByte << 8) | lowByte;
}

// Convert a 16-bit value to low and high bytes
export function wordToBytes(word) {
    return {
        low: word & 0xFF,
        high: (word >> 8) & 0xFF
    };
}

// Format a number as a 2-digit hex string
export function toHex2(num) {
    return num.toString(16).padStart(2, '0').toUpperCase();
}

// Format a number as a 4-digit hex string
export function toHex4(num) {
    return num.toString(16).padStart(4, '0').toUpperCase();
}

// Debug logger
export const logger = {
    debug: false,
    log(...args) {
        if (this.debug) {
            console.log(...args);
        }
    },
    error(...args) {
        console.error(...args);
    },
    warn(...args) {
        console.warn(...args);
    }
};

