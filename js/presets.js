/**
 * presets.js - Curated classic automata examples for Mealy and Moore machines
 */

const PRESETS = {
    mealy: [
        {
            id: "mealy_seq_101",
            name: "Sequence Detector '101' (Overlap)",
            description: "Detects the bit sequence '101' in a stream of 0s and 1s, outputting 1 upon detection, 0 otherwise.",
            machine: () => {
                const m = new MealyMachine();
                m.alphabet = ["0", "1"];
                m.outputs = ["0", "1"];
                m.addState("q0");
                m.addState("q1");
                m.addState("q2");
                m.startState = "q0";

                // q0: initial / no prefix
                m.setTransition("q0", "0", "q0", "0");
                m.setTransition("q0", "1", "q1", "0");

                // q1: prefix '1'
                m.setTransition("q1", "0", "q2", "0");
                m.setTransition("q1", "1", "q1", "0");

                // q2: prefix '10' -> on '1' detects '101'!
                m.setTransition("q2", "0", "q0", "0");
                m.setTransition("q2", "1", "q1", "1"); // Output 1!

                return m;
            },
            sampleInputs: ["101", "110101", "10101", "0010110"]
        },
        {
            id: "mealy_ones_comp",
            name: "1's Complement Generator",
            description: "Single-state Mealy inverter. Outputs bitwise NOT: 0 becomes 1, 1 becomes 0.",
            machine: () => {
                const m = new MealyMachine();
                m.alphabet = ["0", "1"];
                m.outputs = ["0", "1"];
                m.addState("q0");
                m.startState = "q0";

                m.setTransition("q0", "0", "q0", "1");
                m.setTransition("q0", "1", "q0", "0");

                return m;
            },
            sampleInputs: ["1010", "11001", "0001", "1111"]
        },
        {
            id: "mealy_twos_comp",
            name: "2's Complement Generator (LSB First)",
            description: "Computes 2's complement from least-significant bit. Passes initial 0s and first 1 unchanged, then inverts all subsequent bits.",
            machine: () => {
                const m = new MealyMachine();
                m.alphabet = ["0", "1"];
                m.outputs = ["0", "1"];
                m.addState("q0"); // before first 1
                m.addState("q1"); // after first 1
                m.startState = "q0";

                m.setTransition("q0", "0", "q0", "0");
                m.setTransition("q0", "1", "q1", "1");

                m.setTransition("q1", "0", "q1", "1");
                m.setTransition("q1", "1", "q1", "0");

                return m;
            },
            sampleInputs: ["0010", "1000", "0110", "1011"]
        },
        {
            id: "mealy_even_parity",
            name: "Even Parity Checker",
            description: "Outputs '1' whenever an odd number of 1s has been seen (needing a parity bit 1), and '0' for even number of 1s.",
            machine: () => {
                const m = new MealyMachine();
                m.alphabet = ["0", "1"];
                m.outputs = ["0", "1"];
                m.addState("qEven");
                m.addState("qOdd");
                m.startState = "qEven";

                m.setTransition("qEven", "0", "qEven", "0");
                m.setTransition("qEven", "1", "qOdd", "1");

                m.setTransition("qOdd", "0", "qOdd", "1");
                m.setTransition("qOdd", "1", "qEven", "0");

                return m;
            },
            sampleInputs: ["1011", "1100", "11101", "0101"]
        }
    ],

    moore: [
        {
            id: "moore_seq_101",
            name: "Sequence Detector '101' (Moore 4-State)",
            description: "Classic 4-state Moore sequence detector. State q3 corresponds to detection of '101' and emits output 1.",
            machine: () => {
                const m = new MooreMachine();
                m.alphabet = ["0", "1"];
                m.outputs = ["0", "1"];
                m.addState("q0", "0"); // start / none
                m.addState("q1", "0"); // seen '1'
                m.addState("q2", "0"); // seen '10'
                m.addState("q3", "1"); // seen '101' -> Output 1!
                m.startState = "q0";

                m.setTransition("q0", "0", "q0");
                m.setTransition("q0", "1", "q1");

                m.setTransition("q1", "0", "q2");
                m.setTransition("q1", "1", "q1");

                m.setTransition("q2", "0", "q0");
                m.setTransition("q2", "1", "q3");

                m.setTransition("q3", "0", "q2");
                m.setTransition("q3", "1", "q1");

                return m;
            },
            sampleInputs: ["101", "110101", "10101", "0010110"]
        },
        {
            id: "moore_mod3",
            name: "Counting 1's Modulo 3",
            description: "Counts total number of '1's received modulo 3. State S0 outputs 0, S1 outputs 1, S2 outputs 2.",
            machine: () => {
                const m = new MooreMachine();
                m.alphabet = ["0", "1"];
                m.outputs = ["0", "1", "2"];
                m.addState("S0", "0");
                m.addState("S1", "1");
                m.addState("S2", "2");
                m.startState = "S0";

                m.setTransition("S0", "0", "S0");
                m.setTransition("S0", "1", "S1");

                m.setTransition("S1", "0", "S1");
                m.setTransition("S1", "1", "S2");

                m.setTransition("S2", "0", "S2");
                m.setTransition("S2", "1", "S0");

                return m;
            },
            sampleInputs: ["1101", "111", "101010", "11111"]
        },
        {
            id: "moore_parity",
            name: "Parity Indicator",
            description: "Two-state Moore machine that outputs 0 in Even state and 1 in Odd state.",
            machine: () => {
                const m = new MooreMachine();
                m.alphabet = ["0", "1"];
                m.outputs = ["0", "1"];
                m.addState("qEven", "0");
                m.addState("qOdd", "1");
                m.startState = "qEven";

                m.setTransition("qEven", "0", "qEven");
                m.setTransition("qEven", "1", "qOdd");

                m.setTransition("qOdd", "0", "qOdd");
                m.setTransition("qOdd", "1", "qEven");

                return m;
            },
            sampleInputs: ["1011", "1100", "11101", "0101"]
        }
    ]
};

window.PRESETS = PRESETS;

