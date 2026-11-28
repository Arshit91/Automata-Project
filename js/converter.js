/**
 * converter.js - Rigorous theoretical conversions between Mealy and Moore machines
 * Preserves output behavior and generates step-by-step educational breakdown.
 */

class MachineConverter {
    /**
     * Converts a Mealy Machine to an equivalent Moore Machine.
     * 
     * Rule:
     * 1. For each state q in Mealy, inspect all incoming transitions.
     * 2. If q has incoming transitions with multiple distinct outputs, split q into
     *    states q_y for each distinct output y.
     * 3. Set the state output of each q_y to y.
     * 4. For the start state q0, if it receives incoming transitions, an initial state
     *    q0_start is created with default output, while transitions into q0 go to q0_y.
     * 5. Transitions from split states q_y on symbol 'a' go to p_o, where p = delta(q, a)
     *    and o = lambda(q, a).
     */
    static mealyToMoore(mealy) {
        const validation = mealy.validate();
        if (!validation.isValid) {
            throw new Error("Cannot convert invalid Mealy machine: " + validation.errors.join(", "));
        }

        const steps = [];
        const moore = new MooreMachine();
        moore.alphabet = [...mealy.alphabet];
        moore.outputs = [...mealy.outputs];

        // Step 1: Collect incoming outputs for every state
        const incomingOutputs = {};
        for (const state of mealy.states) {
            incomingOutputs[state] = new Set();
        }

        for (const fromState of mealy.states) {
            for (const sym of mealy.alphabet) {
                const trans = mealy.getTransition(fromState, sym);
                if (trans && trans.nextState) {
                    if (incomingOutputs[trans.nextState]) {
                        incomingOutputs[trans.nextState].add(trans.output);
                    }
                }
            }
        }

        const incomingSummary = Object.entries(incomingOutputs).map(([s, outs]) => {
            const outArr = Array.from(outs);
            return `State <strong>${s}</strong> has incoming outputs: { ${outArr.length ? outArr.join(', ') : 'none'} }`;
        });

        steps.push({
            title: "Step 1: Analyze Incoming Transition Outputs",
            description: "In a Mealy machine, output is on transitions. In a Moore machine, output is on states. We determine every output that enters each state.",
            details: incomingSummary
        });

        // Step 2: Determine Moore states and their outputs
        const stateMap = {};            // map (state + "__" + output) -> mooreStateName
        const mooreSourceMap = {};      // map mooreStateName -> originalState
        const defaultOutput = mealy.outputs.length > 0 ? mealy.outputs[0] : "0";
        const stateSplitsSummary = [];

        // Check if start state receives incoming transitions
        const startHasIncoming = incomingOutputs[mealy.startState].size > 0;
        let startMooreState = "";

        if (startHasIncoming) {
            // Need a dedicated initial state before any input is read
            startMooreState = `${mealy.startState}_start`;
            moore.addState(startMooreState, defaultOutput);
            mooreSourceMap[startMooreState] = mealy.startState;
            stateSplitsSummary.push(`Start state <strong>${mealy.startState}</strong> receives transitions. Created initial state <strong>${startMooreState}</strong> (Output: <code>${defaultOutput}</code>).`);
        }

        for (const state of mealy.states) {
            const outs = Array.from(incomingOutputs[state]);

            if (outs.length === 0) {
                // State has no incoming transitions
                const mooreName = (state === mealy.startState && !startHasIncoming) ? state : `${state}_init`;
                moore.addState(mooreName, defaultOutput);
                mooreSourceMap[mooreName] = state;
                stateMap[`${state}__default`] = mooreName;

                if (state === mealy.startState && !startHasIncoming) {
                    startMooreState = mooreName;
                }
                stateSplitsSummary.push(`State <strong>${state}</strong> has no incoming transitions: assigned <strong>${mooreName}</strong> (Output: <code>${defaultOutput}</code>).`);
            } else {
                // Split state for each distinct incoming output
                for (const out of outs) {
                    const mooreName = `${state}_${out}`;
                    moore.addState(mooreName, out);
                    mooreSourceMap[mooreName] = state;
                    stateMap[`${state}__${out}`] = mooreName;
                }
                stateSplitsSummary.push(`State <strong>${state}</strong> split into: ${outs.map(o => `<strong>${state}_${o}</strong> (Output: <code>${o}</code>)`).join(', ')}.`);
            }
        }

        if (!startMooreState) {
            startMooreState = moore.states[0];
        }
        moore.startState = startMooreState;

        steps.push({
            title: "Step 2: State Splitting and Output Association",
            description: "States entered with different outputs are replicated into distinct Moore states, each labeled with its fixed output.",
            details: stateSplitsSummary
        });

        // Step 3: Reconstruct transitions
        const transitionSummary = [];

        for (const mooreState of moore.states) {
            const originalState = mooreSourceMap[mooreState] || mealy.startState;

            for (const sym of mealy.alphabet) {
                const trans = mealy.getTransition(originalState, sym);
                if (trans) {
                    const targetKey = `${trans.nextState}__${trans.output}`;
                    let targetMooreState = stateMap[targetKey];
                    if (!targetMooreState) {
                        targetMooreState = stateMap[`${trans.nextState}__default`] || trans.nextState;
                    }
                    moore.setTransition(mooreState, sym, targetMooreState);
                    transitionSummary.push(`δ'(${mooreState}, ${sym}) = <strong>${targetMooreState}</strong> (via Mealy transition δ(${originalState}, ${sym}) = ${trans.nextState} / ${trans.output})`);
                }
            }
        }

        steps.push({
            title: "Step 3: Transition Mapping",
            description: "For every state in the Moore machine, outgoing transitions are copied from the original state and routed to the corresponding split state.",
            details: transitionSummary.slice(0, 16).concat(transitionSummary.length > 16 ? [`...and ${transitionSummary.length - 16} additional transitions.`] : [])
        });

        // Step 4: Output Behavior Equivalence Rule
        steps.push({
            title: "Step 4: Output Preservation Guarantee",
            description: "Formal proof of output behavior equivalence:",
            details: [
                `For any input sequence w = a₁ a₂ ... aₙ of length n:`,
                `• <strong>Mealy Machine Output:</strong> Produces n symbols: (y₁ y₂ ... yₙ) emitted during transitions.`,
                `• <strong>Moore Machine Output:</strong> Produces n + 1 symbols: (y₀ y₁ y₂ ... yₙ) where y₀ is initial state response.`,
                `• <strong>Equivalence Property:</strong> The suffix (y₁ y₂ ... yₙ) emitted by the converted Moore machine is 100% IDENTICAL to the Mealy output.`
            ]
        });

        return {
            targetMachine: moore,
            steps,
            conversionType: "Mealy to Moore"
        };
    }

