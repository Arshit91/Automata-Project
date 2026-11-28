/**
 * visualizer.js - Interactive HTML5 Canvas Graph Visualizer for Mealy & Moore State Machines
 * Supports draggable nodes, pan/zoom, curved transitions, self-loops, and simulation highlighting.
 */

class FSMVisualizer {
    constructor(canvasId, options = {}) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            throw new Error(`Canvas element #${canvasId} not found`);
        }
        this.ctx = this.canvas.getContext("2d");
        this.options = Object.assign({
            nodeRadius: 28,
            theme: "dark", // 'dark' or 'light'
            isInteractive: true
        }, options);

        this.machine = null;       // MealyMachine or MooreMachine
        this.machineType = "Mealy"; // "Mealy" or "Moore"
        this.nodes = {};           // { stateName: { x, y, vx, vy, isDragging } }
        
        // View transform
        this.pan = { x: 0, y: 0 };
        this.zoom = 1;
        this.isPanning = false;
        this.startPan = { x: 0, y: 0 };

        // Dragging node
        this.draggedNode = null;
        this.dragOffset = { x: 0, y: 0 };

        // Simulation state
        this.activeState = null;
        this.activeTransition = null; // { from, to, symbol }

        this.initCanvasSize();
        this.setupEventListeners();
    }

    initCanvasSize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const width = rect.width || 500;
        const height = rect.height || 360;

        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;
        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;

        this.ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
        this.ctx.scale(dpr, dpr);
        this.width = width;
        this.height = height;
    }

    setMachine(machine, type = "Mealy") {
        this.machine = machine;
        this.machineType = type || (machine instanceof MooreMachine ? "Moore" : "Mealy");
        this.autoLayoutNodes();
        this.resetView();
        this.render();
    }

    setActiveState(state, transition = null) {
        this.activeState = state;
        this.activeTransition = transition;
        this.render();
    }

    clearHighlights() {
        this.activeState = null;
        this.activeTransition = null;
        this.render();
    }

    autoLayoutNodes() {
        if (!this.machine || !this.machine.states || this.machine.states.length === 0) {
            this.nodes = {};
            return;
        }

        const states = this.machine.states;
        const count = states.length;
        const centerX = this.width / 2;
        const centerY = this.height / 2;
        const radius = Math.min(this.width, this.height) * 0.32;

        this.nodes = {};

        if (count === 1) {
            this.nodes[states[0]] = { x: centerX, y: centerY };
        } else if (count === 2) {
            this.nodes[states[0]] = { x: centerX - radius, y: centerY };
            this.nodes[states[1]] = { x: centerX + radius, y: centerY };
        } else {
            // Circular layout
            for (let i = 0; i < count; i++) {
                const angle = (2 * Math.PI * i) / count - Math.PI / 2;
                this.nodes[states[i]] = {
                    x: centerX + radius * Math.cos(angle),
                    y: centerY + radius * Math.sin(angle)
                };
            }
        }
    }

    resetView() {
        this.pan = { x: 0, y: 0 };
        this.zoom = 1;
        this.render();
    }

    setupEventListeners() {
        if (!this.options.isInteractive) return;

        window.addEventListener("resize", () => {
            this.initCanvasSize();
            this.render();
        });

        this.canvas.addEventListener("mousedown", (e) => this.handleMouseDown(e));
        window.addEventListener("mousemove", (e) => this.handleMouseMove(e));
        window.addEventListener("mouseup", (e) => this.handleMouseUp(e));
        this.canvas.addEventListener("wheel", (e) => this.handleWheel(e), { passive: false });
    }

    getCanvasCoordinates(e) {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.clientX - rect.left;
        const clientY = e.clientY - rect.top;
        
        // Transform by zoom and pan
        const x = (clientX - this.pan.x) / this.zoom;
        const y = (clientY - this.pan.y) / this.zoom;
        return { x, y, rawX: clientX, rawY: clientY };
    }

    findNodeAt(x, y) {
        for (const [state, pos] of Object.entries(this.nodes)) {
            const dx = pos.x - x;
            const dy = pos.y - y;
            if (Math.sqrt(dx * dx + dy * dy) <= this.options.nodeRadius + 4) {
                return state;
            }
        }
        return null;
    }

    handleMouseDown(e) {
        const pos = this.getCanvasCoordinates(e);
        const clickedNode = this.findNodeAt(pos.x, pos.y);

        if (clickedNode) {
            this.draggedNode = clickedNode;
            this.dragOffset = {
                x: this.nodes[clickedNode].x - pos.x,
                y: this.nodes[clickedNode].y - pos.y
            };
            this.canvas.style.cursor = "grabbing";
        } else {
            this.isPanning = true;
            this.startPan = {
                x: pos.rawX - this.pan.x,
                y: pos.rawY - this.pan.y
            };
            this.canvas.style.cursor = "move";
        }
    }

    handleMouseMove(e) {
        if (this.draggedNode) {
            const pos = this.getCanvasCoordinates(e);
            this.nodes[this.draggedNode].x = pos.x + this.dragOffset.x;
            this.nodes[this.draggedNode].y = pos.y + this.dragOffset.y;
            this.render();
        } else if (this.isPanning) {
            const rect = this.canvas.getBoundingClientRect();
            const clientX = e.clientX - rect.left;
            const clientY = e.clientY - rect.top;
            this.pan.x = clientX - this.startPan.x;
            this.pan.y = clientY - this.startPan.y;
            this.render();
        } else {
            const pos = this.getCanvasCoordinates(e);
            const hoveredNode = this.findNodeAt(pos.x, pos.y);
            this.canvas.style.cursor = hoveredNode ? "grab" : "default";
        }
    }

    handleMouseUp() {
        this.draggedNode = null;
        this.isPanning = false;
        this.canvas.style.cursor = "default";
    }

    handleWheel(e) {
        e.preventDefault();
        const pos = this.getCanvasCoordinates(e);
        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        const newZoom = Math.max(0.4, Math.min(3.0, this.zoom * zoomFactor));

        // Zoom towards mouse position
        this.pan.x = pos.rawX - (pos.rawX - this.pan.x) * (newZoom / this.zoom);
        this.pan.y = pos.rawY - (pos.rawY - this.pan.y) * (newZoom / this.zoom);
        this.zoom = newZoom;

        this.render();
    }

    render() {
        const ctx = this.ctx;
        ctx.save();
        ctx.clearRect(0, 0, this.width, this.height);

        // Background subtle grid
        this.drawGrid(ctx);

        // Apply pan and zoom
        ctx.translate(this.pan.x, this.pan.y);
        ctx.scale(this.zoom, this.zoom);

        if (!this.machine || !this.machine.states || this.machine.states.length === 0) {
            ctx.restore();
            this.drawEmptyMessage();
            return;
        }

        // Draw transitions (edges)
        this.drawTransitions(ctx);

        // Draw start state arrow
        this.drawStartArrow(ctx);

        // Draw state nodes
        this.drawNodes(ctx);

        ctx.restore();
    }

    drawGrid(ctx) {
        const isDark = document.body.classList.contains("light-theme") ? false : true;
        ctx.fillStyle = isDark ? "#0f172a" : "#f8fafc";
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.04)";
        ctx.lineWidth = 1;
        const gridSize = 30 * this.zoom;
        const startX = this.pan.x % gridSize;
        const startY = this.pan.y % gridSize;

        ctx.beginPath();
        for (let x = startX; x < this.width; x += gridSize) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.height);
        }
        for (let y = startY; y < this.height; y += gridSize) {
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
        }
        ctx.stroke();
    }

    drawEmptyMessage() {
        const ctx = this.ctx;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "14px Inter, system-ui, sans-serif";
        ctx.fillStyle = "#64748b";
        ctx.fillText("No states defined or machine not loaded", this.width / 2, this.height / 2);
        ctx.restore();
    }

    drawStartArrow(ctx) {
        const startState = this.machine.startState;
        if (!startState || !this.nodes[startState]) return;

        const node = this.nodes[startState];
        const r = this.options.nodeRadius;
        const arrowLength = 40;
        const startX = node.x - r - arrowLength;
        const startY = node.y;
        const endX = node.x - r;
        const endY = node.y;

        ctx.strokeStyle = "#38bdf8";
        ctx.fillStyle = "#38bdf8";
        ctx.lineWidth = 2.5;

        // Line
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Arrow head
        this.drawArrowHead(ctx, startX, startY, endX, endY, 8);

        // "Start" label
        ctx.font = "bold 11px Inter, sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText("Start", startX - 5, startY);
    }

    drawTransitions(ctx) {
        // Group transitions between state pairs: key = `${from}__${to}`
        const edgeMap = {};

        for (const fromState of this.machine.states) {
            if (!this.nodes[fromState]) continue;

            for (const sym of this.machine.alphabet) {
                let toState = null;
                let label = "";

                if (this.machineType === "Mealy") {
                    const trans = this.machine.getTransition(fromState, sym);
                    if (trans && trans.nextState) {
                        toState = trans.nextState;
                        label = `${sym} / ${trans.output}`;
                    }
                } else {
                    // Moore
                    toState = this.machine.getTransition(fromState, sym);
                    if (toState) {
                        label = `${sym}`;
                    }
                }

                if (toState && this.nodes[toState]) {
                    const key = `${fromState}__${toState}`;
                    if (!edgeMap[key]) {
                        edgeMap[key] = {
                            from: fromState,
                            to: toState,
                            labels: [],
                            symbols: []
                        };
                    }
                    edgeMap[key].labels.push(label);
                    edgeMap[key].symbols.push(sym);
                }
            }
        }

        // Draw each grouped edge
        for (const [key, edge] of Object.entries(edgeMap)) {
            const isSelfLoop = edge.from === edge.to;
            const reverseKey = `${edge.to}__${edge.from}`;
            const hasReverse = !isSelfLoop && edgeMap[reverseKey] !== undefined;

            const isHighlighted = this.activeTransition &&
                this.activeTransition.from === edge.from &&
                this.activeTransition.to === edge.to;

            if (isSelfLoop) {
                this.drawSelfLoop(ctx, edge, isHighlighted);
            } else {
                this.drawCurvedEdge(ctx, edge, hasReverse, isHighlighted);
            }
        }
    }

    drawSelfLoop(ctx, edge, isHighlighted) {
        const node = this.nodes[edge.from];
        const r = this.options.nodeRadius;
        const loopRadius = 22;

        const loopCenterX = node.x;
        const loopCenterY = node.y - r - loopRadius * 0.8;

        ctx.save();
        ctx.strokeStyle = isHighlighted ? "#f59e0b" : "#64748b";
        ctx.lineWidth = isHighlighted ? 3 : 2;

        ctx.beginPath();
        ctx.arc(loopCenterX, loopCenterY, loopRadius, Math.PI * 0.15, Math.PI * 0.85, true);
        ctx.stroke();

        // Arrow head on return
        const endAngle = Math.PI * 0.85;
        const arrowX = loopCenterX + loopRadius * Math.cos(endAngle);
        const arrowY = loopCenterY + loopRadius * Math.sin(endAngle);
        
        ctx.fillStyle = isHighlighted ? "#f59e0b" : "#64748b";
        this.drawArrowHead(ctx, arrowX + 5, arrowY - 8, arrowX, arrowY, 7);

        // Label
        const labelText = edge.labels.join(", ");
        ctx.font = "bold 11px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = isHighlighted ? "#fbbf24" : "#cbd5e1";

        // Label background pill
        const textWidth = ctx.measureText(labelText).width;
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(loopCenterX - textWidth / 2 - 4, loopCenterY - loopRadius - 16, textWidth + 8, 16);

        ctx.fillStyle = isHighlighted ? "#fbbf24" : "#94a3b8";
        ctx.fillText(labelText, loopCenterX, loopCenterY - loopRadius - 2);

        ctx.restore();
    }

    drawCurvedEdge(ctx, edge, hasReverse, isHighlighted) {
        const fromNode = this.nodes[edge.from];
        const toNode = this.nodes[edge.to];
        const r = this.options.nodeRadius;

        const dx = toNode.x - fromNode.x;
        const dy = toNode.y - fromNode.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist === 0) return;

        const midX = (fromNode.x + toNode.x) / 2;
        const midY = (fromNode.y + toNode.y) / 2;

        // Curvature factor: if bi-directional, curve more. Otherwise slight curve for clarity.
        const normalX = -dy / dist;
        const normalY = dx / dist;
        const curveOffset = hasReverse ? 26 : 14;

        const ctrlX = midX + normalX * curveOffset;
        const ctrlY = midY + normalY * curveOffset;

        // Calculate intersection with circle boundary
        const startAngle = Math.atan2(ctrlY - fromNode.y, ctrlX - fromNode.x);
        const startX = fromNode.x + r * Math.cos(startAngle);
        const startY = fromNode.y + r * Math.sin(startAngle);

        const endAngle = Math.atan2(ctrlY - toNode.y, ctrlX - toNode.x);
        const endX = toNode.x + r * Math.cos(endAngle);
        const endY = toNode.y + r * Math.sin(endAngle);

        ctx.save();
        ctx.strokeStyle = isHighlighted ? "#38bdf8" : "#475569";
        ctx.lineWidth = isHighlighted ? 3 : 2;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        ctx.stroke();

        // Arrow head pointing to endX, endY
        ctx.fillStyle = isHighlighted ? "#38bdf8" : "#475569";
        this.drawArrowHead(ctx, ctrlX, ctrlY, endX, endY, 7);

        // Edge label at curve midpoint: quadratic bezier B(0.5)
        const labelX = 0.25 * startX + 0.5 * ctrlX + 0.25 * endX;
        const labelY = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;

        const labelText = edge.labels.join(", ");
        ctx.font = "bold 11px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Label pill background
        const textWidth = ctx.measureText(labelText).width;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fillRect(labelX - textWidth / 2 - 4, labelY - 8, textWidth + 8, 16);

        ctx.fillStyle = isHighlighted ? "#7dd3fc" : "#e2e8f0";
        ctx.fillText(labelText, labelX, labelY);

        ctx.restore();
    }

    drawArrowHead(ctx, fromX, fromY, toX, toY, headLength) {
        const angle = Math.atan2(toY - fromY, toX - fromX);
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(
            toX - headLength * Math.cos(angle - Math.PI / 6),
            toY - headLength * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
            toX - headLength * Math.cos(angle + Math.PI / 6),
            toY - headLength * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fill();
    }

    drawNodes(ctx) {
        const r = this.options.nodeRadius;

        for (const state of this.machine.states) {
            const node = this.nodes[state];
            if (!node) continue;

            const isStart = state === this.machine.startState;
            const isActive = state === this.activeState;

            ctx.save();

            // Active glowing halo
            if (isActive) {
                ctx.beginPath();
                ctx.arc(node.x, node.y, r + 8, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
                ctx.fill();

                ctx.beginPath();
                ctx.arc(node.x, node.y, r + 4, 0, Math.PI * 2);
                ctx.strokeStyle = "#38bdf8";
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }

            // Node Circle Fill
            ctx.beginPath();
            ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
            ctx.fillStyle = isActive ? "#1e293b" : (isStart ? "#1e2238" : "#1e293b");
            ctx.fill();

            // Node Border
            ctx.strokeStyle = isActive ? "#38bdf8" : (isStart ? "#6366f1" : "#475569");
            ctx.lineWidth = isStart ? 3 : 2;
            ctx.stroke();

            // Inside Text
            if (this.machineType === "Moore") {
                // Moore format: state / output
                const output = this.machine.getStateOutput(state);
                
                // State name
                ctx.font = "bold 13px Inter, sans-serif";
                ctx.fillStyle = isActive ? "#38bdf8" : "#f8fafc";
                ctx.textAlign = "center";
                ctx.textBaseline = "bottom";
                ctx.fillText(state, node.x, node.y - 1);

                // Divider line inside circle
                ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(node.x - r * 0.7, node.y + 1);
                ctx.lineTo(node.x + r * 0.7, node.y + 1);
                ctx.stroke();

                // Output label
                ctx.font = "11px 'JetBrains Mono', monospace";
                ctx.fillStyle = "#a5f3fc";
                ctx.textBaseline = "top";
                ctx.fillText(`out: ${output}`, node.x, node.y + 3);
            } else {
                // Mealy format: state name centered
                ctx.font = "bold 14px Inter, sans-serif";
                ctx.fillStyle = isActive ? "#38bdf8" : "#f8fafc";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(state, node.x, node.y);
            }

            ctx.restore();
        }
    }
}

window.FSMVisualizer = FSMVisualizer;

