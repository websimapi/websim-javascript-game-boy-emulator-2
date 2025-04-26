import { CPU } from 'cpu';
import { MMU } from 'memory';
import { GPU } from 'gpu';
import { Cartridge } from 'cartridge';
import { Input } from 'input';
import { APU } from 'audio';
import { Timer } from 'timer';
import { logger, formatHexDump, toHex2, toHex4 } from 'utils';

class GameBoyEmulator {
    constructor() {
        this.canvas = document.getElementById('gameboy-screen');
        this.ctx = this.canvas.getContext('2d');
        
        // Initialize components
        this.mmu = new MMU();
        this.cartridge = new Cartridge(this.mmu);
        this.gpu = new GPU(this.mmu, this.ctx);
        this.input = new Input(this.mmu);
        this.apu = new APU(this.mmu);
        this.timer = new Timer(this.mmu);
        this.cpu = new CPU(this.mmu);
        
        // Link components with each other
        this.setupInterconnections();
        
        // Emulator state
        this.isRunning = false;
        this.isPaused = false;
        this.frameID = null;
        this.debugMode = false;
        this.lastFrameTime = 0;
        this.frameCount = 0;
        this.fps = 0;
        
        // Error state
        this.lastError = null;
        
        // UI elements
        this.setupUI();
        
        // Draw initial green screen
        this.ctx.fillStyle = '#9bbc0f';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Show "No ROM Loaded" overlay
        document.getElementById('screen-overlay').classList.add('show');
        
        // Log initialization
        logger.log('GameBoy emulator initialized');
        this.updateDebugStatus('Emulator initialized. Ready to load ROM.');
    }
    
    setupInterconnections() {
        try {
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
                this.calculateFPS();
            };
            
            this.gpu.onStat = () => this.cpu.requestInterrupt(1); // STAT interrupt
            this.timer.onTimerOverflow = () => this.cpu.requestInterrupt(2); // Timer interrupt
            this.input.onButtonPress = () => this.cpu.requestInterrupt(4); // Joypad interrupt
            
            // Initialize GPU components now that MMU is connected
            this.gpu.initializeComponents();
            
            logger.log('Components interconnected successfully');
        } catch (error) {
            logger.error('Failed to setup component interconnections:', error);
            this.lastError = error;
            this.showErrorInUI(`Setup failed: ${error.message}`);
        }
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
            
