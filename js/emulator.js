import { CPU } from 'cpu';
import { MMU } from 'memory';
import { GPU } from 'gpu';
import { Cartridge } from 'cartridge';
import { Input } from 'input';
import { APU } from 'audio';
import { Timer } from 'timer';
import { logger } from 'utils';

class GameBoyEmulator {
    constructor() {
        this.canvas = document.getElementById('gameboy-screen');
        this.ctx = this.canvas.getContext('2d');
        
        // Initialize components with placeholder references
        this.mmu = new MMU();
        this.cartridge = new Cartridge(this.mmu);
        this.gpu = new GPU(this.mmu, this.ctx);
        this.input = new Input(this.mmu);
        this.apu = new APU(this.mmu);
        this.timer = new Timer(this.mmu);
        this.cpu = new CPU(this.mmu);
        
        // Link components with each other
        this.setupInterconnections();
        
        // Complete initialization after components are connected
        this.finalizeInitialization();
        
        // Emulator state
        this.isRunning = false;
        this.isPaused = false;
        this.frameID = null;
        this.debugMode = false;
        
        // UI elements
        this.setupUI();
    }
    
    setupInterconnections() {
        // Connect components to each other
        this.mmu.connectComponents({
            cpu: this.cpu,
            gpu: this.gpu,
            cartridge: this.cartridge,
            input: this.input,
            apu: this.apu,
            timer: this.timer
        });
        
        // Set up interrupt handling
        this.gpu.onVBlank = () => {
            this.cpu.requestInterrupt(0); // V-Blank interrupt
            this.drawDebugInfo();
        };
        
        this.gpu.onStat = () => this.cpu.requestInterrupt(1); // STAT interrupt
        this.timer.onTimerOverflow = () => this.cpu.requestInterrupt(2); // Timer interrupt
        this.input.onButtonPress = () => this.cpu.requestInterrupt(4); // Joypad interrupt
    }

    finalizeInitialization() {
        // Now that components are connected, we can safely initialize tile cache
        this.gpu.buildTileCache();
    }
    
    setupUI() {
        // ROM loading
        document.getElementById('load-rom').addEventListener('click', () => {
            document.getElementById('rom-input').click();
        });
        
        document.getElementById('rom-input').addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.loadROM(e.target.files[0]);
            }
        });
        
        // Controls
        document.getElementById('pause-resume').addEventListener('click', () => {
            if (this.isPaused) {
                this.resume();
            } else {
                this.pause();
            }
        });
        
        document.getElementById('reset').addEventListener('click', () => {
            this.reset();
        });
        
        document.getElementById('toggle-debug').addEventListener('click', () => {
            this.debugMode = !this.debugMode;
            document.getElementById('debug-panel').classList.toggle('show', this.debugMode);
            document.getElementById('toggle-debug').textContent = 
                this.debugMode ? 'Hide Debug Info' : 'Show Debug Info';
        });
    }
    
    async loadROM(file) {
        try {
            const romData = await this.cartridge.loadFromFile(file);
            this.reset();
            document.getElementById('pause-resume').disabled = false;
            document.getElementById('reset').disabled = false;
            logger.log(`ROM loaded: ${file.name}`);
            logger.log(`ROM type: ${this.cartridge.getROMTypeName()}`);
            logger.log(`ROM size: ${(romData.byteLength / 1024).toFixed(1)}KB`);
            
            // Start emulation
            this.start();
        } catch (error) {
            logger.error('Failed to load ROM:', error);
            alert(`Failed to load ROM: ${error.message}`);
        }
    }
    
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.isPaused = false;
        document.getElementById('pause-resume').textContent = 'Pause';
        
        // Start the emulation loop
        this.runFrame();
    }
    
    runFrame() {
        // Run enough cycles for one frame (~70224 cycles at 4.19MHz)
        const cyclesPerFrame = 70224;
        let cycles = 0;
        
        while (cycles < cyclesPerFrame) {
            const cpuCycles = this.cpu.step();
            cycles += cpuCycles;
            
            // Update GPU
            this.gpu.step(cpuCycles);
            
            // Update Timer
            this.timer.step(cpuCycles);
            
            // Update APU (audio)
            this.apu.step(cpuCycles);
        }
        
        // Schedule next frame if still running
        if (this.isRunning && !this.isPaused) {
            this.frameID = requestAnimationFrame(() => this.runFrame());
        }
    }
    
    pause() {
        if (this.frameID) {
            cancelAnimationFrame(this.frameID);
            this.frameID = null;
        }
        this.isPaused = true;
        document.getElementById('pause-resume').textContent = 'Resume';
    }
    
    resume() {
        this.isPaused = false;
        document.getElementById('pause-resume').textContent = 'Pause';
        this.runFrame();
    }
    
    reset() {
        // Stop current emulation
        if (this.frameID) {
            cancelAnimationFrame(this.frameID);
            this.frameID = null;
        }
        
        // Reset all components
        this.cpu.reset();
        this.mmu.reset();
        this.gpu.reset();
        this.timer.reset();
        this.apu.reset();
        
        // Reload cartridge if available
        if (this.cartridge.isLoaded()) {
            this.cartridge.reload();
        }
        
        // Clear screen
        this.ctx.fillStyle = '#9bbc0f';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Update UI
        if (this.cartridge.isLoaded()) {
            this.isRunning = false;
            this.isPaused = false;
            document.getElementById('pause-resume').textContent = 'Pause';
            this.start();
        }
    }
    
    drawDebugInfo() {
        if (!this.debugMode) return;
        
        const debugElement = document.getElementById('debug-registers');
        const cpuState = this.cpu.getState();
        const flags = cpuState.flags;
        
        let html = `
            <div>PC: ${cpuState.pc.toString(16).padStart(4, '0').toUpperCase()}</div>
            <div>SP: ${cpuState.sp.toString(16).padStart(4, '0').toUpperCase()}</div>
            <div>
                Registers:
                A: ${cpuState.a.toString(16).padStart(2, '0').toUpperCase()}
                B: ${cpuState.b.toString(16).padStart(2, '0').toUpperCase()}
                C: ${cpuState.c.toString(16).padStart(2, '0').toUpperCase()}
                D: ${cpuState.d.toString(16).padStart(2, '0').toUpperCase()}
                E: ${cpuState.e.toString(16).padStart(2, '0').toUpperCase()}
                H: ${cpuState.h.toString(16).padStart(2, '0').toUpperCase()}
                L: ${cpuState.l.toString(16).padStart(2, '0').toUpperCase()}
            </div>
            <div>
                Flags: Z:${flags.z ? 1 : 0} N:${flags.n ? 1 : 0} H:${flags.h ? 1 : 0} C:${flags.c ? 1 : 0}
            </div>
            <div>Total Cycles: ${this.cpu.cycles}</div>
            <div>IME: ${cpuState.ime ? 'Enabled' : 'Disabled'}</div>
            <div>IE: ${this.mmu.read(0xFFFF).toString(2).padStart(8, '0')}</div>
            <div>IF: ${this.mmu.read(0xFF0F).toString(2).padStart(8, '0')}</div>
        `;
        
        debugElement.innerHTML = html;
    }
}

// Initialize emulator when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.emulator = new GameBoyEmulator();
});