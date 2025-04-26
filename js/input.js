import { logger } from 'utils';

export class Input {
    constructor(mmu) {
        this.mmu = mmu;
        
        // Joypad state
        this.buttonKeys = 0xFF; // Default to all unpressed (1)
        this.directionKeys = 0xFF; // Default to all unpressed (1)
        
        // Joypad register (0xFF00) state
        this.joypadRegister = 0xFF;
        
        // Interrupt callback
        this.onButtonPress = null;
        
        // Set up key event listeners
        this.setupKeyHandlers();
    }
    
    reset() {
        this.buttonKeys = 0xFF;
        this.directionKeys = 0xFF;
        this.joypadRegister = 0xFF;
    }
    
    setupKeyHandlers() {
        document.addEventListener('keydown', (e) => {
            if (this.handleKeyDown(e.key)) {
                // Prevent default if it was a Game Boy control key
                e.preventDefault();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            if (this.handleKeyUp(e.key)) {
                // Prevent default if it was a Game Boy control key
                e.preventDefault();
            }
        });
    }
    
    handleKeyDown(key) {
        let buttonPressed = true;
        let oldButtonKeys = this.buttonKeys;
        let oldDirectionKeys = this.directionKeys;
        
        switch (key.toLowerCase()) {
            // Direction keys
            case 'arrowup':
                this.directionKeys &= ~0x04; // Up
                break;
            case 'arrowdown':
                this.directionKeys &= ~0x08; // Down
                break;
            case 'arrowleft':
                this.directionKeys &= ~0x02; // Left
                break;
            case 'arrowright':
                this.directionKeys &= ~0x01; // Right
                break;
                
            // Button keys
            case 'z':
                this.buttonKeys &= ~0x02; // B
                break;
            case 'x':
                this.buttonKeys &= ~0x01; // A
                break;
            case 'shift':
            case 'shiftleft':
            case 'shiftright':
                this.buttonKeys &= ~0x04; // Select
                break;
            case 'enter':
            case 'return':
                this.buttonKeys &= ~0x08; // Start
                break;
                
            default:
                buttonPressed = false;
        }
        
        // Check if any button was newly pressed
        if (buttonPressed && 
            ((this.buttonKeys !== oldButtonKeys) || (this.directionKeys !== oldDirectionKeys))) {
            // Signal button press to request interrupt
            if (this.onButtonPress) {
                this.onButtonPress();
            }
        }
        
        return buttonPressed;
    }
    
    handleKeyUp(key) {
        let buttonReleased = true;
        
        switch (key.toLowerCase()) {
            // Direction keys
            case 'arrowup':
                this.directionKeys |= 0x04; // Up
                break;
            case 'arrowdown':
                this.directionKeys |= 0x08; // Down
                break;
            case 'arrowleft':
                this.directionKeys |= 0x02; // Left
                break;
            case 'arrowright':
                this.directionKeys |= 0x01; // Right
                break;
                
            // Button keys
            case 'z':
                this.buttonKeys |= 0x02; // B
                break;
            case 'x':
                this.buttonKeys |= 0x01; // A
                break;
            case 'shift':
            case 'shiftleft':
            case 'shiftright':
                this.buttonKeys |= 0x04; // Select
                break;
            case 'enter':
            case 'return':
                this.buttonKeys |= 0x08; // Start
                break;
                
            default:
                buttonReleased = false;
        }
        
        return buttonReleased;
    }
    
    // Read joypad register
    readJoypadRegister() {
        let result = this.joypadRegister;
        
        // Check which keys should be returned
        if ((this.joypadRegister & 0x10) === 0) {
            // Direction keys
            result &= this.directionKeys;
        }
        
        if ((this.joypadRegister & 0x20) === 0) {
            // Button keys
            result &= this.buttonKeys;
        }
        
        return result;
    }
    
    // Write to joypad register
    writeJoypadRegister(value) {
        // Only bits 4-5 are writable
        this.joypadRegister = (value & 0x30) | (this.joypadRegister & 0xCF);
    }
}