            // Update debug info immediately if shown
            if (this.debugMode) {
                this.drawDebugInfo();
                this.updateMemoryDump();
            }
        });
        
        // Show debug panel by default for troubleshooting
        this.debugMode = true;
        document.getElementById('debug-panel').classList.add('show');
        document.getElementById('toggle-debug').textContent = 'Hide Debug Info';
    }
    
    async loadROM(file) {
        // Clear previous error
        logger.clearErrorUI();
        
        // Hide "No ROM Loaded" overlay
        document.getElementById('screen-overlay').classList.remove('show');
        
        // Show loading indicator
        const loadingIndicator = document.getElementById('loading-indicator');
        loadingIndicator.style.display = 'block';
        
        // Update debug status
        this.updateDebugStatus(`Loading ROM: ${file.name}...`);
        
        try {
            logger.log(`Attempting to load ROM: ${file.name} (${file.size} bytes)`);
            
            // Validate file is a .gb file
            if (!file.name.toLowerCase().endsWith('.gb') && !file.name.toLowerCase().endsWith('.gbc')) {
                throw new Error('Invalid file type. Only .gb and .gbc files are supported.');
            }
            
            // Load the ROM data
            const romData = await this.cartridge.loadFromFile(file);
            
            if (!romData || romData.length === 0) {
                throw new Error('Failed to load ROM data - empty or invalid file');
            }
            
            logger.log(`ROM data loaded successfully, size: ${romData.length} bytes`);
            
            // Reset emulator
            this.reset();
            
            // Ensure GPU has built its tile cache
            try {
                this.gpu.buildTileCache();
                logger.log('Tile cache built successfully');
            } catch (err) {
                logger.error('Failed to build tile cache:', err);
                throw new Error(`Tile cache build failed: ${err.message}`);
            }
            
            // Enable control buttons
            document.getElementById('pause-resume').disabled = false;
            document.getElementById('reset').disabled = false;
            
            // Log ROM information
            logger.log(`ROM loaded: ${file.name}`);
            logger.log(`ROM type: ${this.cartridge.getROMTypeName()}`);
            logger.log(`ROM size: ${(romData.byteLength / 1024).toFixed(1)}KB`);
            
            // Display ROM information in debug panel
            this.displayROMInfo();
            
            // Hide loading indicator
            loadingIndicator.style.display = 'none';
            
            // Update debug status
            this.updateDebugStatus(`ROM "${file.name}" loaded successfully. Emulation running.`);
            
            // Force clear the screen before starting
            this.gpu.clearFramebuffer();
            
            // Start emulation
            this.start();
            
            // Force show debug info
            if (!this.debugMode) {
                this.debugMode = true;
                document.getElementById('debug-panel').classList.add('show');
                document.getElementById('toggle-debug').textContent = 'Hide Debug Info';
                this.drawDebugInfo();
            }
        } catch (error) {
            // Hide loading indicator
            loadingIndicator.style.display = 'none';
            
            // Show "No ROM Loaded" overlay again
            document.getElementById('screen-overlay').classList.add('show');
            
            // Log and display error
            logger.error('Failed to load ROM:', error);
            this.lastError = error;
            
            // Update debug status
            this.updateDebugStatus(`Error loading ROM: ${error.message}`);
            this.showErrorInUI(`ROM load failed: ${error.message}`);
            
            // Show alert
            alert(`Failed to load ROM: ${error.message}`);
        }
    }
    
    showErrorInUI(message) {
        const errorElement = document.getElementById('debug-error');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
            
            // Force show debug panel to make error visible
            document.getElementById('debug-panel').classList.add('show');
            document.getElementById('toggle-debug').textContent = 'Hide Debug Info';
            this.debugMode = true;
        }
    }
    
    displayROMInfo() {
        const infoElement = document.getElementById('debug-rom-info');
        if (!infoElement || !this.cartridge.isLoaded()) return;
        
        // Get ROM information
        const romInfo = this.cartridge.getROMInfo();
        
        // Create HTML for ROM info display
        let html = `
            <div><strong>Title:</strong> ${romInfo.title}</div>
            <div><strong>Type:</strong> ${romInfo.type} (${toHex2(romInfo.mbcType)})</div>
            <div><strong>ROM Size:</strong> ${romInfo.romSize} KB (${romInfo.romBanks} banks)</div>
            <div><strong>RAM Size:</strong> ${romInfo.ramSize} KB (${romInfo.ramBanks} banks)</div>
            <div><strong>Region:</strong> ${romInfo.region}</div>
            <div><strong>Version:</strong> ${romInfo.version}</div>
            <div><strong>CGB Flag:</strong> ${romInfo.cgbFlag}</div>
            <div><strong>SGB Flag:</strong> ${romInfo.sgbFlag}</div>
            <div><strong>Current ROM Bank:</strong> <span id="current-rom-bank">${this.cartridge.romBank}</span></div>
            <div><strong>Current RAM Bank:</strong> <span id="current-ram-bank">${this.cartridge.ramBank}</span></div>
            <div><strong>RAM Enabled:</strong> ${this.cartridge.ramEnabled ? 'Yes' : 'No'}</div>
            <div><strong>MBC Implementation:</strong> ${this.cartridge.getMBCImplementation()}</div>
        `;
        
        infoElement.innerHTML = html;
    }
    
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.isPaused = false;
        document.getElementById('pause-resume').textContent = 'Pause';
        
        logger.log('Starting emulation');
        
        // Start the emulation loop
        this.lastFrameTime = performance.now();
        this.frameCount = 0;
        this.runFrame();
    }
    
    runFrame() {
        try {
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
            
            // Forcibly render the frame to ensure display updates
            this.gpu.renderFrame();
            
            // Debug framebuffer
            this.checkFramebufferContent();
            
            // Update ROM bank information if in debug mode
            if (this.debugMode) {
                const romBankElement = document.getElementById('current-rom-bank');
                const ramBankElement = document.getElementById('current-ram-bank');
                
                if (romBankElement) romBankElement.textContent = this.cartridge.romBank;
                if (ramBankElement) ramBankElement.textContent = this.cartridge.ramBank;
            }
            
            // Schedule next frame if still running
            if (this.isRunning && !this.isPaused) {
                this.frameID = requestAnimationFrame(() => this.runFrame());
            }
        } catch (error) {
            this.handleRuntimeError(error);
        }
    }
    
    // New method to check framebuffer content
    checkFramebufferContent() {
        if (!this.gpu || !this.gpu.framebuffer) return;
        
        let nonDefaultPixels = 0;
        let totalPixels = this.gpu.WIDTH * this.gpu.HEIGHT;
        
        // Check some sample pixels from the framebuffer
        for (let i = 0; i < totalPixels; i += 100) {
            const idx = i * 4;
            // Check if this pixel has been modified (not the default color)
            if (this.gpu.framebuffer[idx] !== 155 || 
                this.gpu.framebuffer[idx+1] !== 188 || 
                this.gpu.framebuffer[idx+2] !== 15) {
                nonDefaultPixels++;
            }
        }
        
        // If we've rendered several frames and still see default color everywhere, log a warning
        if (nonDefaultPixels === 0 && this.frameCount > 10) {
            logger.log('WARNING: Framebuffer appears to be empty - no graphics rendering detected');
            
            // Dump some debug info about GPU state
            const gpuState = this.gpu.getDebugState();
            logger.log(`GPU Mode: ${gpuState.mode}, LCD Enabled: ${gpuState.lcdEnabled}, Components Init: ${gpuState.componentsInitialized}`);
            
            // Check if LCDC has display enabled
            if ((gpuState.lcdControl & 0x80) === 0) {
                logger.log('LCD display is disabled in LCDC register - nothing will render');
            }
        }
    }
    
    handleRuntimeError(error) {
        logger.error('Runtime error in emulation:', error);
        this.lastError = error;
        
        // Pause emulation
        this.pause();
        
        // Update status
        this.updateDebugStatus(`Emulation stopped due to error: ${error.message}`);
        this.showErrorInUI(`Runtime error: ${error.message}`);
        
        // Force show debug panel
        this.debugMode = true;
        document.getElementById('debug-panel').classList.add('show');
        document.getElementById('toggle-debug').textContent = 'Hide Debug Info';
        
        // Update debug info
        this.drawDebugInfo();
        this.updateMemoryDump();
        
        // Display stack trace if available
        if (error.stack) {
            logger.log('Error stack trace:', error.stack);
        }
    }
    
    calculateFPS() {
        this.frameCount++;
        const now = performance.now();
        const elapsed = now - this.lastFrameTime;
        
        // Update FPS every second
        if (elapsed >= 1000) {
            this.fps = Math.round((this.frameCount * 1000) / elapsed);
            this.lastFrameTime = now;
            this.frameCount = 0;
            
            // Log FPS
            logger.log(`Current FPS: ${this.fps}`);
        }
    }
    
    pause() {
        if (this.frameID) {
            cancelAnimationFrame(this.frameID);
            this.frameID = null;
        }
        this.isPaused = true;
        document.getElementById('pause-resume').textContent = 'Resume';
        logger.log('Emulation paused');
        this.updateDebugStatus('Emulation paused.');
    }
    
    resume() {
        this.isPaused = false;
        document.getElementById('pause-resume').textContent = 'Pause';
        logger.log('Emulation resumed');
        this.updateDebugStatus('Emulation running.');
        this.runFrame();
    }
    
    reset() {
        logger.log('Resetting emulator');
        
        // Stop current emulation
        if (this.frameID) {
            cancelAnimationFrame(this.frameID);
            this.frameID = null;
        }
        
        // Reset all components
        try {
            this.mmu.reset();
            this.cpu.reset();
            this.timer.reset();
            this.apu.reset();
            this.gpu.reset();
            this.input.reset();
            
            // Reload cartridge if available
            if (this.cartridge.isLoaded()) {
                this.cartridge.reload();
                
                // Build tile cache after cartridge is loaded
                this.gpu.buildTileCache();
                
                logger.log('Cartridge reloaded');
                
                // Hide "No ROM Loaded" overlay
                document.getElementById('screen-overlay').classList.remove('show');
            } else {
                // Show "No ROM Loaded" overlay
                document.getElementById('screen-overlay').classList.add('show');
            }
            
            // Clear screen
            this.ctx.fillStyle = '#9bbc0f';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            // Update UI
            if (this.cartridge.isLoaded()) {
                this.isRunning = false;
                this.isPaused = false;
                document.getElementById('pause-resume').textContent = 'Pause';
                this.updateDebugStatus('Emulator reset. Running ROM from start.');
                this.start();
            } else {
                this.updateDebugStatus('Emulator reset. No ROM loaded.');
            }
            
            // Update debug info if panel is shown
            if (this.debugMode) {
                this.drawDebugInfo();
                this.updateMemoryDump();
            }
        } catch (error) {
            logger.error('Error during reset:', error);
            this.lastError = error;
            this.updateDebugStatus(`Error during reset: ${error.message}`);
            this.showErrorInUI(`Reset failed: ${error.message}`);
        }
    }
    
    drawDebugInfo() {
        if (!this.debugMode) return;
        
        const debugElement = document.getElementById('debug-registers');
        if (!debugElement) return;
        
        try {
            const cpuState = this.cpu.getState();
            const flags = cpuState.flags;
            const interruptFlags = this.mmu.read(0xFF0F);
            const interruptEnable = this.mmu.read(0xFFFF);
            const lcdControl = this.mmu.read(0xFF40);
            const lcdStatus = this.mmu.read(0xFF41);
            
            // Get GPU debug state
            const gpuState = this.gpu.getDebugState();
            
            // Read next instruction for debugging
            const nextOpcode = this.mmu.read(cpuState.pc);
            const nextOpcode2 = this.mmu.read(cpuState.pc + 1);
            
            let html = `
                <div><strong>PC:</strong> 0x${toHex4(cpuState.pc)} (Bank: ${this.cartridge.romBank})</div>
                <div><strong>Next Instruction:</strong> 0x${toHex2(nextOpcode)}${nextOpcode === 0xCB ? ' 0x' + toHex2(nextOpcode2) : ''}</div>
                <div><strong>SP:</strong> 0x${toHex4(cpuState.sp)}</div>
                <div><strong>A:</strong> 0x${toHex2(cpuState.a)}</div>
                <div><strong>F:</strong> 0x${toHex2(cpuState.f)} [Z:${flags.z ? 1 : 0} N:${flags.n ? 1 : 0} H:${flags.h ? 1 : 0} C:${flags.c ? 1 : 0}]</div>
                <div><strong>B:</strong> 0x${toHex2(cpuState.b)}</div>
                <div><strong>C:</strong> 0x${toHex2(cpuState.c)}</div>
                <div><strong>D:</strong> 0x${toHex2(cpuState.d)}</div>
                <div><strong>E:</strong> 0x${toHex2(cpuState.e)}</div>
                <div><strong>H:</strong> 0x${toHex2(cpuState.h)}</div>
                <div><strong>L:</strong> 0x${toHex2(cpuState.l)}</div>
                <div><strong>AF:</strong> 0x${toHex4(cpuState.a << 8 | cpuState.f)}</div>
                <div><strong>BC:</strong> 0x${toHex4(cpuState.b << 8 | cpuState.c)}</div>
                <div><strong>DE:</strong> 0x${toHex4(cpuState.d << 8 | cpuState.e)}</div>
                <div><strong>HL:</strong> 0x${toHex4(cpuState.h << 8 | cpuState.l)}</div>
                <div><strong>IME:</strong> ${cpuState.ime ? 'Enabled' : 'Disabled'}</div>
                <div><strong>Halted:</strong> ${cpuState.halted ? 'Yes' : 'No'}</div>
                <div><strong>IE:</strong> 0x${toHex2(interruptEnable)} [${interruptEnable.toString(2).padStart(8, '0')}]</div>
                <div><strong>IF:</strong> 0x${toHex2(interruptFlags)} [${interruptFlags.toString(2).padStart(8, '0')}]</div>
                <div><strong>Cycles:</strong> ${cpuState.cycles}</div>
                <div><strong>FPS:</strong> ${this.fps}</div>
                <hr/>
                <div><strong>GPU Mode:</strong> ${gpuState.mode}</div>
                <div><strong>Scanline:</strong> ${gpuState.scanline}</div>
                <div><strong>LCD Enabled:</strong> ${gpuState.lcdEnabled ? 'Yes' : 'No'}</div>
                <div><strong>LCDC:</strong> 0x${toHex2(gpuState.lcdControl)} [${gpuState.lcdControl.toString(2).padStart(8, '0')}]</div>
                <div><strong>STAT:</strong> 0x${toHex2(gpuState.lcdStatus)} [${gpuState.lcdStatus.toString(2).padStart(8, '0')}]</div>
                <div><strong>SCY/SCX:</strong> ${gpuState.scrollY}/${gpuState.scrollX}</div>
                <div><strong>WY/WX:</strong> ${gpuState.windowY}/${gpuState.windowX}</div>
                <div><strong>Components Init:</strong> ${gpuState.componentsInitialized ? 'Yes' : 'No'}</div>
                <div><strong>BGP:</strong> 0x${toHex2(gpuState.bgPalette)}</div>
                <div><strong>OBP0/OBP1:</strong> 0x${toHex2(gpuState.obp0)}/0x${toHex2(gpuState.obp1)}</div>
                <div><strong>LCDC Details:</strong> 
                    BG: ${(gpuState.lcdControl & 0x01) ? 'On' : 'Off'}, 
                    OBJ: ${(gpuState.lcdControl & 0x02) ? 'On' : 'Off'}, 
                    OBJ Size: ${(gpuState.lcdControl & 0x04) ? '8x16' : '8x8'},
                    BG Tile Map: ${(gpuState.lcdControl & 0x08) ? '0x9C00' : '0x9800'},
                    Tile Data: ${(gpuState.lcdControl & 0x10) ? '0x8000' : '0x8800'},
                    Window: ${(gpuState.lcdControl & 0x20) ? 'On' : 'Off'},
                    Window Tile Map: ${(gpuState.lcdControl & 0x40) ? '0x9C00' : '0x9800'}
                </div>
            `;
            
            debugElement.innerHTML = html;
            
            // Update memory dump periodically (once per frame is enough)
            this.updateMemoryDump();
        } catch (error) {
            logger.error('Error updating debug info:', error);
            debugElement.innerHTML = `<div class="error">Error updating debug info: ${error.message}</div>`;
        }
    }
    
    updateMemoryDump() {
        const memoryElement = document.getElementById('debug-memory');
        if (!memoryElement) return;
        
        try {
            // Get bytes near the PC for memory dump
            const pc = this.cpu.getState().pc;
            const startAddr = Math.max(0, pc - 0x40); // Show some context before PC
            
            // Try to read memory and format as hex dump
            const memoryDump = this.mmu.dumpMemory(startAddr, 0x100);
            memoryElement.textContent = memoryDump;
            
            // Highlight PC line if possible (future enhancement)
        } catch (error) {
            logger.error('Error updating memory dump:', error);
            memoryElement.textContent = `Error reading memory: ${error.message}`;
        }
    }
    
    updateDebugStatus(message) {
        const statusElement = document.getElementById('debug-status');
        if (statusElement) {
            statusElement.textContent = message;
        }
        logger.log(`Status: ${message}`);
    }
}

// Initialize emulator when page loads
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Show debugging tools by default
        const debugPanel = document.getElementById('debug-panel');
        if (debugPanel) {
            debugPanel.classList.add('show');
        }
        
        window.emulator = new GameBoyEmulator();
        logger.log('Emulator initialized in window.emulator');
    } catch (error) {
        logger.error('Failed to initialize emulator:', error);
        alert(`Failed to initialize emulator: ${error.message}`);
        
        // Show detailed error in debug panel if possible
        const errorElement = document.getElementById('debug-error');
        if (errorElement) {
            errorElement.textContent = `Initialization error: ${error.message}`;
            errorElement.classList.add('show');
            
            const debugPanel = document.getElementById('debug-panel');
            if (debugPanel) {
                debugPanel.classList.add('show');
            }
        }
    }
});