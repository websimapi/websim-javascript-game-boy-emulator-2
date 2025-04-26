// BIT operations (test bits)
export const bitInstructions = {
    // BIT b,r - Test bit b in register r (0x40-0x7F)
    '40': function() { this.BIT(0, this.b); return 2; }, // BIT 0,B
    '41': function() { this.BIT(0, this.c); return 2; }, // BIT 0,C
    '42': function() { this.BIT(0, this.d); return 2; }, // BIT 0,D
    '43': function() { this.BIT(0, this.e); return 2; }, // BIT 0,E
    '44': function() { this.BIT(0, this.h); return 2; }, // BIT 0,H
    '45': function() { this.BIT(0, this.l); return 2; }, // BIT 0,L
    '46': function() { this.BIT(0, this.readByte(this.hl)); return 3; }, // BIT 0,(HL)
    '47': function() { this.BIT(0, this.a); return 2; }, // BIT 0,A

    '48': function() { this.BIT(1, this.b); return 2; }, // BIT 1,B
    '49': function() { this.BIT(1, this.c); return 2; }, // BIT 1,C
    '4A': function() { this.BIT(1, this.d); return 2; }, // BIT 1,D
    '4B': function() { this.BIT(1, this.e); return 2; }, // BIT 1,E
    '4C': function() { this.BIT(1, this.h); return 2; }, // BIT 1,H
    '4D': function() { this.BIT(1, this.l); return 2; }, // BIT 1,L
    '4E': function() { this.BIT(1, this.readByte(this.hl)); return 3; }, // BIT 1,(HL)
    '4F': function() { this.BIT(1, this.a); return 2; }, // BIT 1,A

    '50': function() { this.BIT(2, this.b); return 2; }, // BIT 2,B
    '51': function() { this.BIT(2, this.c); return 2; }, // BIT 2,C
    '52': function() { this.BIT(2, this.d); return 2; }, // BIT 2,D
    '53': function() { this.BIT(2, this.e); return 2; }, // BIT 2,E
    '54': function() { this.BIT(2, this.h); return 2; }, // BIT 2,H
    '55': function() { this.BIT(2, this.l); return 2; }, // BIT 2,L
    '56': function() { this.BIT(2, this.readByte(this.hl)); return 3; }, // BIT 2,(HL)
    '57': function() { this.BIT(2, this.a); return 2; }, // BIT 2,A

    '58': function() { this.BIT(3, this.b); return 2; }, // BIT 3,B
    '59': function() { this.BIT(3, this.c); return 2; }, // BIT 3,C
    '5A': function() { this.BIT(3, this.d); return 2; }, // BIT 3,D
    '5B': function() { this.BIT(3, this.e); return 2; }, // BIT 3,E
    '5C': function() { this.BIT(3, this.h); return 2; }, // BIT 3,H
    '5D': function() { this.BIT(3, this.l); return 2; }, // BIT 3,L
    '5E': function() { this.BIT(3, this.readByte(this.hl)); return 3; }, // BIT 3,(HL)
    '5F': function() { this.BIT(3, this.a); return 2; }, // BIT 3,A

    '60': function() { this.BIT(4, this.b); return 2; }, // BIT 4,B
    '61': function() { this.BIT(4, this.c); return 2; }, // BIT 4,C
    '62': function() { this.BIT(4, this.d); return 2; }, // BIT 4,D
    '63': function() { this.BIT(4, this.e); return 2; }, // BIT 4,E
    '64': function() { this.BIT(4, this.h); return 2; }, // BIT 4,H
    '65': function() { this.BIT(4, this.l); return 2; }, // BIT 4,L
    '66': function() { this.BIT(4, this.readByte(this.hl)); return 3; }, // BIT 4,(HL)
    '67': function() { this.BIT(4, this.a); return 2; }, // BIT 4,A

    '68': function() { this.BIT(5, this.b); return 2; }, // BIT 5,B
    '69': function() { this.BIT(5, this.c); return 2; }, // BIT 5,C
    '6A': function() { this.BIT(5, this.d); return 2; }, // BIT 5,D
    '6B': function() { this.BIT(5, this.e); return 2; }, // BIT 5,E
    '6C': function() { this.BIT(5, this.h); return 2; }, // BIT 5,H
    '6D': function() { this.BIT(5, this.l); return 2; }, // BIT 5,L
    '6E': function() { this.BIT(5, this.readByte(this.hl)); return 3; }, // BIT 5,(HL)
    '6F': function() { this.BIT(5, this.a); return 2; }, // BIT 5,A

    '70': function() { this.BIT(6, this.b); return 2; }, // BIT 6,B
    '71': function() { this.BIT(6, this.c); return 2; }, // BIT 6,C
    '72': function() { this.BIT(6, this.d); return 2; }, // BIT 6,D
    '73': function() { this.BIT(6, this.e); return 2; }, // BIT 6,E
    '74': function() { this.BIT(6, this.h); return 2; }, // BIT 6,H
    '75': function() { this.BIT(6, this.l); return 2; }, // BIT 6,L
    '76': function() { this.BIT(6, this.readByte(this.hl)); return 3; }, // BIT 6,(HL)
    '77': function() { this.BIT(6, this.a); return 2; }, // BIT 6,A

    '78': function() { this.BIT(7, this.b); return 2; }, // BIT 7,B
    '79': function() { this.BIT(7, this.c); return 2; }, // BIT 7,C
    '7A': function() { this.BIT(7, this.d); return 2; }, // BIT 7,D
    '7B': function() { this.BIT(7, this.e); return 2; }, // BIT 7,E
    '7C': function() { this.BIT(7, this.h); return 2; }, // BIT 7,H
    '7D': function() { this.BIT(7, this.l); return 2; }, // BIT 7,L
    '7E': function() { this.BIT(7, this.readByte(this.hl)); return 3; }, // BIT 7,(HL)
    '7F': function() { this.BIT(7, this.a); return 2; }, // BIT 7,A
};