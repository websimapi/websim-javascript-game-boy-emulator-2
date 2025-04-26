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

// Format a byte array as a multiline hex dump string
export function formatHexDump(data, offset = 0, length = 0x100, bytesPerLine = 16) {
    let result = '';
    const end = Math.min(offset + length, data.length);
    
    for (let i = offset; i < end; i += bytesPerLine) {
        let line = toHex4(i) + ': ';
        
        for (let j = 0; j < bytesPerLine; j++) {
            if (i + j < end) {
                line += toHex2(data[i + j]) + ' ';
            } else {
                line += '   ';
            }
            
            if (j === 7) {
                line += ' '; // Extra space in the middle
            }
        }
        
        line += ' |';
        
        for (let j = 0; j < bytesPerLine; j++) {
            if (i + j < end) {
                const char = data[i + j];
                // Show printable ASCII characters, otherwise show a dot
                line += (char >= 0x20 && char <= 0x7E) ? String.fromCharCode(char) : '.';
            } else {
                line += ' ';
            }
        }
        
        line += '|';
        result += line + '\n';
    }
    
    return result;
}

// Helper function to dump framebuffer content for debugging
export function dumpFramebufferStats(framebuffer, width, height) {
    let nonZeroPixels = 0;
    let totalPixels = width * height;
    let colorCounts = {};
    
    for (let i = 0; i < totalPixels; i++) {
        const idx = i * 4;
        const r = framebuffer[idx];
        const g = framebuffer[idx + 1];
        const b = framebuffer[idx + 2];
        
        if (r !== 0 || g !== 0 || b !== 0) {
            nonZeroPixels++;
        }
        
        const colorKey = `${r},${g},${b}`;
        colorCounts[colorKey] = (colorCounts[colorKey] || 0) + 1;
    }
    
    let result = {
        totalPixels,
        nonZeroPixels,
        percentFilled: (nonZeroPixels / totalPixels) * 100,
        colorDistribution: colorCounts
    };
    
    return result;
}

// Debug logger with enhanced capabilities
export const logger = {
    debug: true, // Set to true for development
    logHistory: [],
    maxLogHistory: 500,
    
    log(...args) {
        if (this.debug) {
            console.log(`[INFO] ${new Date().toISOString()}:`, ...args);
            this.addToHistory('INFO', args);
        }
    },
    
    error(...args) {
        console.error(`[ERROR] ${new Date().toISOString()}:`, ...args);
        this.addToHistory('ERROR', args);
        
        // Also display in the UI if available
        this.updateErrorUI(args.join(' '));
    },
    
    warn(...args) {
        console.warn(`[WARN] ${new Date().toISOString()}:`, ...args);
        this.addToHistory('WARN', args);
    },
    
    addToHistory(level, args) {
        const message = args.map(arg => 
            typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ');
        
        this.logHistory.push({
            timestamp: new Date(),
            level,
            message
        });
        
        // Trim history if needed
        if (this.logHistory.length > this.maxLogHistory) {
            this.logHistory.shift();
        }
    },
    
    getLogHistory() {
        return this.logHistory;
    },
    
    updateErrorUI(message) {
        // Update error display in the UI if element exists
        const errorElement = document.getElementById('debug-error');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
        }
    },
    
    clearErrorUI() {
        // Clear error display in the UI
        const errorElement = document.getElementById('debug-error');
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.classList.remove('show');
        }
    },
    
    // Add a method to dump the last N log entries
    dumpRecentLogs(count = 50) {
        const logs = this.logHistory.slice(-count);
        return logs.map(log => 
            `[${log.timestamp.toISOString()}] [${log.level}] ${log.message}`
        ).join('\n');
    }
};