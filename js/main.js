// Main application logic and UI handlers

class ThermodynamicsApp {
    constructor() {
        this.engine = new ThermodynamicsEngine();
        this.renderer = new ChartRenderer();
        
        this.currentDemo = 'pv-ts';
        this.animationId = null;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.showDemo('pv-ts');
        this.updateAllCharts();
    }
    
    setupEventListeners() {
        // Demo navigation
        document.querySelectorAll('.demo-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.showDemo(e.target.dataset.demo);
            });
        });
        
        // P-V & T-s Diagram controls
        this.setupSliderListener('pressure-slider', 'pressure-value', (value) => {
            this.updatePvTsCharts();
        });
        
        this.setupSliderListener('temperature-slider', 'temperature-value', (value) => {
            this.updatePvTsCharts();
        });
        
        // Carnot cycle controls
        this.setupSliderListener('hot-temp-slider', 'hot-temp-value', (value) => {
            this.updateCarnotChart();
        });
        
        this.setupSliderListener('cold-temp-slider', 'cold-temp-value', (value) => {
            this.updateCarnotChart();
        });
        
        // Ideal gas law controls
        this.setupSliderListener('gas-pressure-slider', 'gas-pressure-value', (value) => {
            this.updateIdealGasCharts();
        });
        
        this.setupSliderListener('gas-temperature-slider', 'gas-temperature-value', (value) => {
            this.updateIdealGasCharts();
        });
        
        this.setupSliderListener('gas-moles-slider', 'gas-moles-value', (value) => {
            this.updateIdealGasCharts();
        });
        
        // Phase diagram controls
        this.setupSliderListener('phase-pressure-slider', 'phase-pressure-value', (value) => {
            this.updatePhaseChart();
        });
        
        this.setupSliderListener('phase-temperature-slider', 'phase-temperature-value', (value) => {
            this.updatePhaseChart();
        });
        
        // Heat engine controls
        document.getElementById('cycle-type').addEventListener('change', () => {
            this.updateHeatEngineChart();
        });
        
        this.setupSliderListener('compression-ratio-slider', 'compression-ratio-value', (value) => {
            this.updateHeatEngineChart();
        });
        
        this.setupSliderListener('max-temp-slider', 'max-temp-value', (value) => {
            this.updateHeatEngineChart();
        });
        
        this.setupSliderListener('min-temp-slider', 'min-temp-value', (value) => {
            this.updateHeatEngineChart();
        });
        
        // Entropy controls
        this.setupSliderListener('heat-transfer-slider', 'heat-transfer-value', (value) => {
            this.updateEntropyCharts();
        });
        
        this.setupSliderListener('irreversibility-slider', 'irreversibility-value', (value) => {
            this.updateEntropyCharts();
        });
    }
    
    setupSliderListener(sliderId, valueId, callback) {
        const slider = document.getElementById(sliderId);
        const valueDisplay = document.getElementById(valueId);
        
        if (slider && valueDisplay) {
            slider.addEventListener('input', (e) => {
                let value = parseFloat(e.target.value);
                
                // Handle logarithmic scaling
                if (e.target.classList.contains('log-scale')) {
                    value = Math.pow(10, Math.log10(parseFloat(e.target.min)) + 
                           (Math.log10(parseFloat(e.target.max)) - Math.log10(parseFloat(e.target.min))) * 
                           (value - parseFloat(e.target.min)) / (parseFloat(e.target.max) - parseFloat(e.target.min)));
                }
                
                // Format display value
                if (value < 0.01) {
                    valueDisplay.textContent = value.toExponential(2);
                } else if (value < 1) {
                    valueDisplay.textContent = value.toFixed(3);
                } else if (value < 100) {
                    valueDisplay.textContent = value.toFixed(1);
                } else {
                    valueDisplay.textContent = Math.round(value);
                }
                
                callback(value);
            });
        }
    }
    
    showDemo(demoId) {
        // Hide all demos
        document.querySelectorAll('.demo-section').forEach(section => {
            section.classList.remove('active');
        });
        
        // Show selected demo
        document.getElementById(demoId).classList.add('active');
        
        // Update navigation
        document.querySelectorAll('.demo-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-demo="${demoId}"]`).classList.add('active');
        
        this.currentDemo = demoId;
        
        // Update charts for the new demo
        setTimeout(() => {
            this.updateAllCharts();
        }, 100);
    }
    
    updateAllCharts() {
        switch (this.currentDemo) {
            case 'pv-ts':
                this.updatePvTsCharts();
                break;
            case 'carnot':
                this.updateCarnotChart();
                break;
            case 'ideal-gas':
                this.updateIdealGasCharts();
                break;
            case 'phase-diagram':
                this.updatePhaseChart();
                break;
            case 'heat-engines':
                this.updateHeatEngineChart();
                break;
            case 'entropy':
                this.updateEntropyCharts();
                break;
        }
    }
    
    updatePvTsCharts() {
        const pressure = this.getLogValue('pressure-slider'); // bar
        const temperature = parseFloat(document.getElementById('temperature-slider').value); // K
        
        // Calculate properties
        const volume = this.engine.specificVolume(pressure, temperature);
        const entropy = this.engine.specificEntropy(pressure, temperature);
        const phase = this.engine.getWaterPhase(temperature - 273.15, pressure);
        
        // Update displays
        document.getElementById('volume-display').textContent = volume.toFixed(4) + ' m³/kg';
        document.getElementById('entropy-display').textContent = entropy.toFixed(2) + ' kJ/kg·K';
        document.getElementById('pv-ts-state').textContent = phase.charAt(0).toUpperCase() + phase.slice(1);
        
        // P-V Chart
        this.renderPvChart(pressure, volume);
        
        // T-s Chart
        this.renderTsChart(temperature, entropy);
    }
    
    renderPvChart(currentP, currentV) {
        const result = this.renderer.prepareCanvas('pv-chart');
        if (!result) return;
        
        const { canvas, ctx } = result;
        const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
            ctx, canvas.width, canvas.height,
            { min: 0.0001, max: 1 }, { min: 0.1, max: 100 },
            'Specific Volume (m³/kg)', 'Pressure (bar)'
        );
        
        // Draw isotherms
        const temperatures = [300, 400, 500, 600, 800];
        temperatures.forEach((temp, index) => {
            const isotherm = this.engine.generateIsotherm(temp, 0.0001, 1, 1);
            const points = isotherm.map(p => ({ x: p.V, y: this.engine.paToBar(p.P) }));
            
            this.renderer.drawLine(ctx, points,
                { min: 0.0001, max: 1 }, { min: 0.1, max: 100 },
                margin, plotWidth, plotHeight,
                `hsl(${200 + index * 30}, 70%, 50%)`, 1
            );
        });
        
        // Draw current state point
        this.renderer.drawPoint(ctx, currentV, currentP,
            { min: 0.0001, max: 1 }, { min: 0.1, max: 100 },
            margin, plotWidth, plotHeight, this.renderer.colors.secondary, 8
        );
        
        // Add legend
        this.renderer.addLegend(ctx, [
            { color: this.renderer.colors.secondary, label: 'Current State' },
            { color: 'hsl(200, 70%, 50%)', label: 'Isotherms (300-800K)' }
        ], canvas.width - 150, 50);
    }
    
    renderTsChart(currentT, currentS) {
        const result = this.renderer.prepareCanvas('ts-chart');
        if (!result) return;
        
        const { canvas, ctx } = result;
        const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
            ctx, canvas.width, canvas.height,
            { min: 0, max: 10 }, { min: 250, max: 800 },
            'Specific Entropy (kJ/kg·K)', 'Temperature (K)'
        );
        
        // Draw saturation dome
        const saturationPoints = [];
        for (let T = 273.16; T < 647.1; T += 10) {
            const s_liquid = this.engine.specificEntropy(1, T); // Approximate
            const s_vapor = s_liquid + 5; // Simplified
            saturationPoints.push({ x: s_liquid, y: T });
        }
        
        this.renderer.drawLine(ctx, saturationPoints,
            { min: 0, max: 10 }, { min: 250, max: 800 },
            margin, plotWidth, plotHeight, this.renderer.colors.accent, 2
        );
        
        // Draw current state point
        this.renderer.drawPoint(ctx, currentS, currentT,
            { min: 0, max: 10 }, { min: 250, max: 800 },
            margin, plotWidth, plotHeight, this.renderer.colors.secondary, 8
        );
        
        // Add legend
        this.renderer.addLegend(ctx, [
            { color: this.renderer.colors.secondary, label: 'Current State' },
            { color: this.renderer.colors.accent, label: 'Saturation Line' }
        ], canvas.width - 150, 50);
    }
    
    updateCarnotChart() {
        const hotTemp = parseFloat(document.getElementById('hot-temp-slider').value);
        const coldTemp = parseFloat(document.getElementById('cold-temp-slider').value);
        
        // Ensure cold < hot
        if (coldTemp >= hotTemp) {
            document.getElementById('cold-temp-slider').value = hotTemp - 50;
            return;
        }
        
        const efficiency = this.engine.carnotEfficiency(hotTemp, coldTemp);
        
        // Update displays
        document.getElementById('carnot-efficiency').textContent = (efficiency * 100).toFixed(1) + '%';
        document.getElementById('efficiency-calculation').textContent = 
            `1 - ${coldTemp}/${hotTemp} = ${efficiency.toFixed(3)}`;
        
        this.renderCarnotChart(hotTemp, coldTemp, efficiency);
    }
    
    renderCarnotChart(hotTemp, coldTemp, efficiency) {
        const result = this.renderer.prepareCanvas('carnot-chart');
        if (!result) return;
        
        const { canvas, ctx } = result;
        const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
            ctx, canvas.width, canvas.height,
            { min: 0, max: 8 }, { min: coldTemp - 50, max: hotTemp + 50 },
            'Entropy (kJ/kg·K)', 'Temperature (K)'
        );
        
        // Draw Carnot cycle rectangle
        const cyclePoints = [
            { x: 2, y: coldTemp },
            { x: 6, y: coldTemp },
            { x: 6, y: hotTemp },
            { x: 2, y: hotTemp }
        ];
        
        this.renderer.drawRectangle(ctx, cyclePoints,
            { min: 0, max: 8 }, { min: coldTemp - 50, max: hotTemp + 50 },
            margin, plotWidth, plotHeight, this.renderer.colors.primary, true
        );
        
        // Add process labels
        ctx.fillStyle = this.renderer.colors.text;
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        
        const labelPositions = [
            { x: 4, y: coldTemp - 20, text: '4→1: Isothermal Compression' },
            { x: 7.2, y: (hotTemp + coldTemp) / 2, text: '1→2: Adiabatic' },
            { x: 4, y: hotTemp + 25, text: '2→3: Isothermal Expansion' },
            { x: 0.8, y: (hotTemp + coldTemp) / 2, text: '3→4: Adiabatic' }
        ];
        
        labelPositions.forEach(pos => {
            const canvas_pos = this.renderer.dataToCanvas(pos.x, pos.y,
                { min: 0, max: 8 }, { min: coldTemp - 50, max: hotTemp + 50 },
                margin, plotWidth, plotHeight
            );
            ctx.fillText(pos.text, canvas_pos.x, canvas_pos.y);
        });
        
        // Add efficiency display
        ctx.font = 'bold 24px Arial';
        ctx.fillStyle = this.renderer.colors.accent;
        ctx.fillText(`η = ${(efficiency * 100).toFixed(1)}%`, canvas.width / 2, 40);
    }
    
    updateIdealGasCharts() {
        const pressure = parseFloat(document.getElementById('gas-pressure-slider').value); // Pa
        const temperature = parseFloat(document.getElementById('gas-temperature-slider').value); // K
        const moles = parseFloat(document.getElementById('gas-moles-slider').value);
        
        const volume = this.engine.idealGasVolume(pressure, temperature, moles);
        
        // Update displays
        document.getElementById('gas-volume-display').textContent = volume.toFixed(4) + ' m³';
        
        this.renderGasPvChart(pressure, volume, temperature, moles);
        this.updateGasCylinder(volume);
    }
    
    renderGasPvChart(currentP, currentV, temperature, moles) {
        const result = this.renderer.prepareCanvas('gas-pv-chart');
        if (!result) return;
        
        const { canvas, ctx } = result;
        const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
            ctx, canvas.width, canvas.height,
            { min: 0, max: 0.1 }, { min: 0, max: 1000000 },
            'Volume (m³)', 'Pressure (Pa)'
        );
        
        // Draw current isotherm
        const isotherm = this.engine.generateIsotherm(temperature, 0.001, 0.1, moles);
        const points = isotherm.map(p => ({ x: p.V, y: p.P }));
        
        this.renderer.drawLine(ctx, points,
            { min: 0, max: 0.1 }, { min: 0, max: 1000000 },
            margin, plotWidth, plotHeight, this.renderer.colors.primary, 2
        );
        
        // Draw current state point
        this.renderer.drawPoint(ctx, currentV, currentP,
            { min: 0, max: 0.1 }, { min: 0, max: 1000000 },
            margin, plotWidth, plotHeight, this.renderer.colors.secondary, 8
        );
        
        // Add temperature label
        ctx.fillStyle = this.renderer.colors.text;
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(`T = ${temperature} K`, margin.left + 10, margin.top + 20);
        
        // Add legend
        this.renderer.addLegend(ctx, [
            { color: this.renderer.colors.secondary, label: 'Current State' },
            { color: this.renderer.colors.primary, label: `Isotherm (${temperature}K)` }
        ], canvas.width - 180, 50);
    }
    
    updateGasCylinder(volume) {
        const piston = document.getElementById('piston');
        const gasParticles = document.getElementById('gas-particles');
        
        if (piston && gasParticles) {
            // Scale volume to piston position (0.001 to 0.1 m³ -> 20px to 160px from top)
            const minVolume = 0.001;
            const maxVolume = 0.1;
            const minTop = 20;
            const maxTop = 160;
            
            const normalizedVolume = Math.max(0, Math.min(1, (volume - minVolume) / (maxVolume - minVolume)));
            const pistonTop = minTop + normalizedVolume * (maxTop - minTop);
            
            piston.style.top = pistonTop + 'px';
            gasParticles.style.top = (pistonTop + 15) + 'px';
        }
    }
    
    updatePhaseChart() {
        const pressure = this.getLogValue('phase-pressure-slider'); // bar
        const temperature = parseFloat(document.getElementById('phase-temperature-slider').value); // °C
        
        const phase = this.engine.getWaterPhase(temperature, pressure);
        const description = this.engine.getPhaseDescription(phase);
        
        // Update displays
        document.getElementById('current-phase').textContent = phase.charAt(0).toUpperCase() + phase.slice(1);
        document.getElementById('phase-description').textContent = description;
        
        this.renderPhaseChart(temperature, pressure, phase);
    }
    
    renderPhaseChart(currentT, currentP, phase) {
        const result = this.renderer.prepareCanvas('phase-chart');
        if (!result) return;
        
        const { canvas, ctx } = result;
        const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
            ctx, canvas.width, canvas.height,
            { min: -50, max: 400 }, { min: 0.001, max: 100 },
            'Temperature (°C)', 'Pressure (bar)', true
        );
        
        // Draw phase regions
        this.renderer.drawPhaseRegions(ctx, canvas.width, canvas.height, margin, plotWidth, plotHeight);
        
        // Draw saturation curve
        const saturationCurve = this.engine.generateSaturationCurve();
        this.renderer.drawLine(ctx, saturationCurve,
            { min: -50, max: 400 }, { min: 0.001, max: 100 },
            margin, plotWidth, plotHeight, this.renderer.colors.text, 3
        );
        
        // Draw current state point
        const phaseColors = {
            'solid': '#87CEEB',
            'liquid': '#4169E1',
            'gas': '#FFB6C1',
            'supercritical': '#FF6347'
        };
        
        this.renderer.drawPoint(ctx, currentT, currentP,
            { min: -50, max: 400 }, { min: 0.001, max: 100 },
            margin, plotWidth, plotHeight, phaseColors[phase] || this.renderer.colors.secondary, 10, true
        );
        
        // Add critical point
        this.renderer.drawPoint(ctx, 374, 221,
            { min: -50, max: 400 }, { min: 0.001, max: 100 },
            margin, plotWidth, plotHeight, '#FF0000', 6, true
        );
        
        // Labels
        ctx.fillStyle = this.renderer.colors.text;
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        
        const criticalPos = this.renderer.dataToCanvas(374, 221,
            { min: -50, max: 400 }, { min: 0.001, max: 100 },
            margin, plotWidth, plotHeight, true
        );
        ctx.fillText('Critical Point', criticalPos.x, criticalPos.y - 15);
    }
    
    updateHeatEngineChart() {
        const cycleType = document.getElementById('cycle-type').value;
        const compressionRatio = parseFloat(document.getElementById('compression-ratio-slider').value);
        const maxTemp = parseFloat(document.getElementById('max-temp-slider').value);
        const minTemp = parseFloat(document.getElementById('min-temp-slider').value);
        
        let cycleData;
        
        switch (cycleType) {
            case 'otto':
                cycleData = this.engine.generateOttoCycle(compressionRatio, maxTemp, minTemp);
                break;
            case 'diesel':
                cycleData = this.engine.generateDieselCycle(compressionRatio, maxTemp, minTemp);
                break;
            case 'rankine':
                cycleData = this.engine.generateRankineCycle(maxTemp, minTemp);
                break;
        }
        
        // Update displays
        document.getElementById('cycle-title').textContent = `${cycleType.charAt(0).toUpperCase() + cycleType.slice(1)} Cycle P-V Diagram`;
        document.getElementById('engine-efficiency').textContent = (cycleData.efficiency * 100).toFixed(1) + '%';
        document.getElementById('work-output').textContent = cycleData.work.toFixed(0) + ' kJ/kg';
        document.getElementById('heat-input').textContent = cycleData.heatInput.toFixed(0) + ' kJ/kg';
        
        this.renderEngineChart(cycleData, cycleType);
    }
    
    renderEngineChart(cycleData, cycleType) {
        const result = this.renderer.prepareCanvas('engine-chart');
        if (!result) return;
        
        const { canvas, ctx } = result;
        
        // Determine appropriate ranges based on cycle type
        let vRange, pRange;
        if (cycleType === 'rankine') {
            vRange = { min: 0, max: 15 };
            pRange = { min: 0, max: 6000000 };
        } else {
            vRange = { min: 0, max: 0.01 };
            pRange = { min: 0, max: 5000000 };
        }
        
        const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
            ctx, canvas.width, canvas.height,
            vRange, pRange,
            'Specific Volume (m³/kg)', 'Pressure (Pa)'
        );
        
        // Draw cycle
        const points = cycleData.points.map(p => ({ x: p.V, y: p.P }));
        
        // Fill area under curve
        this.renderer.drawArea(ctx, points, vRange, pRange, margin, plotWidth, plotHeight, this.renderer.colors.primary, 0.3);
        
        // Draw cycle lines
        this.renderer.drawLine(ctx, points.concat([points[0]]), vRange, pRange, margin, plotWidth, plotHeight, this.renderer.colors.primary, 3);
        
        // Draw state points
        points.forEach((point, index) => {
            this.renderer.drawPoint(ctx, point.x, point.y, vRange, pRange, margin, plotWidth, plotHeight, this.renderer.colors.secondary, 6);
            
            // Label points
            const canvas_pos = this.renderer.dataToCanvas(point.x, point.y, vRange, pRange, margin, plotWidth, plotHeight);
            ctx.fillStyle = this.renderer.colors.text;
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText((index + 1).toString(), canvas_pos.x, canvas_pos.y - 15);
        });
        
        // Add efficiency display
        ctx.font = 'bold 20px Arial';
        ctx.fillStyle = this.renderer.colors.accent;
        ctx.textAlign = 'left';
        ctx.fillText(`η = ${(cycleData.efficiency * 100).toFixed(1)}%`, margin.left + 10, margin.top + 30);
        ctx.fillText(`W = ${cycleData.work.toFixed(0)} kJ/kg`, margin.left + 10, margin.top + 55);
    }
    
    updateEntropyCharts() {
        const heatTransfer = parseFloat(document.getElementById('heat-transfer-slider').value);
        const irreversibilityFactor = parseFloat(document.getElementById('irreversibility-slider').value);
        
        const temperature = 300; // Reference temperature
        const entropyGen = this.engine.entropyGeneration(heatTransfer, temperature, irreversibilityFactor);
        
        // Update displays
        document.getElementById('entropy-generation').textContent = entropyGen.toFixed(3) + ' kJ/K';
        document.getElementById('process-type').textContent = irreversibilityFactor < 0.1 ? 'Reversible' : 'Irreversible';
        document.getElementById('efficiency-loss').textContent = (irreversibilityFactor * 20).toFixed(1) + '%';
        
        this.renderEntropyCharts(heatTransfer, temperature, irreversibilityFactor, entropyGen);
    }
    
    renderEntropyCharts(heatTransfer, temperature, irreversibilityFactor, entropyGen) {
        // Reversible process chart
        const result1 = this.renderer.prepareCanvas('reversible-chart');
        if (result1) {
            const { canvas, ctx } = result1;
            const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
                ctx, canvas.width, canvas.height,
                { min: 0, max: 10 }, { min: 250, max: 400 },
                'Entropy (kJ/K)', 'Temperature (K)'
            );
            
            // Draw reversible process line
            const reversiblePoints = [
                { x: 2, y: 280 },
                { x: 6, y: 350 }
            ];
            
            this.renderer.drawLine(ctx, reversiblePoints,
                { min: 0, max: 10 }, { min: 250, max: 400 },
                margin, plotWidth, plotHeight, this.renderer.colors.accent, 4
            );
            
            // Add label
            ctx.fillStyle = this.renderer.colors.text;
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('ΔS = Q/T', canvas.width / 2, 40);
        }
        
        // Irreversible process chart
        const result2 = this.renderer.prepareCanvas('irreversible-chart');
        if (result2) {
            const { canvas, ctx } = result2;
            const { margin, plotWidth, plotHeight } = this.renderer.drawCoordinateSystem(
                ctx, canvas.width, canvas.height,
                { min: 0, max: 10 }, { min: 250, max: 400 },
                'Entropy (kJ/K)', 'Temperature (K)'
            );
            
            // Draw irreversible process - wider, more curved
            const irreversiblePoints = [];
            for (let i = 0; i <= 20; i++) {
                const s = 2 + 4 * i / 20;
                const T_base = 280 + 70 * i / 20;
                const T_spread = irreversibilityFactor * 30 * Math.sin(Math.PI * i / 20);
                irreversiblePoints.push({ x: s, y: T_base + T_spread });
            }
            
            this.renderer.drawLine(ctx, irreversiblePoints,
                { min: 0, max: 10 }, { min: 250, max: 400 },
                margin, plotWidth, plotHeight, this.renderer.colors.warning, 4
            );
            
            // Draw area to show entropy generation
            if (irreversibilityFactor > 0.1) {
                this.renderer.drawArea(ctx, irreversiblePoints,
                    { min: 0, max: 10 }, { min: 250, max: 400 },
                    margin, plotWidth, plotHeight, this.renderer.colors.secondary, 0.2
                );
            }
            
            // Add label
            ctx.fillStyle = this.renderer.colors.text;
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`ΔS = Q/T + ΔS_gen`, canvas.width / 2, 40);
            ctx.fillText(`ΔS_gen = ${entropyGen.toFixed(3)} kJ/K`, canvas.width / 2, 60);
        }
    }
    
    getLogValue(sliderId) {
        const slider = document.getElementById(sliderId);
        if (!slider || !slider.classList.contains('log-scale')) {
            return parseFloat(slider.value);
        }
        
        const value = parseFloat(slider.value);
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        
        return Math.pow(10, Math.log10(min) + (Math.log10(max) - Math.log10(min)) * (value - min) / (max - min));
    }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ThermodynamicsApp();
});