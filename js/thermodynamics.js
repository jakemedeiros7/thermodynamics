// Thermodynamics calculations and physics engine

class ThermodynamicsEngine {
    constructor() {
        // Universal gas constant
        this.R = 8.314; // J/(mol·K)
        this.R_specific = 287; // J/(kg·K) for air
        
        // Water properties for phase diagram
        this.water = {
            criticalTemp: 647.1, // K
            criticalPressure: 220.64, // bar
            tripleTemp: 273.16, // K
            triplePressure: 0.00611, // bar
        };
        
        // Specific heat ratios
        this.gamma = {
            air: 1.4,
            steam: 1.3,
            monatomic: 1.67
        };
    }
    
    // Ideal Gas Law calculations
    idealGasVolume(pressure, temperature, moles) {
        // PV = nRT, solve for V
        return (moles * this.R * temperature) / pressure;
    }
    
    // Convert pressure from Pa to bar
    paToBar(pressure) {
        return pressure / 100000;
    }
    
    // Convert pressure from bar to Pa
    barToPa(pressure) {
        return pressure * 100000;
    }
    
    // Determine phase of water based on temperature and pressure
    getWaterPhase(tempC, pressureBar) {
        const tempK = tempC + 273.15;
        
        // Convert to more convenient units for calculations
        const logP = Math.log10(pressureBar);
        const invT = 1000 / tempK;
        
        // Simplified phase boundaries for water
        // Sublimation curve (solid-vapor)
        const sublimationLogP = 9.550426 - 5723.265/tempK + 3.53068*Math.log(tempK) - 0.00728332*tempK;
        
        // Saturation curve (liquid-vapor) - Antoine equation approximation
        const saturationLogP = 8.07131 - 1730.63/(tempK - 39.724);
        
        // Melting curve (solid-liquid) - simplified linear approximation
        const meltingPressure = 1 + (tempC + 10) * 0.1; // Very rough approximation
        
        if (tempK < 273.16) {
            // Below triple point temperature
            if (pressureBar > Math.pow(10, sublimationLogP)) {
                return 'solid';
            } else {
                return 'gas';
            }
        } else if (tempK > this.water.criticalTemp) {
            // Above critical temperature
            return 'supercritical';
        } else {
            // Between triple point and critical point
            if (pressureBar > Math.pow(10, saturationLogP)) {
                return 'liquid';
            } else {
                return 'gas';
            }
        }
    }
    
    // Get phase description for display
    getPhaseDescription(phase) {
        const descriptions = {
            'solid': 'Water exists as ice at these conditions.',
            'liquid': 'Water exists as a liquid at these conditions.',
            'gas': 'Water exists as water vapor (gas) at these conditions.',
            'supercritical': 'Water exists as a supercritical fluid - no distinction between liquid and gas phases.'
        };
        return descriptions[phase] || 'Unknown phase';
    }
    
    // Calculate Carnot efficiency
    carnotEfficiency(hotTemp, coldTemp) {
        return 1 - (coldTemp / hotTemp);
    }
    
    // Otto cycle calculations
    ottoCycleEfficiency(compressionRatio, gamma = 1.4) {
        return 1 - Math.pow(compressionRatio, -(gamma - 1));
    }
    
    // Diesel cycle calculations  
    dieselCycleEfficiency(compressionRatio, cutoffRatio, gamma = 1.4) {
        const term1 = 1 - Math.pow(compressionRatio, -(gamma - 1));
        const term2 = (Math.pow(cutoffRatio, gamma) - 1) / (gamma * (cutoffRatio - 1));
        return 1 - term1 * term2;
    }
    
    // Rankine cycle efficiency (simplified)
    rankineCycleEfficiency(maxTemp, minTemp) {
        // Simplified approximation based on Carnot efficiency with practical factors
        const carnotEff = this.carnotEfficiency(maxTemp, minTemp);
        return carnotEff * 0.85; // Account for real-world losses
    }
    
    // Calculate entropy generation for irreversible processes
    entropyGeneration(heatTransfer, temperature, irreversibilityFactor) {
        // Base entropy change for reversible process
        const deltaS_reversible = heatTransfer / temperature;
        
        // Additional entropy generation due to irreversibility
        const deltaS_irreversible = irreversibilityFactor * deltaS_reversible * 0.5;
        
        return deltaS_irreversible;
    }
    
    // Calculate specific volume for water/steam (simplified)
    specificVolume(pressure, temperature) {
        // Very simplified - use ideal gas for vapor region
        const pressurePa = this.barToPa(pressure);
        const phase = this.getWaterPhase(temperature - 273.15, pressure);
        
        if (phase === 'liquid' || phase === 'solid') {
            return 0.001; // Approximate specific volume of liquid water (m³/kg)
        } else {
            // Use steam tables approximation for vapor
            return (this.R_specific * temperature) / pressurePa;
        }
    }
    
    // Calculate specific entropy for water/steam (simplified)
    specificEntropy(pressure, temperature) {
        // Simplified entropy calculation
        const T0 = 273.15; // Reference temperature
        const phase = this.getWaterPhase(temperature - 273.15, pressure);
        
        if (phase === 'liquid') {
            // Liquid entropy (simplified)
            return 4.18 * Math.log(temperature / T0); // kJ/kg·K
        } else {
            // Vapor entropy (simplified)
            const s_liquid = 4.18 * Math.log(373.15 / T0);
            const s_vaporization = 6.0; // Approximate latent heat contribution
            const s_superheat = 2.0 * Math.log(temperature / 373.15);
            return s_liquid + s_vaporization + s_superheat;
        }
    }
    
