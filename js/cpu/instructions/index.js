// Main instructions index file that combines all instruction groups
import { loadInstructions } from './load.js';
import { arithmeticInstructions } from './arithmetic.js';
import { jumpInstructions } from './jump.js';
import { bitInstructions } from './bit.js';
import { miscInstructions } from './misc.js';

// Create the full instruction array (256 entries)
export const instructions = new Array(256).fill(null);

// Fill in the instructions from each group
Object.entries(loadInstructions).forEach(([opcode, fn]) => {
    instructions[parseInt(opcode, 16)] = fn;
});

Object.entries(arithmeticInstructions).forEach(([opcode, fn]) => {
    instructions[parseInt(opcode, 16)] = fn;
});

Object.entries(jumpInstructions).forEach(([opcode, fn]) => {
    instructions[parseInt(opcode, 16)] = fn;
});

Object.entries(bitInstructions).forEach(([opcode, fn]) => {
    instructions[parseInt(opcode, 16)] = fn;
});

Object.entries(miscInstructions).forEach(([opcode, fn]) => {
    instructions[parseInt(opcode, 16)] = fn;
});
