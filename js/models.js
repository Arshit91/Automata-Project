/**
 * models.js - Data structures for Mealy and Moore Finite State Machines
 */

class MealyMachine {
    constructor() {
        this.states = [];          // e.g. ["q0", "q1", "q2"]
        this.alphabet = [];        // e.g. ["0", "1"]
        this.outputs = [];         // e.g. ["0", "1"]
        this.startState = "";      // e.g. "q0"
        // transitions: { state: { inputSymbol: { nextState: string, output: string } } }
        this.transitions = {};
    }

    addState(state) {
        state = state.trim();
        if (!state) return false;
        if (!this.states.includes(state)) {
            this.states.push(state);
            this.transitions[state] = {};
            if (!this.startState) {
                this.startState = state;
            }
            return true;
        }
        return false;
    }

    removeState(state) {
        const index = this.states.indexOf(state);
        if (index === -1) return false;
        this.states.splice(index, 1);
        delete this.transitions[state];

        // Clean up references in other state transitions
        for (const s of this.states) {
            for (const sym of this.alphabet) {
                if (this.transitions[s] && this.transitions[s][sym] && this.transitions[s][sym].nextState === state) {
                    delete this.transitions[s][sym];
                }
            }
        }

        if (this.startState === state) {
            this.startState = this.states.length > 0 ? this.states[0] : "";
        }
        return true;
    }

    setAlphabet(symbols) {
        this.alphabet = Array.from(new Set(symbols.map(s => s.trim()).filter(Boolean)));
    }

    setOutputs(symbols) {
        this.outputs = Array.from(new Set(symbols.map(s => s.trim()).filter(Boolean)));
    }

    setTransition(fromState, symbol, toState, output) {
        if (!this.states.includes(fromState)) return false;
        if (!this.transitions[fromState]) {
            this.transitions[fromState] = {};
        }
        if (!toState) {
            delete this.transitions[fromState][symbol];
        } else {
            this.transitions[fromState][symbol] = {
                nextState: toState,
                output: output !== undefined ? String(output) : ""
            };
        }
        return true;
    }

    getTransition(fromState, symbol) {
        if (this.transitions[fromState] && this.transitions[fromState][symbol]) {
            return this.transitions[fromState][symbol];
        }
        return null;
    }

    step(currentState, symbol) {
        const trans = this.getTransition(currentState, symbol);
        if (!trans) return null;
        return {
            nextState: trans.nextState,
            output: trans.output
        };
    }

