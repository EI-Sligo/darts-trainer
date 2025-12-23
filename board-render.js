// Generates an interactive SVG Dartboard
export const boardRender = {
    init: function(containerId, clickCallback) {
        const container = document.getElementById(containerId);
        container.innerHTML = ''; // Clear previous
        
        // SVG Settings
        const size = 300;
        const center = size / 2;
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
        svg.style.width = "100%";
        svg.style.height = "100%";

        // Radii for rings
        const r = { bull: 6, outer: 15, inner: 80, treble: 90, outerSingle: 140, double: 150 };
        const numbers = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

        // Helper to create a segment slice
        const createSlice = (deg, id, value, type, innerR, outerR, color) => {
            const path = document.createElementNS(ns, "path");
            const startAngle = (deg - 9) * (Math.PI / 180);
            const endAngle = (deg + 9) * (Math.PI / 180);
            
            const x1 = center + innerR * Math.cos(startAngle);
            const y1 = center + innerR * Math.sin(startAngle);
            const x2 = center + outerR * Math.cos(startAngle);
            const y2 = center + outerR * Math.sin(startAngle);
            const x3 = center + outerR * Math.cos(endAngle);
            const y3 = center + outerR * Math.sin(endAngle);
            const x4 = center + innerR * Math.cos(endAngle);
            const y4 = center + innerR * Math.sin(endAngle);

            const d = `M ${x1} ${y1} L ${x2} ${y2} A ${outerR} ${outerR} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${innerR} ${innerR} 0 0 0 ${x1} ${y1} Z`;
            path.setAttribute("d", d);
            path.setAttribute("fill", color);
            path.setAttribute("stroke", "#333");
            path.setAttribute("stroke-width", "1");
            path.style.cursor = "pointer";
            path.onclick = () => clickCallback({ id, value, type });
            svg.appendChild(path);
        };

        // Draw Segments
        numbers.forEach((num, i) => {
            const angle = (i * 18) - 90;
            const isBlack = i % 2 === 1;
            createSlice(angle, `D${num}`, num * 2, 'double', r.outerSingle, r.double, isBlack ? "#e63946" : "#00e676");
            createSlice(angle, `S${num}_out`, num, 'single', r.treble, r.outerSingle, isBlack ? "black" : "#f1faee");
            createSlice(angle, `T${num}`, num * 3, 'treble', r.inner, r.treble, isBlack ? "#e63946" : "#00e676");
            createSlice(angle, `S${num}_in`, num, 'single', r.outer, r.inner, isBlack ? "black" : "#f1faee");
        });

        // Draw Bullseye
        const drawCircle = (rad, val, id, color) => {
            const circle = document.createElementNS(ns, "circle");
            circle.setAttribute("cx", center);
            circle.setAttribute("cy", center);
            circle.setAttribute("r", rad);
            circle.setAttribute("fill", color);
            circle.onclick = () => clickCallback({ id, value: val, type: 'bull' });
            svg.appendChild(circle);
        };
        drawCircle(r.outer, 25, "OuterBull", "#00e676");
        drawCircle(r.bull, 50, "Bull", "#e63946");

        container.appendChild(svg);
    }
};