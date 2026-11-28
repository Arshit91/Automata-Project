# AutomataLab: Mealy ⇄ Moore Machine Converter

A modern, interactive web application for **Formal Languages and Automata Theory**, providing bidirectional conversion between **Mealy** and **Moore** finite state machines while mathematically preserving and visually verifying output behavior.

---

## 🌟 Key Features

1. **Bidirectional Conversion**:
   - **Mealy ➔ Moore**: Analyzes incoming transition outputs, splits states with multiple outputs ($q \to q_y$), resolves start state requirements, and maps transitions.
   - **Moore ➔ Mealy**: Maps state outputs directly onto transition functions while preserving identical state graphs.

2. **Output Behavior Preservation & Verification**:
   - **Theoretical Guarantee**: For any input string of length $n$, the Mealy machine outputs $n$ symbols, and the Moore machine outputs $n+1$ symbols (including the initial output at $t=0$). Ignoring the initial step, the output stream matches $100\%$ identically!
   - **Live Synchronized Simulator**: Enter any arbitrary input sequence (or pick from sample presets) to step through both machines side-by-side with animated state highlighting and output stream matching.

3. **Interactive Graph Visualizer**:
   - HTML5 Canvas state diagrams with circular/polygon layouts.
   - Drag-and-drop state nodes with smooth coordinates updates.
   - Curved quadratic Bezier edges to prevent bidirectional overlap.
   - Self-loop detection and rendering.
   - Pan and zoom support with controls.
   - Active state glowing halos during simulation.

4. **Dynamic Transition Table Editor**:
   - Add/remove states and customize input/output alphabets.
   - Live dropdown matrix editing with instant reconversion.

5. **Curated Textbook Automata Presets**:
   - *Sequence Detector '101' (Overlapping)*
   - *1's Complement Inverter*
   - *2's Complement Generator (LSB first)*
   - *Even Parity Checker*
   - *Moore Modulo-3 Counter*

6. **Zero Dependencies**:
   - Built entirely with vanilla HTML5, CSS3, and modern JavaScript.
   - Runs directly in any web browser without needing Node.js, Python, or package managers.

---

## 🚀 How to Run

1. Simply double-click **`index.html`** or right-click and choose **Open with &gt; Google Chrome / Microsoft Edge / Firefox**.
2. Or open it in PowerShell / terminal:
   ```powershell
   Start-Process "index.html"
   ```

---

## 📁 Project Structure

```
Automata proj/
├── index.html          # Main application layout, cards, and modal dialogs
├── css/
│   └── style.css       # Responsive dark/light theme, glassmorphism styling
├── js/
│   ├── models.js       # Formal classes for MealyMachine and MooreMachine
│   ├── converter.js    # Theoretical Mealy ⇄ Moore conversion algorithms & steps
│   ├── visualizer.js   # HTML5 Canvas graph visualizer with drag/pan/zoom
│   ├── simulator.js    # Synchronized dual-execution tracer & verifier
│   ├── presets.js      # Classic automata presets library
│   └── app.js          # Main UI orchestrator and event handlers
└── README.md           # Documentation & user guide
```

---

## 📚 Mathematical Conversion Principles

### 1. Mealy to Moore Conversion
- **Input**: Mealy Machine $M = (Q, \Sigma, \Gamma, \delta, \lambda, q_0)$
- **Output**: Moore Machine $M' = (Q', \Sigma, \Gamma, \delta', \lambda', q_0')$
- **Procedure**:
  1. For each state $q \in Q$, find incoming output set:
     $$In(q) = \{ \lambda(p, a) \mid \delta(p, a) = q, p \in Q, a \in \Sigma \}$$
  2. If state $q$ has incoming outputs $\{o_1, o_2, \dots, o_k\}$, split $q$ into states $q_{o_1}, q_{o_2}, \dots, q_{o_k}$ with $\lambda'(q_{o_i}) = o_i$.
  3. If $q_0$ receives incoming transitions, create $q_{0,\text{start}}$ with default output.
  4. For all transitions: $\delta'(q_y, a) = p_o$ where $\delta(q, a) = p$ and $\lambda(q, a) = o$.

### 2. Moore to Mealy Conversion
- **Input**: Moore Machine $M = (Q, \Sigma, \Gamma, \delta, \lambda, q_0)$
- **Output**: Mealy Machine $M' = (Q, \Sigma, \Gamma, \delta, \lambda', q_0)$
- **Procedure**:
  1. States and transitions remain identical: $Q' = Q$ and $\delta' = \delta$.
  2. For every transition $(q, a) \to p$, set transition output to the Moore target state output:
     $$\lambda'(q, a) = \lambda(p)$$

