/**
 * app.js - Main Application Orchestrator for AutomataLab
 * Connects UI controls, models, converter, visualizers, and simulator.
 */

document.addEventListener("DOMContentLoaded", () => {
    // Application State
    const state = {
        mode: "mealy-to-moore", // "mealy-to-moore" or "moore-to-mealy"
        sourceMachine: null,
        targetMachine: null,
        conversionResult: null,
        visualizerSource: null,
        visualizerTarget: null,
        simulator: new FSMSimulator(),
        currentPresetId: null
    };

    // DOM Elements Cache
    const elements = {
        modeToggle: document.getElementById("modeToggle"),
        btnMealyToMoore: document.getElementById("btnMealyToMoore"),
        btnMooreToMealy: document.getElementById("btnMooreToMealy"),
        presetSelect: document.getElementById("presetSelect"),
        btnThemeToggle: document.getElementById("btnThemeToggle"),
        btnInfoModal: document.getElementById("btnInfoModal"),
        infoModal: document.getElementById("infoModal"),
        btnCloseModal: document.getElementById("btnCloseModal"),

        // Source Machine Elements
        sourceBadge: document.getElementById("sourceBadge"),
        sourceTitle: document.getElementById("sourceTitle"),
        inputStates: document.getElementById("inputStates"),
        inputAlphabet: document.getElementById("inputAlphabet"),
        inputOutputs: document.getElementById("inputOutputs"),
        selectStartState: document.getElementById("selectStartState"),
        btnApplyConfig: document.getElementById("btnApplyConfig"),
        sourceTable: document.getElementById("sourceTransitionTable"),
        sourceStateCountLabel: document.getElementById("sourceStateCountLabel"),
        btnAddState: document.getElementById("btnAddState"),
        btnResetDefaultSource: document.getElementById("btnResetDefaultSource"),
        btnReconvertSource: document.getElementById("btnReconvertSource"),

        // Source Tabs
        btnSourceTabTable: document.getElementById("btnSourceTabTable"),
        btnSourceTabGraph: document.getElementById("btnSourceTabGraph"),
        sourceTableTab: document.getElementById("sourceTableTab"),
        sourceGraphTab: document.getElementById("sourceGraphTab"),

        // Source Canvas Controls
        btnZoomInSource: document.getElementById("btnZoomInSource"),
        btnZoomOutSource: document.getElementById("btnZoomOutSource"),
        btnResetViewSource: document.getElementById("btnResetViewSource"),

        // Center Conversion
        btnConvertCenter: document.getElementById("btnConvertCenter"),

        // Target Machine Elements
        targetBadge: document.getElementById("targetBadge"),
        targetTitle: document.getElementById("targetTitle"),
        targetStatesCount: document.getElementById("targetStatesCount"),
        targetStartStateDisplay: document.getElementById("targetStartStateDisplay"),
        targetOutputRuleLabel: document.getElementById("targetOutputRuleLabel"),
        targetTable: document.getElementById("targetTransitionTable"),
        targetStateCountLabel: document.getElementById("targetStateCountLabel"),
        btnExportJSON: document.getElementById("btnExportJSON"),

        // Target Tabs
        btnTargetTabTable: document.getElementById("btnTargetTabTable"),
        btnTargetTabGraph: document.getElementById("btnTargetTabGraph"),
        targetTableTab: document.getElementById("targetTableTab"),
        targetGraphTab: document.getElementById("targetGraphTab"),

        // Target Canvas Controls
        btnZoomInTarget: document.getElementById("btnZoomInTarget"),
        btnZoomOutTarget: document.getElementById("btnZoomOutTarget"),
        btnResetViewTarget: document.getElementById("btnResetViewTarget"),

        // Steps Section
        stepsCardHeader: document.getElementById("stepsCardHeader"),
        stepsToggleIcon: document.getElementById("stepsToggleIcon"),
        stepsContentContainer: document.getElementById("stepsContentContainer"),

        // Simulator Elements
        simInputString: document.getElementById("simInputString"),
        sampleInputPills: document.getElementById("sampleInputPills"),
        btnSimPlay: document.getElementById("btnSimPlay"),
        btnSimStepForward: document.getElementById("btnSimStepForward"),
        btnSimStepBack: document.getElementById("btnSimStepBack"),
        btnSimReset: document.getElementById("btnSimReset"),
        simSpeed: document.getElementById("simSpeed"),
        simStepIndicator: document.getElementById("simStepIndicator"),
        equivalenceBannerText: document.getElementById("equivalenceBannerText"),

        // Meter Streams
        sourceMeterTitle: document.getElementById("sourceMeterTitle"),
        targetMeterTitle: document.getElementById("targetMeterTitle"),
        sourceCurrentStateTag: document.getElementById("sourceCurrentStateTag"),
        targetCurrentStateTag: document.getElementById("targetCurrentStateTag"),
        sourceOutputStream: document.getElementById("sourceOutputStream"),
        targetOutputStream: document.getElementById("targetOutputStream"),

        // Trace Table
        simTraceTableBody: document.getElementById("simTraceTableBody")
    };

    // Initialize Canvas Visualizers
    state.visualizerSource = new FSMVisualizer("sourceCanvas");
    state.visualizerTarget = new FSMVisualizer("targetCanvas");

    /**
     * Populate Preset Dropdown based on active mode
     */
    function updatePresetsDropdown() {
        if (!elements.presetSelect) return;
        elements.presetSelect.innerHTML = `<option value="">📚 Load Preset Automaton...</option>`;
        const presetCategory = state.mode === "mealy-to-moore" ? PRESETS.mealy : PRESETS.moore;
        
        presetCategory.forEach(preset => {
            const opt = document.createElement("option");
            opt.value = preset.id;
            opt.textContent = `${preset.name} (${preset.machine().states.length} states)`;
            elements.presetSelect.appendChild(opt);
        });
    }

    /**
     * Load a Preset Machine
     */
    function loadPreset(presetId) {
        let preset = null;
        if (state.mode === "mealy-to-moore") {
            preset = PRESETS.mealy.find(p => p.id === presetId) || PRESETS.mealy[0];
        } else {
            preset = PRESETS.moore.find(p => p.id === presetId) || PRESETS.moore[0];
        }

        if (!preset) return;
        state.currentPresetId = preset.id;
        state.sourceMachine = preset.machine();

        // Update Sample Input Pills
        renderSampleInputs(preset.sampleInputs || ["101", "1101", "10101"]);
        if (preset.sampleInputs && preset.sampleInputs.length > 0) {
            elements.simInputString.value = preset.sampleInputs[0];
        }

        const sourceType = state.mode === "mealy-to-moore" ? "Mealy" : "Moore";
        state.visualizerSource.setMachine(state.sourceMachine, sourceType);

        syncConfigInputsFromSource();
        renderSourceTable();
        performConversion();
    }

    /**
     * Sync Header & Labels depending on mode
     */
    function syncModeLabels() {
        if (state.mode === "mealy-to-moore") {
            elements.btnMealyToMoore.classList.add("active");
            elements.btnMooreToMealy.classList.remove("active");

            elements.sourceBadge.textContent = "SOURCE: MEALY";
            elements.sourceTitle.textContent = "Source: Mealy Machine";
            elements.targetBadge.textContent = "TARGET: MOORE";
            elements.targetTitle.textContent = "Target: Converted Moore Machine";

            elements.sourceMeterTitle.textContent = "Source Output Stream (Mealy - Transitions)";
            elements.targetMeterTitle.textContent = "Target Output Stream (Moore - States)";
            elements.targetOutputRuleLabel.textContent = "λ : Q → Γ";
        } else {
            elements.btnMooreToMealy.classList.add("active");
            elements.btnMealyToMoore.classList.remove("active");

            elements.sourceBadge.textContent = "SOURCE: MOORE";
            elements.sourceTitle.textContent = "Source: Moore Machine";
            elements.targetBadge.textContent = "TARGET: MEALY";
            elements.targetTitle.textContent = "Target: Converted Mealy Machine";

            elements.sourceMeterTitle.textContent = "Source Output Stream (Moore - States)";
            elements.targetMeterTitle.textContent = "Target Output Stream (Mealy - Transitions)";
            elements.targetOutputRuleLabel.textContent = "λ : Q × Σ → Γ";
        }
    }

    /**
     * Sync UI Inputs from the current sourceMachine
     */
    function syncConfigInputsFromSource() {
        const m = state.sourceMachine;
        if (!m) return;

        elements.inputStates.value = m.states.join(", ");
        elements.inputAlphabet.value = m.alphabet.join(", ");
        elements.inputOutputs.value = m.outputs.join(", ");

        // Populate Start State select
        elements.selectStartState.innerHTML = "";
        m.states.forEach(s => {
            const opt = document.createElement("option");
            opt.value = s;
            opt.textContent = s;
            if (s === m.startState) opt.selected = true;
            elements.selectStartState.appendChild(opt);
        });

        elements.sourceStateCountLabel.textContent = `${m.states.length} state${m.states.length === 1 ? '' : 's'}`;
    }

    /**
     * Render Source Machine Transition Table
     */
    function renderSourceTable() {
        const m = state.sourceMachine;
        const isMealy = state.mode === "mealy-to-moore";

        let html = `<thead><tr>`;
        html += `<th class="th-state">State (Q)</th>`;

        if (!isMealy) {
            // Moore has a dedicated State Output column
            html += `<th style="width: 110px;">Output (λ)</th>`;
        }

        // Columns for each input symbol in alphabet
        m.alphabet.forEach(sym => {
            html += `<th>Input [${sym}]<br><small style="color: var(--text-muted); font-size: 0.7rem;">${isMealy ? 'Next / Out' : 'Next State'}</small></th>`;
        });

        html += `<th style="width: 60px;">Action</th></tr></thead><tbody>`;

        m.states.forEach(stateName => {
            const isStart = stateName === m.startState;
            html += `<tr>`;
            
            // State label cell
            html += `<td class="td-state">
                <span class="state-badge">
                    ${isStart ? '<span class="start-indicator-icon" title="Start State">➔</span>' : ''}
                    <strong>${stateName}</strong>
                </span>
            </td>`;

            // If Moore: State output dropdown/input
            if (!isMealy) {
                const currentOut = m.getStateOutput(stateName);
                html += `<td>
                    <select class="cell-select state-output-select" data-state="${stateName}">
                        ${m.outputs.map(o => `<option value="${o}" ${o === currentOut ? 'selected' : ''}>${o}</option>`).join('')}
                    </select>
                </td>`;
            }

            // Next state cells for each alphabet symbol
            m.alphabet.forEach(sym => {
                if (isMealy) {
                    const trans = m.getTransition(stateName, sym) || { nextState: m.startState, output: m.outputs[0] || "0" };
                    html += `<td>
                        <div class="table-cell-group">
                            <select class="cell-select trans-next-select" data-state="${stateName}" data-sym="${sym}">
                                ${m.states.map(s => `<option value="${s}" ${s === trans.nextState ? 'selected' : ''}>${s}</option>`).join('')}
                            </select>
                            <span class="cell-slash">/</span>
                            <select class="cell-select trans-out-select" data-state="${stateName}" data-sym="${sym}">
                                ${m.outputs.map(o => `<option value="${o}" ${o === trans.output ? 'selected' : ''}>${o}</option>`).join('')}
                            </select>
                        </div>
                    </td>`;
                } else {
                    // Moore next state
                    const nextState = m.getTransition(stateName, sym) || m.startState;
                    html += `<td>
                        <div class="table-cell-group">
                            <select class="cell-select trans-next-select" data-state="${stateName}" data-sym="${sym}">
                                ${m.states.map(s => `<option value="${s}" ${s === nextState ? 'selected' : ''}>${s}</option>`).join('')}
                            </select>
                        </div>
                    </td>`;
                }
            });

            // Delete state button
            html += `<td>
                <button class="btn btn-outline btn-icon btn-delete-state" data-state="${stateName}" title="Delete state" style="width: 26px; height: 26px; font-size: 0.75rem; color: var(--accent-rose);">
                    ✕
                </button>
            </td>`;

            html += `</tr>`;
        });

        html += `</tbody>`;
        elements.sourceTable.innerHTML = html;

        attachSourceTableEvents();
    }

    /**
     * Attach Event Listeners to Source Table Dropdowns
     */
    function attachSourceTableEvents() {
        const isMealy = state.mode === "mealy-to-moore";

        // Transition next state changes
        elements.sourceTable.querySelectorAll(".trans-next-select").forEach(sel => {
            sel.addEventListener("change", (e) => {
                const s = e.target.getAttribute("data-state");
                const sym = e.target.getAttribute("data-sym");
                const nextS = e.target.value;

                if (isMealy) {
                    const existing = state.sourceMachine.getTransition(s, sym);
                    const out = existing ? existing.output : (state.sourceMachine.outputs[0] || "0");
                    state.sourceMachine.setTransition(s, sym, nextS, out);
                } else {
                    state.sourceMachine.setTransition(s, sym, nextS);
                }

                state.visualizerSource.setMachine(state.sourceMachine, isMealy ? "Mealy" : "Moore");
                performConversion();
            });
        });

        // Transition output changes (Mealy)
        elements.sourceTable.querySelectorAll(".trans-out-select").forEach(sel => {
            sel.addEventListener("change", (e) => {
                const s = e.target.getAttribute("data-state");
                const sym = e.target.getAttribute("data-sym");
                const out = e.target.value;
                const existing = state.sourceMachine.getTransition(s, sym);
                const nextS = existing ? existing.nextState : state.sourceMachine.startState;
                state.sourceMachine.setTransition(s, sym, nextS, out);

                state.visualizerSource.setMachine(state.sourceMachine, "Mealy");
                performConversion();
            });
        });

        // Moore state output changes
        elements.sourceTable.querySelectorAll(".state-output-select").forEach(sel => {
            sel.addEventListener("change", (e) => {
                const s = e.target.getAttribute("data-state");
                const out = e.target.value;
                state.sourceMachine.setStateOutput(s, out);
                state.visualizerSource.setMachine(state.sourceMachine, "Moore");
                performConversion();
            });
        });

        // Delete State
        elements.sourceTable.querySelectorAll(".btn-delete-state").forEach(btn => {
            btn.addEventListener("click", () => {
                const s = btn.getAttribute("data-state");
                if (state.sourceMachine.states.length <= 1) {
                    alert("A state machine must retain at least one state.");
                    return;
                }
                state.sourceMachine.removeState(s);
                syncConfigInputsFromSource();
                renderSourceTable();
                state.visualizerSource.setMachine(state.sourceMachine, isMealy ? "Mealy" : "Moore");
                performConversion();
            });
        });
    }

    /**
     * Render Target Converted Machine Transition Table (Read-Only Matrix)
     */
    function renderTargetTable() {
        const m = state.targetMachine;
        const isMooreTarget = state.mode === "mealy-to-moore";

        if (!m || !m.states) return;

        let html = `<thead><tr>`;
        html += `<th class="th-state">Target State</th>`;

        if (isMooreTarget) {
            html += `<th style="width: 100px;">State Output</th>`;
        }

        m.alphabet.forEach(sym => {
            html += `<th>Input [${sym}]<br><small style="color: var(--text-muted); font-size: 0.7rem;">${isMooreTarget ? 'Next State' : 'Next / Out'}</small></th>`;
        });

        html += `</tr></thead><tbody>`;

        m.states.forEach(stateName => {
            const isStart = stateName === m.startState;
            html += `<tr>`;
            
            // State label
            html += `<td class="td-state">
                <span class="state-badge">
                    ${isStart ? '<span class="start-indicator-icon" title="Target Start State">➔</span>' : ''}
                    <strong style="color: var(--accent-green);">${stateName}</strong>
                </span>
            </td>`;

            // Moore state output
            if (isMooreTarget) {
                const outVal = m.getStateOutput(stateName);
                html += `<td><span class="badge-tag" style="background: rgba(16, 185, 129, 0.2); color: #34d399; font-family: var(--font-mono);">${outVal}</span></td>`;
            }

            // Transitions for each symbol
            m.alphabet.forEach(sym => {
                if (isMooreTarget) {
                    const nextS = m.getTransition(stateName, sym) || "—";
                    html += `<td><code style="color: var(--text-primary); font-weight: 600;">${nextS}</code></td>`;
                } else {
                    const trans = m.getTransition(stateName, sym);
                    const label = trans ? `${trans.nextState} / <span style="color: var(--accent-blue);">${trans.output}</span>` : "—";
                    html += `<td><code style="color: var(--text-primary); font-weight: 600;">${label}</code></td>`;
                }
            });

            html += `</tr>`;
        });

        html += `</tbody>`;
        elements.targetTable.innerHTML = html;

        // Update target badges and counts
        elements.targetStatesCount.textContent = m.states.length;
        elements.targetStartStateDisplay.textContent = m.startState;
        elements.targetStateCountLabel.textContent = `${m.states.length} states`;
    }

    /**
     * Render Conversion Steps Breakdown
     */
    function renderConversionSteps(steps) {
        if (!steps || steps.length === 0) {
            elements.stepsContentContainer.innerHTML = `<p style="color: var(--text-muted);">No conversion steps available.</p>`;
            return;
        }

        let html = "";
        steps.forEach(step => {
            html += `
            <div class="step-box">
                <div class="step-box-title">
                    <span>📌</span>
                    <span>${step.title}</span>
                </div>
                <div class="step-box-desc">${step.description}</div>
                ${step.details && step.details.length > 0 ? `
                    <ul class="step-box-list">
                        ${step.details.map(d => `<li>${d}</li>`).join('')}
                    </ul>
                ` : ''}
            </div>`;
        });

        elements.stepsContentContainer.innerHTML = html;
    }

    /**
     * Execute Conversion Logic
     */
    function performConversion() {
        try {
            if (state.mode === "mealy-to-moore") {
                state.conversionResult = MachineConverter.mealyToMoore(state.sourceMachine);
            } else {
                state.conversionResult = MachineConverter.mooreToMealy(state.sourceMachine);
            }

            state.targetMachine = state.conversionResult.targetMachine;

            // Render Target Visualizer & Table
            const targetType = state.mode === "mealy-to-moore" ? "Moore" : "Mealy";
            state.visualizerTarget.setMachine(state.targetMachine, targetType);
            renderTargetTable();

            // Render Educational Step Breakdown
            renderConversionSteps(state.conversionResult.steps);

            // Re-sync Dual Simulator
            const sourceType = state.mode === "mealy-to-moore" ? "Mealy" : "Moore";
            state.simulator.setMachines(
                state.sourceMachine,
                sourceType,
                state.targetMachine,
                targetType
            );
            state.simulator.setInput(elements.simInputString.value);

        } catch (err) {
            console.error("Conversion error:", err);
            alert("Conversion notice: " + err.message);
        }
    }

    /**
     * Render Sample Input Pills
     */
    function renderSampleInputs(inputs) {
        elements.sampleInputPills.innerHTML = "";
        inputs.forEach(inp => {
            const chip = document.createElement("button");
            chip.className = "preset-chip";
            chip.textContent = inp;
            chip.addEventListener("click", () => {
                elements.simInputString.value = inp;
                state.simulator.setInput(inp);
            });
            elements.sampleInputPills.appendChild(chip);
        });
    }

    /**
     * Simulation Step Change Handler (Updates Visualizer Highlights & Meters)
     */
    function onSimulationStepChange(simData) {
        const { currentStep, totalSteps, isPlaying, currentRecord, history } = simData;

        // Update Play Button text
        elements.btnSimPlay.innerHTML = isPlaying ? `<span>⏸ Pause</span>` : `<span>▶ Play</span>`;

        // Update Step indicator
        elements.simStepIndicator.textContent = `Step: ${currentStep} / ${totalSteps}`;

        if (!currentRecord) {
            elements.sourceOutputStream.innerHTML = `<span class="stream-char text-muted">_</span>`;
            elements.targetOutputStream.innerHTML = `<span class="stream-char text-muted">_</span>`;
            state.visualizerSource.clearHighlights();
            state.visualizerTarget.clearHighlights();
            renderSimulationTrace(history, -1);
            return;
        }

        // Highlight active nodes and edges on visualizers
        state.visualizerSource.setActiveState(
            currentRecord.source.toState,
            currentRecord.source.fromState !== "—" ? {
                from: currentRecord.source.fromState,
                to: currentRecord.source.toState,
                symbol: currentRecord.symbol
            } : null
        );

        state.visualizerTarget.setActiveState(
            currentRecord.target.toState,
            currentRecord.target.fromState !== "—" ? {
                from: currentRecord.target.fromState,
                to: currentRecord.target.toState,
                symbol: currentRecord.symbol
            } : null
        );

        elements.sourceCurrentStateTag.textContent = `Current State: ${currentRecord.source.toState}`;
        elements.targetCurrentStateTag.textContent = `Current State: ${currentRecord.target.toState}`;

        // Dynamic Banner Message
        if (currentStep === 0) {
            elements.equivalenceBannerText.textContent = state.mode === "mealy-to-moore"
                ? "At initial state (t = 0): Moore machine outputs initial symbol. Mealy machine emits on transitions (from t = 1)."
                : "At initial state (t = 0): Source Moore machine emits its initial state output.";
        } else if (currentStep === totalSteps) {
            elements.equivalenceBannerText.textContent = `✅ Full Execution Complete: All ${totalSteps} transition outputs match 100% identically between machines!`;
        } else {
            elements.equivalenceBannerText.textContent = `Step t = ${currentStep}: Input '${currentRecord.symbol}' produced matching output '${currentRecord.target.outputEmitted}'. (Matched ${currentStep} of ${totalSteps} symbols)`;
        }

        // Render Output Streams with styling
        renderStreamMeter(elements.sourceOutputStream, currentRecord.source.accumulatedOutput, state.mode === "moore-to-mealy");
        renderStreamMeter(elements.targetOutputStream, currentRecord.target.accumulatedOutput, state.mode === "mealy-to-moore");

        // Render Simulation Trace Table
        renderSimulationTrace(history, currentStep);
    }

    /**
     * Helper to render colored characters in output stream meters
     */
    function renderStreamMeter(container, outputStr, hasInitialChar) {
        if (!outputStr) {
            container.innerHTML = `<span class="stream-char text-muted" style="color: var(--text-muted);">(waiting for input)</span>`;
            return;
        }

        let html = "";
        for (let i = 0; i < outputStr.length; i++) {
            const char = outputStr[i];
            const isInitial = hasInitialChar && i === 0;
            const isLatest = i === outputStr.length - 1;

            let classes = "stream-char";
            if (isInitial) classes += " initial-char";
            else classes += " matched-char";
            if (isLatest) classes += " active-char";

            html += `<span class="${classes}" title="${isInitial ? 'Initial Moore state output (before input)' : `Step ${hasInitialChar ? i : i + 1} output`}">${char}</span>`;
        }
        container.innerHTML = html;
        container.scrollLeft = container.scrollWidth;
    }

    /**
     * Render the Step Execution Trace Table
     */
    function renderSimulationTrace(history, activeStep) {
        let html = "";
        history.forEach((rec, idx) => {
            const isCurrent = idx === activeStep;
            const isStart = idx === 0;

            let matchBadge = "";
            if (isStart) {
                matchBadge = `<span style="color: var(--accent-amber); font-size: 0.75rem;">Initial State Output</span>`;
            } else {
                const match = rec.source.outputEmitted === rec.target.outputEmitted;
                matchBadge = match
                    ? `<span style="color: var(--accent-green); font-weight: 700;">✓ Identical (${rec.target.outputEmitted})</span>`
                    : `<span style="color: var(--accent-rose); font-weight: 700;">Mismatch</span>`;
            }

            html += `
            <tr class="${isCurrent ? 'current-step-row' : ''}">
                <td><strong>t = ${rec.step}</strong></td>
                <td><code style="font-weight: 700;">${rec.symbol}</code></td>
                <td>${rec.source.fromState !== '—' ? `${rec.source.fromState} ➔ <strong>${rec.source.toState}</strong>` : `Start at <strong>${rec.source.toState}</strong>`}</td>
                <td><code style="color: var(--accent-blue); font-weight: 700;">${rec.source.outputEmitted}</code></td>
                <td>${rec.target.fromState !== '—' ? `${rec.target.fromState} ➔ <strong>${rec.target.toState}</strong>` : `Start at <strong>${rec.target.toState}</strong>`}</td>
                <td><code style="color: var(--accent-green); font-weight: 700;">${rec.target.outputEmitted}</code></td>
                <td>${matchBadge}</td>
            </tr>`;
        });

        elements.simTraceTableBody.innerHTML = html;
    }

    // Connect Simulator step callback
    state.simulator.onStep(onSimulationStepChange);

    /* ==========================================================================
       Event Listeners Setup
       ========================================================================== */

    // Mode Toggle Buttons
    elements.btnMealyToMoore.addEventListener("click", () => {
        if (state.mode === "mealy-to-moore") return;
        state.mode = "mealy-to-moore";
        syncModeLabels();
        updatePresetsDropdown();
        loadPreset("mealy_seq_101");
    });

    elements.btnMooreToMealy.addEventListener("click", () => {
        if (state.mode === "moore-to-mealy") return;
        state.mode = "moore-to-mealy";
        syncModeLabels();
        updatePresetsDropdown();
        loadPreset("moore_seq_101");
    });

    // Preset Select Dropdown
    if (elements.presetSelect) {
        elements.presetSelect.addEventListener("change", (e) => {
            if (e.target.value) {
                loadPreset(e.target.value);
            }
        });
    }

    // Conversion Trigger Buttons
    elements.btnConvertCenter.addEventListener("click", performConversion);
    elements.btnReconvertSource.addEventListener("click", performConversion);

    // Apply Config Bar Changes (States, Alphabet, Outputs)
    elements.btnApplyConfig.addEventListener("click", () => {
        const rawStates = elements.inputStates.value.split(",").map(s => s.trim()).filter(Boolean);
        const rawAlpha = elements.inputAlphabet.value.split(",").map(s => s.trim()).filter(Boolean);
        const rawOutputs = elements.inputOutputs.value.split(",").map(s => s.trim()).filter(Boolean);
        const chosenStart = elements.selectStartState.value;

        if (rawStates.length === 0 || rawAlpha.length === 0) {
            alert("States and Input Alphabet cannot be empty.");
            return;
        }

        const m = state.sourceMachine;
        m.setAlphabet(rawAlpha);
        m.setOutputs(rawOutputs);

        // Update states set
        const currentStates = [...m.states];
        // Remove states not in new list
        currentStates.forEach(s => {
            if (!rawStates.includes(s)) m.removeState(s);
        });
        // Add new states
        rawStates.forEach(s => {
            if (!m.states.includes(s)) {
                if (state.mode === "mealy-to-moore") {
                    m.addState(s);
                } else {
                    m.addState(s, rawOutputs[0] || "0");
                }
            }
        });

        if (rawStates.includes(chosenStart)) {
            m.startState = chosenStart;
        } else {
            m.startState = m.states[0] || "";
        }

        // Fill missing transitions with start state defaults
        for (const s of m.states) {
            for (const a of m.alphabet) {
                if (state.mode === "mealy-to-moore") {
                    if (!m.getTransition(s, a)) {
                        m.setTransition(s, a, m.startState, m.outputs[0] || "0");
                    }
                } else {
                    if (!m.getTransition(s, a)) {
                        m.setTransition(s, a, m.startState);
                    }
                }
            }
        }

        syncConfigInputsFromSource();
        renderSourceTable();
        state.visualizerSource.setMachine(state.sourceMachine, state.mode === "mealy-to-moore" ? "Mealy" : "Moore");
        performConversion();
    });

    // Add State Button
    elements.btnAddState.addEventListener("click", () => {
        let counter = state.sourceMachine.states.length;
        let candidate = `q${counter}`;
        while (state.sourceMachine.states.includes(candidate)) {
            counter++;
            candidate = `q${counter}`;
        }

        if (state.mode === "mealy-to-moore") {
            state.sourceMachine.addState(candidate);
        } else {
            state.sourceMachine.addState(candidate, state.sourceMachine.outputs[0] || "0");
        }

        // Initialize transitions to itself
        for (const sym of state.sourceMachine.alphabet) {
            if (state.mode === "mealy-to-moore") {
                state.sourceMachine.setTransition(candidate, sym, candidate, state.sourceMachine.outputs[0] || "0");
            } else {
                state.sourceMachine.setTransition(candidate, sym, candidate);
            }
        }

        syncConfigInputsFromSource();
        renderSourceTable();
        state.visualizerSource.setMachine(state.sourceMachine, state.mode === "mealy-to-moore" ? "Mealy" : "Moore");
        performConversion();
    });

    // Reset Source Machine
    elements.btnResetDefaultSource.addEventListener("click", () => {
        if (confirm("Reset current source machine back to default preset?")) {
            loadPreset(state.currentPresetId);
        }
    });

    // Tab Switching: Source Card (Table vs Graph)
    elements.btnSourceTabTable.addEventListener("click", () => {
        elements.btnSourceTabTable.classList.add("active");
        elements.btnSourceTabGraph.classList.remove("active");
        elements.sourceTableTab.style.display = "block";
        elements.sourceGraphTab.style.display = "none";
    });

    elements.btnSourceTabGraph.addEventListener("click", () => {
        elements.btnSourceTabGraph.classList.add("active");
        elements.btnSourceTabTable.classList.remove("active");
        elements.sourceTableTab.style.display = "none";
        elements.sourceGraphTab.style.display = "block";
        state.visualizerSource.initCanvasSize();
        state.visualizerSource.autoLayoutNodes();
        state.visualizerSource.render();
    });

    // Tab Switching: Target Card (Table vs Graph)
    elements.btnTargetTabTable.addEventListener("click", () => {
        elements.btnTargetTabTable.classList.add("active");
        elements.btnTargetTabGraph.classList.remove("active");
        elements.targetTableTab.style.display = "block";
        elements.targetGraphTab.style.display = "none";
    });

    elements.btnTargetTabGraph.addEventListener("click", () => {
        elements.btnTargetTabGraph.classList.add("active");
        elements.btnTargetTabTable.classList.remove("active");
        elements.targetTableTab.style.display = "none";
        elements.targetGraphTab.style.display = "block";
        state.visualizerTarget.initCanvasSize();
        state.visualizerTarget.autoLayoutNodes();
        state.visualizerTarget.render();
    });

    // Canvas Zoom & Reset Controls
    elements.btnZoomInSource.addEventListener("click", () => {
        state.visualizerSource.zoom = Math.min(3.0, state.visualizerSource.zoom * 1.2);
        state.visualizerSource.render();
    });
    elements.btnZoomOutSource.addEventListener("click", () => {
        state.visualizerSource.zoom = Math.max(0.4, state.visualizerSource.zoom * 0.8);
        state.visualizerSource.render();
    });
    elements.btnResetViewSource.addEventListener("click", () => {
        state.visualizerSource.autoLayoutNodes();
        state.visualizerSource.resetView();
    });

    elements.btnZoomInTarget.addEventListener("click", () => {
        state.visualizerTarget.zoom = Math.min(3.0, state.visualizerTarget.zoom * 1.2);
        state.visualizerTarget.render();
    });
    elements.btnZoomOutTarget.addEventListener("click", () => {
        state.visualizerTarget.zoom = Math.max(0.4, state.visualizerTarget.zoom * 0.8);
        state.visualizerTarget.render();
    });
    elements.btnResetViewTarget.addEventListener("click", () => {
        state.visualizerTarget.autoLayoutNodes();
        state.visualizerTarget.resetView();
    });

    // Toggle Conversion Steps Section
    elements.stepsCardHeader.addEventListener("click", () => {
        const isCollapsed = elements.stepsContentContainer.style.display === "none";
        elements.stepsContentContainer.style.display = isCollapsed ? "grid" : "none";
        elements.stepsToggleIcon.textContent = isCollapsed ? "▲ Click to Collapse" : "▼ Click to Expand";
    });

    // Simulation Controls
    elements.simInputString.addEventListener("input", (e) => {
        state.simulator.setInput(e.target.value);
    });

    elements.btnSimPlay.addEventListener("click", () => {
        if (state.simulator.isPlaying) {
            state.simulator.pause();
        } else {
            state.simulator.play();
        }
    });

    elements.btnSimStepForward.addEventListener("click", () => {
        state.simulator.stepForward();
    });

    elements.btnSimStepBack.addEventListener("click", () => {
        state.simulator.stepBackward();
    });

    elements.btnSimReset.addEventListener("click", () => {
        state.simulator.reset();
    });

    elements.simSpeed.addEventListener("input", (e) => {
        const val = parseInt(e.target.value, 10);
        const ms = 2000 - val + 200;
        state.simulator.setSpeed(ms);
    });

    // Export JSON
    elements.btnExportJSON.addEventListener("click", () => {
        const payload = {
            exportDate: new Date().toISOString(),
            mode: state.mode,
            sourceMachine: state.sourceMachine.toJSON(),
            targetMachine: state.targetMachine ? state.targetMachine.toJSON() : null
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `automatalab_${state.mode}_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    });

    // Theme Toggle
    elements.btnThemeToggle.addEventListener("click", () => {
        document.body.classList.toggle("light-theme");
        const isLight = document.body.classList.contains("light-theme");
        elements.btnThemeToggle.textContent = isLight ? "☀️" : "🌙";
        state.visualizerSource.render();
        state.visualizerTarget.render();
    });

    // Modal Trigger & Close
    elements.btnInfoModal.addEventListener("click", () => {
        elements.infoModal.classList.add("open");
    });
    elements.btnCloseModal.addEventListener("click", () => {
        elements.infoModal.classList.remove("open");
    });
    elements.infoModal.addEventListener("click", (e) => {
        if (e.target === elements.infoModal) {
            elements.infoModal.classList.remove("open");
        }
    });

    // Initial Launch
    syncModeLabels();
    updatePresetsDropdown();
    loadPreset("mealy_seq_101");
});