    /**
     * Converts a Moore Machine to an equivalent Mealy Machine.
     * 
     * Rule:
     * 1. Q_Mealy = Q_Moore (states stay identical).
     * 2. q0_Mealy = q0_Moore (start state stays identical).
     * 3. For every transition delta(q, a) = p in Moore:
     *    In Mealy: delta(q, a) = p, and lambda(q, a) = lambda_Moore(p).
     */
    static mooreToMealy(moore) {
        const validation = moore.validate();
        if (!validation.isValid) {
            throw new Error("Cannot convert invalid Moore machine: " + validation.errors.join(", "));
        }

        const steps = [];
        const mealy = new MealyMachine();
        mealy.alphabet = [...moore.alphabet];
        mealy.outputs = [...moore.outputs];
        mealy.states = [...moore.states];
        mealy.startState = moore.startState;

        // Step 1: Inspect Moore state outputs
        const stateOutputSummary = moore.states.map(s => {
            return `State <strong>${s}</strong> has fixed state output: <code>${moore.getStateOutput(s)}</code>`;
        });

        steps.push({
            title: "Step 1: Inspect Moore State Outputs",
            description: "In a Moore machine, each state has an associated output emitted when the machine resides in or enters that state.",
            details: stateOutputSummary
        });

        // Step 2: Transition Output Assignment
        const transitionSummary = [];
        for (const fromState of moore.states) {
            for (const sym of moore.alphabet) {
                const nextState = moore.getTransition(fromState, sym);
                if (nextState) {
                    const output = moore.getStateOutput(nextState);
                    mealy.setTransition(fromState, sym, nextState, output);
                    transitionSummary.push(`δ'(${fromState}, ${sym}) = <strong>${nextState}</strong> with output <code>${output}</code> (from Moore output of ${nextState})`);
                }
            }
        }

        steps.push({
            title: "Step 2: Assign Outputs to Transitions",
            description: "For every transition (q, a) ➔ p in Moore, set the Mealy output λ(q, a) = λ_Moore(p) (the output of the destination state).",
            details: transitionSummary.slice(0, 16).concat(transitionSummary.length > 16 ? [`...and ${transitionSummary.length - 16} additional transitions.`] : [])
        });

        // Step 3: Output Behavior Verification
        steps.push({
            title: "Step 3: Output Preservation Guarantee",
            description: "Behavioral equivalence between Moore and Mealy:",
            details: [
                `For any input sequence w = a₁ a₂ ... aₙ of length n:`,
                `• <strong>Moore Machine:</strong> Emits (y₀ y₁ y₂ ... yₙ) where y₀ = λ_Moore(q₀).`,
                `• <strong>Mealy Machine:</strong> Emits (y₁ y₂ ... yₙ).`,
                `• <strong>Equivalence Property:</strong> Because each transition in Mealy outputs the Moore state output of the destination state, the sequences for steps 1 through n match 100%.`
            ]
        });

        return {
            targetMachine: mealy,
            steps,
            conversionType: "Moore to Mealy"
        };
    }
}

window.MachineConverter = MachineConverter;
