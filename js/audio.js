import { logger } from 'utils';

export class APU {
    constructor(mmu) {
        this.mmu = mmu;
        
        // Audio context
        this.audioCtx = null;
        
        // Audio nodes
        this.mainVolume = null;
        this.mainMixer = null;
        this.channel1 = null;
        this.channel2 = null;
        this.channel3 = null;
        this.channel4 = null;
        
        // Audio state
        this.enabled = false;
        this.frameSequencer = 0;
        this.frameSequencerClock = 0;
        
        // Channel states
        this.ch1 = { enabled: false, dac: false, sweep: {}, length: {}, volume: {}, frequency: 0 };
        this.ch2 = { enabled: false, dac: false, length: {}, volume: {}, frequency: 0 };
        this.ch3 = { enabled: false, dac: false, length: {}, volume: {}, frequency: 0, wave: new Uint8Array(32) };
        this.ch4 = { enabled: false, dac: false, length: {}, volume: {}, lfsr: {} };
        
        // WebAudio not available in some environments (e.g., when running in a Node.js environment or testing)
        this.audioAvailable = typeof window !== 'undefined' && typeof window.AudioContext !== 'undefined';
        
        // Initialize
        this.initAudio();
    }
    
    reset() {
        // Reset audio state
        this.enabled = false;
        this.frameSequencer = 0;
        this.frameSequencerClock = 0;
        
        // Reset channel states
        this.ch1 = { enabled: false, dac: false, sweep: {}, length: {}, volume: {}, frequency: 0 };
        this.ch2 = { enabled: false, dac: false, length: {}, volume: {}, frequency: 0 };
        this.ch3 = { enabled: false, dac: false, length: {}, volume: {}, frequency: 0, wave: new Uint8Array(32) };
        this.ch4 = { enabled: false, dac: false, length: {}, volume: {}, lfsr: {} };
        
        // Reset audio nodes if available
        if (this.audioAvailable && this.audioCtx) {
            // Reconnect audio nodes
            this.setupAudioNodes();
        }
    }
    
    initAudio() {
        if (!this.audioAvailable) {
            logger.warn('WebAudio not available, audio emulation will be disabled');
            return;
        }
        
        try {
            // Create audio context
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            
            // Set up audio nodes
            this.setupAudioNodes();
            
            logger.log('Audio system initialized');
        } catch (e) {
            logger.error('Failed to initialize audio system:', e);
            this.audioAvailable = false;
        }
    }
    
    setupAudioNodes() {
        if (!this.audioAvailable || !this.audioCtx) return;
        
        // Create main volume control
        this.mainVolume = this.audioCtx.createGain();
        this.mainVolume.gain.value = 0.25; // Set default volume
        this.mainVolume.connect(this.audioCtx.destination);
        
        // Create main mixer (for all channels)
        this.mainMixer = this.audioCtx.createGain();
        this.mainMixer.connect(this.mainVolume);
        
        // Create oscillators for each channel
        this.setupChannel1();
        this.setupChannel2();
        this.setupChannel3();
        this.setupChannel4();
    }
    
    setupChannel1() {
        if (!this.audioAvailable || !this.audioCtx) return;
        
        // Square wave with sweep
        this.channel1 = {
            oscillator: this.audioCtx.createOscillator(),
            gain: this.audioCtx.createGain(),
            panner: this.audioCtx.createStereoPanner()
        };
        
        this.channel1.oscillator.type = 'square';
        this.channel1.oscillator.frequency.value = 0;
        this.channel1.gain.gain.value = 0;
        this.channel1.panner.pan.value = -0.3; // Pan to left
        
        this.channel1.oscillator.connect(this.channel1.gain);
        this.channel1.gain.connect(this.channel1.panner);
        this.channel1.panner.connect(this.mainMixer);
        
        this.channel1.oscillator.start();
    }
    
    setupChannel2() {
        if (!this.audioAvailable || !this.audioCtx) return;
        
        // Square wave
        this.channel2 = {
            oscillator: this.audioCtx.createOscillator(),
            gain: this.audioCtx.createGain(),
            panner: this.audioCtx.createStereoPanner()
        };
        
        this.channel2.oscillator.type = 'square';
        this.channel2.oscillator.frequency.value = 0;
        this.channel2.gain.gain.value = 0;
        this.channel2.panner.pan.value = 0.3; // Pan to right
        
        this.channel2.oscillator.connect(this.channel2.gain);
        this.channel2.gain.connect(this.channel2.panner);
        this.channel2.panner.connect(this.mainMixer);
        
        this.channel2.oscillator.start();
    }
    
