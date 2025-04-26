// Main CB instructions index file that combines all CB instruction groups
import { rotateInstructions } from './rotate.js';
import { shiftInstructions } from './shift.js';
import { bitInstructions } from './bit.js';
import { resetSetInstructions } from './reset_set.js';

// Create the full CB instruction array (256 entries)
export const cbInstructions = new Array(256).fill(null);

// Fill in the instructions from each group
Object.entries(rotateInstructions).forEach(([opcode, fn]) => {
    cbInstructions[parseInt(opcode, 16)] = fn;
});

Object.entries(shiftInstructions).forEach(([opcode, fn]) => {
    cbInstructions[parseInt(opcode, 16)] = fn;
});

Object.entries(bitInstructions).forEach(([opcode, fn]) => {
    cbInstructions[parseInt(opcode, 16)] = fn;
});

Object.entries(resetSetInstructions).forEach(([opcode, fn]) => {
    cbInstructions[parseInt(opcode, 16)] = fn;
});