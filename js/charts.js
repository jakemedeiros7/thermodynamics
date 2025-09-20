// Chart rendering and visualization logic

class ChartRenderer {
    constructor() {
        this.colors = {
            primary: '#3498db',
            secondary: '#e74c3c',
            accent: '#2ecc71',
            warning: '#f39c12',
            background: '#ecf0f1',
            grid: '#bdc3c7',
            text: '#2c3e50'
        };
    }
    
    // Clear and prepare canvas
    prepareCanvas(canvasId, width = null, height = null) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        
        const ctx = canvas.getContext('2d');
        
        // Set size if specified
        if (width && height) {
            canvas.width = width;
            canvas.height = height;
        }
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Set default styles
        ctx.font = '12px Arial';
        ctx.strokeStyle = this.colors.text;
        ctx.fillStyle = this.colors.text;
        
        return { canvas, ctx };
    }
    
    // Draw coordinate system with grid
    drawCoordinateSystem(ctx, width, height, xRange, yRange, xLabel, yLabel, logScale = false) {
        const margin = { top: 30, right: 30, bottom: 50, left: 70 };
        const plotWidth = width - margin.left - margin.right;
        const plotHeight = height - margin.top - margin.bottom;
        
        // Background
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);
        
        // Grid
        ctx.strokeStyle = this.colors.grid;
        ctx.lineWidth = 0.5;
        
        // Vertical grid lines
        for (let i = 0; i <= 10; i++) {
            const x = margin.left + (plotWidth * i / 10);
            ctx.beginPath();
            ctx.moveTo(x, margin.top);
            ctx.lineTo(x, height - margin.bottom);
            ctx.stroke();
        }
        
        // Horizontal grid lines
        for (let i = 0; i <= 10; i++) {
            const y = margin.top + (plotHeight * i / 10);
            ctx.beginPath();
            ctx.moveTo(margin.left, y);
            ctx.lineTo(width - margin.right, y);
            ctx.stroke();
        }
        
        // Axes
        ctx.strokeStyle = this.colors.text;
        ctx.lineWidth = 2;
        
        // X-axis
        ctx.beginPath();
        ctx.moveTo(margin.left, height - margin.bottom);
        ctx.lineTo(width - margin.right, height - margin.bottom);
        ctx.stroke();
        
        // Y-axis
        ctx.beginPath();
        ctx.moveTo(margin.left, margin.top);
        ctx.lineTo(margin.left, height - margin.bottom);
        ctx.stroke();
        
        // Labels
        ctx.fillStyle = this.colors.text;
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        
        // X-axis label
        ctx.fillText(xLabel, width / 2, height - 10);
        
        // Y-axis label
        ctx.save();
        ctx.translate(15, height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(yLabel, 0, 0);
        ctx.restore();
        
        // Tick marks and values
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        
        // X-axis ticks
        for (let i = 0; i <= 5; i++) {
            const x = margin.left + (plotWidth * i / 5);
            const value = xRange.min + (xRange.max - xRange.min) * i / 5;
            
            ctx.beginPath();
            ctx.moveTo(x, height - margin.bottom);
            ctx.lineTo(x, height - margin.bottom + 5);
            ctx.stroke();
            
            let displayValue;
            if (logScale && i > 0) {
                displayValue = Math.pow(10, Math.log10(xRange.min) + (Math.log10(xRange.max) - Math.log10(xRange.min)) * i / 5).toFixed(1);
            } else {
                displayValue = value.toFixed(value < 1 ? 3 : 1);
            }
            
            ctx.fillText(displayValue, x, height - margin.bottom + 18);
        }
        
        // Y-axis ticks
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
            const y = height - margin.bottom - (plotHeight * i / 5);
            const value = yRange.min + (yRange.max - yRange.min) * i / 5;
            
            ctx.beginPath();
            ctx.moveTo(margin.left - 5, y);
            ctx.lineTo(margin.left, y);
            ctx.stroke();
            
            ctx.fillText(value.toFixed(value < 1 ? 3 : 1), margin.left - 8, y + 4);
        }
        
        return { margin, plotWidth, plotHeight };
    }
    
    // Convert data coordinates to canvas coordinates
    dataToCanvas(dataX, dataY, xRange, yRange, margin, plotWidth, plotHeight, logX = false) {
        let canvasX, canvasY;
        
        if (logX && dataX > 0) {
            const logMin = Math.log10(xRange.min);
            const logMax = Math.log10(xRange.max);
            const logX_val = Math.log10(dataX);
            canvasX = margin.left + plotWidth * (logX_val - logMin) / (logMax - logMin);
        } else {
            canvasX = margin.left + plotWidth * (dataX - xRange.min) / (xRange.max - xRange.min);
        }
        
        canvasY = margin.top + plotHeight * (1 - (dataY - yRange.min) / (yRange.max - yRange.min));
        
        return { x: canvasX, y: canvasY };
    }
    
    // Draw a line through points
    drawLine(ctx, points, xRange, yRange, margin, plotWidth, plotHeight, color = this.colors.primary, lineWidth = 2, logX = false) {
        if (points.length === 0) return;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        
        let firstPoint = true;
        for (const point of points) {
            const canvas = this.dataToCanvas(point.x, point.y, xRange, yRange, margin, plotWidth, plotHeight, logX);
            
            if (firstPoint) {
                ctx.moveTo(canvas.x, canvas.y);
                firstPoint = false;
            } else {
                ctx.lineTo(canvas.x, canvas.y);
            }
        }
        
        ctx.stroke();
    }
    
    // Draw a filled area
    drawArea(ctx, points, xRange, yRange, margin, plotWidth, plotHeight, color = this.colors.primary, alpha = 0.3) {
        if (points.length === 0) return;
        
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        
        // Start from bottom-left of first point
        const firstCanvas = this.dataToCanvas(points[0].x, points[0].y, xRange, yRange, margin, plotWidth, plotHeight);
        const firstBottom = this.dataToCanvas(points[0].x, yRange.min, xRange, yRange, margin, plotWidth, plotHeight);
        ctx.moveTo(firstCanvas.x, firstBottom.y);
        
        // Draw through all points
        for (const point of points) {
            const canvas = this.dataToCanvas(point.x, point.y, xRange, yRange, margin, plotWidth, plotHeight);
            ctx.lineTo(canvas.x, canvas.y);
        }
        
        // Close to bottom-right
        const lastCanvas = this.dataToCanvas(points[points.length - 1].x, points[points.length - 1].y, xRange, yRange, margin, plotWidth, plotHeight);
        const lastBottom = this.dataToCanvas(points[points.length - 1].x, yRange.min, xRange, yRange, margin, plotWidth, plotHeight);
        ctx.lineTo(lastCanvas.x, lastBottom.y);
        
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
    
    // Draw a point
    drawPoint(ctx, x, y, xRange, yRange, margin, plotWidth, plotHeight, color = this.colors.secondary, radius = 6, logX = false) {
        const canvas = this.dataToCanvas(x, y, xRange, yRange, margin, plotWidth, plotHeight, logX);
        
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(canvas.x, canvas.y, radius, 0, 2 * Math.PI);
        ctx.fill();
        
        // Add white border
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    
    // Draw rectangle (for Carnot cycle)
    drawRectangle(ctx, points, xRange, yRange, margin, plotWidth, plotHeight, color = this.colors.primary, filled = false) {
        if (points.length !== 4) return;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        
        if (filled) {
            ctx.fillStyle = color;
            ctx.globalAlpha = 0.2;
        }
        
        ctx.beginPath();
        
        for (let i = 0; i < points.length; i++) {
            const point = points[i];
            const canvas = this.dataToCanvas(point.x, point.y, xRange, yRange, margin, plotWidth, plotHeight);
            
            if (i === 0) {
                ctx.moveTo(canvas.x, canvas.y);
            } else {
                ctx.lineTo(canvas.x, canvas.y);
            }
        }
        
        ctx.closePath();
        
        if (filled) {
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }
        
        ctx.stroke();
    }
    
    // Draw phase regions for phase diagram
    drawPhaseRegions(ctx, width, height, margin, plotWidth, plotHeight) {
        // Solid region
        ctx.fillStyle = 'rgba(135, 206, 235, 0.3)'; // Light blue
        ctx.fillRect(margin.left, margin.top, plotWidth * 0.3, plotHeight * 0.7);
        
        // Liquid region
        ctx.fillStyle = 'rgba(65, 105, 225, 0.3)'; // Blue
        ctx.fillRect(margin.left + plotWidth * 0.3, margin.top + plotHeight * 0.3, plotWidth * 0.4, plotHeight * 0.4);
        
        // Gas region
        ctx.fillStyle = 'rgba(255, 182, 193, 0.3)'; // Light pink
        ctx.fillRect(margin.left + plotWidth * 0.7, margin.top, plotWidth * 0.3, plotHeight);
        ctx.fillRect(margin.left, margin.top + plotHeight * 0.7, plotWidth * 0.7, plotHeight * 0.3);
        
        // Labels
        ctx.fillStyle = this.colors.text;
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        
        ctx.fillText('SOLID', margin.left + plotWidth * 0.15, margin.top + plotHeight * 0.35);
        ctx.fillText('LIQUID', margin.left + plotWidth * 0.5, margin.top + plotHeight * 0.5);
        ctx.fillText('GAS', margin.left + plotWidth * 0.85, margin.top + plotHeight * 0.85);
    }
    
    // Add legend
    addLegend(ctx, items, x, y) {
        ctx.font = '12px Arial';
        const itemHeight = 20;
        
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const itemY = y + i * itemHeight;
            
            // Color box
            ctx.fillStyle = item.color;
            ctx.fillRect(x, itemY, 15, 15);
            
            // Text
            ctx.fillStyle = this.colors.text;
            ctx.textAlign = 'left';
            ctx.fillText(item.label, x + 20, itemY + 12);
        }
    }
}