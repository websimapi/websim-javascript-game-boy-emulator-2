import { logger } from 'utils';

export class Timer {
    constructor(mmu) {
        this.mmu = mmu;
        
        // Timer state
        this.dividerRegister = 0;
        this.dividerCycles = 0;
        
        // Callbacks
        this.onTimerOverflow = null;
        
        // Initialize
        this.reset();
    }
    
    reset() {
        this.dividerRegister = 0;
        this.dividerCycles = 0;
    }
    
    // Reset the divider register
    resetDivider() {
        this.dividerRegister = 0;
        this.dividerCycles = 0;
    }
    
    // Update timer frequency based on TAC register
    updateTimerFrequency() {
        // Timer frequency is controlled by bits 0-1 of TAC
        // 00: 4096 Hz (CPU clock / 1024)
        // 01: 262144 Hz (CPU clock / 16)
        // 10: 65536 Hz (CPU clock / 64)
        // 11: 16384 Hz (CPU clock / 256)
    }
    
    // Step the timer by a number of cycles
    step(cycles) {
        // Update DIV register (increments at 16384Hz, or 256 CPU cycles)
        this.updateDivider(cycles);
        
        // Check if timer is enabled
        const tac = this.mmu.read(0xFF07);
        if ((tac & 0x04) === 0) {
            // Timer is disabled
            return;
        }
        
        // Determine timer frequency
        const freqBits = tac & 0x03;
        let timerFreq;
        
        switch (freqBits) {
            case 0: timerFreq = 1024; break; // 4096 Hz
            case 1: timerFreq = 16; break;   // 262144 Hz
            case 2: timerFreq = 64; break;   // 65536 Hz
            case 3: timerFreq = 256; break;  // 16384 Hz
        }
        
        // Increment TIMA at specified frequency
        let tima = this.mmu.read(0xFF05);
        
        // Calculate how many times to increment TIMA
        const timaIncrements = Math.floor(cycles / timerFreq);
        const newTima = tima + timaIncrements;
        
        if (timaIncrements > 0) {
            // Check for TIMA overflow
            if (newTima > 0xFF) {
                // TIMA overflowed
                // Reset TIMA to the value in TMA
                const tma = this.mmu.read(0xFF06);
                this.mmu.write(0xFF05, (newTima & 0xFF) + tma);
                
                // Request timer interrupt
                if (this.onTimerOverflow) {
                    this.onTimerOverflow();
                }
            } else {
                // Update TIMA normally
                this.mmu.write(0xFF05, newTima & 0xFF);
            }
        }
    }
    
    // Update the divider register
    updateDivider(cycles) {
        // DIV increments at 16384Hz (CPU clock / 256)
        this.dividerCycles += cycles;
        
        const divIncrements = Math.floor(this.dividerCycles / 256);
        if (divIncrements > 0) {
            this.dividerCycles %= 256;
            
            this.dividerRegister = (this.dividerRegister + divIncrements) & 0xFF;
            this.mmu.write(0xFF04, this.dividerRegister);
        }
    }
}