    // Generate Otto cycle points for P-V diagram
    generateOttoCycle(compressionRatio, maxTemp, minTemp, volume1 = 0.001) {
        const gamma = this.gamma.air;
        const R = this.R_specific;
        
        // State points
        const V1 = volume1;
        const V2 = V1 / compressionRatio;
        const V3 = V2;
        const V4 = V1;
        
        // Assuming initial conditions
        const P1 = 101325; // 1 atm
        const T1 = minTemp;
        
        // Isentropic compression (1->2)
        const P2 = P1 * Math.pow(compressionRatio, gamma);
        const T2 = T1 * Math.pow(compressionRatio, gamma - 1);
        
        // Constant volume heat addition (2->3)
        const P3 = P2 * (maxTemp / T2);
        const T3 = maxTemp;
        
        // Isentropic expansion (3->4)
        const P4 = P3 * Math.pow(1/compressionRatio, gamma);
        const T4 = T3 * Math.pow(1/compressionRatio, gamma - 1);
        
        return {
            points: [
                {V: V1, P: P1, T: T1},
                {V: V2, P: P2, T: T2},
                {V: V3, P: P3, T: T3},
                {V: V4, P: P4, T: T4}
            ],
            efficiency: this.ottoCycleEfficiency(compressionRatio, gamma),
            work: this.calculateCycleWork([
                {V: V1, P: P1},
                {V: V2, P: P2},
                {V: V3, P: P3},
                {V: V4, P: P4}
            ]),
            heatInput: R * (T3 - T2) / 1000 // kJ/kg
        };
    }
    
    // Generate Diesel cycle points
    generateDieselCycle(compressionRatio, maxTemp, minTemp, volume1 = 0.001) {
        const gamma = this.gamma.air;
        const R = this.R_specific;
        
        const V1 = volume1;
        const V2 = V1 / compressionRatio;
        
        const P1 = 101325;
        const T1 = minTemp;
        
        // Isentropic compression (1->2)
        const P2 = P1 * Math.pow(compressionRatio, gamma);
        const T2 = T1 * Math.pow(compressionRatio, gamma - 1);
        
        // Constant pressure heat addition (2->3)
        const P3 = P2;
        const T3 = maxTemp;
        const V3 = V2 * (T3 / T2);
        const cutoffRatio = V3 / V2;
        
        // Isentropic expansion (3->4)
        const V4 = V1;
        const P4 = P3 * Math.pow(V3/V4, gamma);
        const T4 = T3 * Math.pow(V3/V4, gamma - 1);
        
        return {
            points: [
                {V: V1, P: P1, T: T1},
                {V: V2, P: P2, T: T2},
                {V: V3, P: P3, T: T3},
                {V: V4, P: P4, T: T4}
            ],
            efficiency: this.dieselCycleEfficiency(compressionRatio, cutoffRatio, gamma),
            work: this.calculateCycleWork([
                {V: V1, P: P1},
                {V: V2, P: P2},
                {V: V3, P: P3},
                {V: V4, P: P4}
            ]),
            heatInput: R * gamma * (T3 - T2) / (gamma - 1) / 1000 // kJ/kg
        };
    }
    
    // Generate Rankine cycle points (simplified)
    generateRankineCycle(maxTemp, minTemp, maxPressure = 5000000, minPressure = 10000) {
        // Simplified Rankine cycle with 4 ideal processes
        const points = [
            {V: 0.001, P: minPressure, T: minTemp}, // Saturated liquid
            {V: 0.001, P: maxPressure, T: minTemp + 5}, // Compressed liquid
            {V: 0.1, P: maxPressure, T: maxTemp}, // Superheated steam
            {V: 10, P: minPressure, T: minTemp + 50} // Wet steam
        ];
        
        return {
            points: points,
            efficiency: this.rankineCycleEfficiency(maxTemp, minTemp),
            work: this.calculateCycleWork(points),
            heatInput: 2500 // Approximate kJ/kg for steam
        };
    }
    
    // Calculate work done in a thermodynamic cycle
    calculateCycleWork(points) {
        let work = 0;
        for (let i = 0; i < points.length; i++) {
            const current = points[i];
            const next = points[(i + 1) % points.length];
            
            // Trapezoidal integration for work calculation
            work += 0.5 * (current.P + next.P) * (next.V - current.V);
        }
        return Math.abs(work) / 1000; // Convert to kJ/kg
    }
    
    // Generate isotherm curve for ideal gas
    generateIsotherm(temperature, minVolume, maxVolume, moles = 1) {
        const points = [];
        const numPoints = 100;
        
        for (let i = 0; i <= numPoints; i++) {
            const volume = minVolume + (maxVolume - minVolume) * i / numPoints;
            const pressure = (moles * this.R * temperature) / volume;
            points.push({V: volume, P: pressure});
        }
        
        return points;
    }
    
    // Generate saturation curve for phase diagram
    generateSaturationCurve() {
        const points = [];
        const numPoints = 100;
        
        for (let i = 0; i <= numPoints; i++) {
            const temp = 273.16 + (647.1 - 273.16) * i / numPoints; // From triple point to critical point
            
            // Antoine equation for water vapor pressure
            const logP = 8.07131 - 1730.63/(temp - 39.724);
            const pressure = Math.pow(10, logP) / 1000; // Convert to bar
            
            if (pressure > 0 && pressure < 221) {
                points.push({T: temp - 273.15, P: pressure}); // Convert to Celsius
            }
        }
        
        return points;
    }
}