    validate() {
        const errors = [];
        if (this.states.length === 0) {
            errors.push("Machine must have at least one state.");
        }
        if (!this.startState || !this.states.includes(this.startState)) {
            errors.push("Invalid start state specified.");
        }
        if (this.alphabet.length === 0) {
            errors.push("Input alphabet cannot be empty.");
        }

        // Check completeness of transitions
        for (const state of this.states) {
            for (const sym of this.alphabet) {
                const trans = this.getTransition(state, sym);
                if (!trans || !trans.nextState) {
                    errors.push(`Missing transition from state '${state}' on input '${sym}'.`);
                } else if (!this.states.includes(trans.nextState)) {
                    errors.push(`Transition from '${state}' on '${sym}' points to non-existent state '${trans.nextState}'.`);
                }
            }
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    clone() {
        const copy = new MealyMachine();
        copy.states = [...this.states];
        copy.alphabet = [...this.alphabet];
        copy.outputs = [...this.outputs];
        copy.startState = this.startState;
        copy.transitions = JSON.parse(JSON.stringify(this.transitions));
        return copy;
    }

    toJSON() {
        return {
            type: "Mealy",
            states: this.states,
            alphabet: this.alphabet,
            outputs: this.outputs,
            startState: this.startState,
            transitions: this.transitions
        };
    }

    static fromJSON(data) {
        const machine = new MealyMachine();
        machine.states = data.states || [];
        machine.alphabet = data.alphabet || [];
        machine.outputs = data.outputs || [];
        machine.startState = data.startState || (machine.states[0] || "");
        machine.transitions = data.transitions || {};
        return machine;
    }
}

class MooreMachine {
    constructor() {
        this.states = [];          // e.g. ["q0", "q1", "q2"]
        this.alphabet = [];        // e.g. ["0", "1"]
        this.outputs = [];         // e.g. ["0", "1"]
        this.startState = "";      // e.g. "q0"
        this.stateOutputs = {};    // { state: outputString }
        // transitions: { state: { inputSymbol: nextStateString } }
        this.transitions = {};
    }

    addState(state, output = "0") {
        state = state.trim();
        if (!state) return false;
        if (!this.states.includes(state)) {
            this.states.push(state);
            this.stateOutputs[state] = String(output);
            this.transitions[state] = {};
            if (!this.startState) {
                this.startState = state;
            }
            return true;
        }
        return false;
    }

    removeState(state) {
        const index = this.states.indexOf(state);
        if (index === -1) return false;
        this.states.splice(index, 1);
        delete this.stateOutputs[state];
        delete this.transitions[state];

        // Clean up references in other state transitions
        for (const s of this.states) {
            for (const sym of this.alphabet) {
                if (this.transitions[s] && this.transitions[s][sym] === state) {
                    delete this.transitions[s][sym];
                }
            }
        }

        if (this.startState === state) {
            this.startState = this.states.length > 0 ? this.states[0] : "";
        }
        return true;
    }

    setStateOutput(state, output) {
        if (this.states.includes(state)) {
            this.stateOutputs[state] = String(output);
            return true;
        }
        return false;
    }

    getStateOutput(state) {
        return this.stateOutputs[state] !== undefined ? this.stateOutputs[state] : "";
    }

    setAlphabet(symbols) {
        this.alphabet = Array.from(new Set(symbols.map(s => s.trim()).filter(Boolean)));
    }

    setOutputs(symbols) {
        this.outputs = Array.from(new Set(symbols.map(s => s.trim()).filter(Boolean)));
    }

    setTransition(fromState, symbol, toState) {
        if (!this.states.includes(fromState)) return false;
        if (!this.transitions[fromState]) {
            this.transitions[fromState] = {};
        }
        if (!toState) {
            delete this.transitions[fromState][symbol];
        } else {
            this.transitions[fromState][symbol] = toState;
        }
        return true;
    }

    getTransition(fromState, symbol) {
        if (this.transitions[fromState] && this.transitions[fromState][symbol]) {
            return this.transitions[fromState][symbol];
        }
        return null;
    }

    step(currentState, symbol) {
        const nextState = this.getTransition(currentState, symbol);
        if (!nextState) return null;
        return {
            nextState: nextState,
            output: this.getStateOutput(nextState)
        };
    }

    validate() {
        const errors = [];
        if (this.states.length === 0) {
            errors.push("Machine must have at least one state.");
        }
        if (!this.startState || !this.states.includes(this.startState)) {
            errors.push("Invalid start state specified.");
        }
        if (this.alphabet.length === 0) {
            errors.push("Input alphabet cannot be empty.");
        }

        // Check completeness of transitions and outputs
        for (const state of this.states) {
            if (this.stateOutputs[state] === undefined || this.stateOutputs[state] === "") {
                errors.push(`State '${state}' is missing an associated output value.`);
            }
            for (const sym of this.alphabet) {
                const nextState = this.getTransition(state, sym);
                if (!nextState) {
                    errors.push(`Missing transition from state '${state}' on input '${sym}'.`);
                } else if (!this.states.includes(nextState)) {
                    errors.push(`Transition from '${state}' on '${sym}' points to non-existent state '${nextState}'.`);
                }
            }
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    clone() {
        const copy = new MooreMachine();
        copy.states = [...this.states];
        copy.alphabet = [...this.alphabet];
        copy.outputs = [...this.outputs];
        copy.startState = this.startState;
        copy.stateOutputs = { ...this.stateOutputs };
        copy.transitions = JSON.parse(JSON.stringify(this.transitions));
        return copy;
    }

    toJSON() {
        return {
            type: "Moore",
            states: this.states,
            alphabet: this.alphabet,
            outputs: this.outputs,
            startState: this.startState,
            stateOutputs: this.stateOutputs,
            transitions: this.transitions
        };
    }

    static fromJSON(data) {
        const machine = new MooreMachine();
        machine.states = data.states || [];
        machine.alphabet = data.alphabet || [];
        machine.outputs = data.outputs || [];
        machine.startState = data.startState || (machine.states[0] || "");
        machine.stateOutputs = data.stateOutputs || {};
        machine.transitions = data.transitions || {};
        return machine;
    }
}

window.MealyMachine = MealyMachine;
window.MooreMachine = MooreMachine;

