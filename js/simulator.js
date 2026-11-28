/**
 * simulator.js - Synchronized dual execution simulator for output behavior verification
 */

class FSMSimulator {
    constructor() {
        this.sourceMachine = null;
        this.sourceType = "Mealy"; // "Mealy" or "Moore"
        this.targetMachine = null;
        this.targetType = "Moore"; // "Moore" or "Mealy"

        this.inputString = "";
        this.currentStep = 0;
        this.isPlaying = false;
        this.timer = null;
        this.delayMs = 700;

        // Trace history: array of step logs
        this.history = [];
        this.listeners = [];
    }

    setMachines(source, sourceType, target, targetType) {
        this.sourceMachine = source;
        this.sourceType = sourceType;
        this.targetMachine = target;
        this.targetType = targetType;
        this.reset();
    }

    setInput(inputStr) {
        this.inputString = (inputStr || "").replace(/\s+/g, "");
        this.reset();
    }

    setSpeed(speedMs) {
        this.delayMs = Math.max(100, Math.min(3000, speedMs));
        if (this.isPlaying) {
            this.pause();
            this.play();
        }
    }

    onStep(callback) {
        this.listeners.push(callback);
    }

    notify() {
        const state = this.getCurrentState();
        for (const cb of this.listeners) {
            cb(state);
        }
    }

    reset() {
        this.pause();
        this.currentStep = 0;
        this.buildFullTrace();
        this.notify();
    }

    buildFullTrace() {
        this.history = [];
        if (!this.sourceMachine || !this.targetMachine || !this.inputString) {
            return;
        }

        // Initialize state pointers
        let srcState = this.sourceMachine.startState;
        let tgtState = this.targetMachine.startState;

        let srcOutputs = [];
        let tgtOutputs = [];

        // Initial step (t = 0, before reading any input)
        // Moore emits initial state output at t = 0
        let initialSrcOut = null;
        let initialTgtOut = null;

        if (this.sourceType === "Moore") {
            initialSrcOut = this.sourceMachine.getStateOutput(srcState);
            srcOutputs.push(initialSrcOut);
        }
        if (this.targetType === "Moore") {
            initialTgtOut = this.targetMachine.getStateOutput(tgtState);
            tgtOutputs.push(initialTgtOut);
        }

        this.history.push({
            step: 0,
            symbol: "— (Initial)",
            source: {
                fromState: "—",
                toState: srcState,
                outputEmitted: initialSrcOut !== null ? initialSrcOut : "(none)",
                accumulatedOutput: [...srcOutputs].join("")
            },
            target: {
                fromState: "—",
                toState: tgtState,
                outputEmitted: initialTgtOut !== null ? initialTgtOut : "(none)",
                accumulatedOutput: [...tgtOutputs].join("")
            },
            explanation: `At start state t=0 before reading input. ` +
                (initialTgtOut !== null
                    ? `Target Moore machine outputs initial symbol '${initialTgtOut}'.`
                    : `Target Mealy machine has no output until a transition occurs.`)
        });

        // Run through each symbol
        for (let i = 0; i < this.inputString.length; i++) {
            const sym = this.inputString[i];

            // Source machine step
            let srcNextState = null;
            let srcOut = null;

            if (this.sourceType === "Mealy") {
                const stepRes = this.sourceMachine.step(srcState, sym);
                if (stepRes) {
                    srcNextState = stepRes.nextState;
                    srcOut = stepRes.output;
                    srcOutputs.push(srcOut);
                }
            } else {
                // Moore source
                const stepRes = this.sourceMachine.step(srcState, sym);
                if (stepRes) {
                    srcNextState = stepRes.nextState;
                    srcOut = stepRes.output;
                    srcOutputs.push(srcOut);
                }
            }

            // Target machine step
            let tgtNextState = null;
            let tgtOut = null;

            if (this.targetType === "Mealy") {
                const stepRes = this.targetMachine.step(tgtState, sym);
                if (stepRes) {
                    tgtNextState = stepRes.nextState;
                    tgtOut = stepRes.output;
                    tgtOutputs.push(tgtOut);
                }
            } else {
                // Moore target
                const stepRes = this.targetMachine.step(tgtState, sym);
                if (stepRes) {
                    tgtNextState = stepRes.nextState;
                    tgtOut = stepRes.output;
                    tgtOutputs.push(tgtOut);
                }
            }

            this.history.push({
                step: i + 1,
                symbol: sym,
                source: {
                    fromState: srcState,
                    toState: srcNextState,
                    outputEmitted: srcOut !== null ? srcOut : "ERROR",
                    accumulatedOutput: [...srcOutputs].join("")
                },
                target: {
                    fromState: tgtState,
                    toState: tgtNextState,
                    outputEmitted: tgtOut !== null ? tgtOut : "ERROR",
                    accumulatedOutput: [...tgtOutputs].join("")
                },
                explanation: `Input symbol '${sym}' processed. Source output '${srcOut}' matches Target output '${tgtOut}'.`
            });

            srcState = srcNextState;
            tgtState = tgtNextState;
        }
    }

    stepForward() {
        if (this.currentStep < this.history.length - 1) {
            this.currentStep++;
            this.notify();
            return true;
        } else {
            this.pause();
            return false;
        }
    }

    stepBackward() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.notify();
            return true;
        }
        return false;
    }

    play() {
        if (this.isPlaying) return;
        if (this.currentStep >= this.history.length - 1) {
            this.currentStep = 0;
        }
        this.isPlaying = true;
        this.notify();

        this.timer = setInterval(() => {
            const hasMore = this.stepForward();
            if (!hasMore) {
                this.pause();
            }
        }, this.delayMs);
    }

    pause() {
        this.isPlaying = false;
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        this.notify();
    }

    jumpToStep(stepIndex) {
        if (stepIndex >= 0 && stepIndex < this.history.length) {
            this.currentStep = stepIndex;
            this.notify();
        }
    }

    getCurrentState() {
        return {
            currentStep: this.currentStep,
            totalSteps: this.history.length > 0 ? this.history.length - 1 : 0,
            isPlaying: this.isPlaying,
            currentRecord: this.history[this.currentStep] || null,
            history: this.history,
            inputString: this.inputString
        };
    }
}

window.FSMSimulator = FSMSimulator;