    setupChannel3() {
        if (!this.audioAvailable || !this.audioCtx) return;
        
        // Wave channel (custom waveform)
        this.channel3 = {
            oscillator: this.audioCtx.createOscillator(),
            gain: this.audioCtx.createGain(),
            panner: this.audioCtx.createStereoPanner()
        };
        
        // Create a default wave table (sine wave for now)
        const realCoef = new Float32Array([0, 1, 0, 0]);
        const imagCoef = new Float32Array([0, 0, 0, 0]);
        const wave = this.audioCtx.createPeriodicWave(realCoef, imagCoef);
        
        this.channel3.oscillator.setPeriodicWave(wave);
        this.channel3.oscillator.frequency.value = 0;
        this.channel3.gain.gain.value = 0;
        this.channel3.panner.pan.value = -0.3; // Pan to left
        
        this.channel3.oscillator.connect(this.channel3.gain);
        this.channel3.gain.connect(this.channel3.panner);
        this.channel3.panner.connect(this.mainMixer);
        
        this.channel3.oscillator.start();
    }
    
    setupChannel4() {
        if (!this.audioAvailable || !this.audioCtx) return;
        
        // Noise channel (white noise)
        this.channel4 = {
            noise: this.audioCtx.createBufferSource(),
            gain: this.audioCtx.createGain(),
            panner: this.audioCtx.createStereoPanner()
        };
        
        // Create a noise buffer
        const bufferSize = this.audioCtx.sampleRate * 2; // 2 seconds of noise
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        
        // Fill the buffer with white noise
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        this.channel4.noise.buffer = buffer;
        this.channel4.noise.loop = true;
        this.channel4.gain.gain.value = 0;
        this.channel4.panner.pan.value = 0.3; // Pan to right
        
        this.channel4.noise.connect(this.channel4.gain);
        this.channel4.gain.connect(this.channel4.panner);
        this.channel4.panner.connect(this.mainMixer);
        
        this.channel4.noise.start();
    }
    
    // Step the APU by a number of cycles
    step(cycles) {
        if (!this.enabled) return;
        
        // Update frame sequencer (512Hz clock)
        this.frameSequencerClock += cycles;
        if (this.frameSequencerClock >= 8192) { // 4.194304 MHz / 512 Hz = 8192 CPU cycles
            this.frameSequencerClock -= 8192;
            this.updateFrameSequencer();
        }
        
        // Update WebAudio nodes if necessary
        if (this.audioAvailable && this.audioCtx) {
            this.updateAudioNodes();
        }
    }
    
    // Update the frame sequencer
    updateFrameSequencer() {
        // The frame sequencer generates clocks for:
        // - Length counter (64Hz, steps 0, 2, 4, 6)
        // - Volume envelope (64Hz, steps 7)
        // - Sweep (128Hz, steps 2, 6)
        
        switch (this.frameSequencer) {
            case 0:
            case 4:
                // Length counter clocks for all channels
                this.clockLengthCounters();
                break;
                
            case 2:
            case 6:
                // Length counter clocks for all channels
                this.clockLengthCounters();
                // Sweep clock for channel 1
                this.clockSweep();
                break;
                
            case 7:
                // Volume envelope clocks for all channels
                this.clockVolumeEnvelopes();
                break;
        }
        
        // Increment frame sequencer
        this.frameSequencer = (this.frameSequencer + 1) & 7;
    }
    
    // Clock length counters for all channels
    clockLengthCounters() {
        // TODO: Implement length counters for each channel
    }
    
    // Clock sweep for channel 1
    clockSweep() {
        // TODO: Implement sweep for channel 1
    }
    
    // Clock volume envelopes for all channels
    clockVolumeEnvelopes() {
        // TODO: Implement volume envelopes for each channel
    }
    
    // Update WebAudio nodes based on current state
    updateAudioNodes() {
        if (!this.audioAvailable || !this.audioCtx) return;
        
        // Update channel frequencies and gains based on register values
        // TODO: Implement channel updates
    }
    
    // Handle writes to audio registers
    writeRegister(addr, value) {
        // TODO: Handle audio register writes
        
        // NR52 (0xFF26) - Sound on/off
        if (addr === 0xFF26) {
            // Bit 7 controls the entire sound system
            const newEnabled = (value & 0x80) !== 0;
            
            if (this.enabled && !newEnabled) {
                // Sound was disabled, reset all registers
                this.resetRegisters();
            }
            
            this.enabled = newEnabled;
        }
    }
    
    // Reset all audio registers when sound is disabled
    resetRegisters() {
        // Reset all sound registers
        for (let addr = 0xFF10; addr <= 0xFF25; addr++) {
            this.mmu.write(addr, 0);
        }
    }
}

