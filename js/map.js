// Use the catalogue for labels and descriptions, and the map file only for coordinates.
Promise.all([loadQuizData(), fetchData('data/systems_map.json')]).then(([{systems}, points]) => {
    const byName = new Map(points.map(point => [point.name, point]));
    const data = systems.map(system => {
        const point = byName.get(system.name);
        if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) {
            throw new Error('Invalid map coordinates');
        }
        return { ...system, x: point.x, y: point.y };
    });
    const container = document.getElementById('map-container');
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Create SVG
    const svg = d3.select("#map-container")
        .append("svg")
        .attr("viewBox", [0, 0, width, height])
        .attr("preserveAspectRatio", "xMidYMid meet");

    // Create a group for the zoomable content
    const g = svg.append("g");

    // Define zoom behavior
    const zoom = d3.zoom()
        .scaleExtent([0.1, 5])
        .on("zoom", (event) => {
            g.attr("transform", event.transform);
        });

    svg.call(zoom);

    // Use a single color for all nodes
    const nodeColor = "var(--primary-color)";

    // Scales
    const padding = 50;
    const minDim = Math.min(width, height);
    const spreadFactor = 2.0;
    const mapSize = minDim * spreadFactor;

    const xRangeStart = (width - mapSize) / 2 + padding;
    const xRangeEnd = (width + mapSize) / 2 - padding;

    const yRangeStart = (height + mapSize) / 2 - padding;
    const yRangeEnd = (height - mapSize) / 2 + padding;

    const xScale = d3.scaleLinear()
        .domain([-120, 120])
        .range([xRangeStart, xRangeEnd]);

    const yScale = d3.scaleLinear()
        .domain([-120, 120])
        .range([yRangeStart, yRangeEnd]);

    // Tooltip
    const tooltip = d3.select("#tooltip");

    // Draw nodes
    const nodes = g.selectAll(".node")
        .data(data)
        .enter()
        .append("g")
        .attr("class", "node")
        .attr("transform", d => `translate(${xScale(d.x)},${yScale(d.y)})`);

    // Circles
    nodes.append("circle")
        .attr("r", 12)
        .attr("class", "system-node")
        .attr("fill", nodeColor)
        .attr("stroke", "#fff")
        .attr("stroke-width", 1.5)
        .on("mouseover", function (event, d) {
            d3.select(this).attr("r", 16);

            // Build tooltip content
            const tooltipHtml = `
                <h3>${d.name}</h3>
                <p style="margin-top:0.5rem; font-size: 0.85rem;">${d.description}</p>
            `;

            tooltip.style("opacity", 1).html(tooltipHtml);

            // Get tooltip dimensions and container offset
            const tooltipNode = tooltip.node();
            const tooltipRect = tooltipNode.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();

            let left = event.clientX - containerRect.left + 15;
            let top = event.clientY - containerRect.top - 28;

            if (left + tooltipRect.width > containerRect.width) {
                left = event.clientX - containerRect.left - tooltipRect.width - 15;
            }
            if (top + tooltipRect.height > containerRect.height) {
                top = event.clientY - containerRect.top - tooltipRect.height - 15;
            }
            if (top < 0) {
                top = event.clientY - containerRect.top + 15;
            }

            tooltip.style("left", left + "px")
                .style("top", top + "px");
        })
        .on("mouseout", function () {
            d3.select(this).attr("r", 12);
            tooltip.style("opacity", 0);
        })
        .on("click", function (event, d) {
            const systemId = getSystemSlug(d.name);
            window.location.href = `explore.html#${systemId}`;
        });

    // Labels
    nodes.append("text")
        .attr("class", "system-label")
        .attr("y", 28)
        .each(function (d) {
            const words = d.name.split(/\s+/);
            const text = d3.select(this);
            if (words.length === 1) {
                text.text(words[0]);
            } else {
                text.append("tspan")
                    .attr("x", 0)
                    .attr("dy", "0em")
                    .text(words[0]);

                for (let i = 1; i < words.length; i++) {
                    text.append("tspan")
                        .attr("x", 0)
                        .attr("dy", "1.2em")
                        .text(words[i]);
                }
            }
        });

    // Zoom controls
    document.getElementById('zoom-in').addEventListener('click', () => {
        svg.transition().call(zoom.scaleBy, 1.2);
    });

    document.getElementById('zoom-out').addEventListener('click', () => {
        svg.transition().call(zoom.scaleBy, 0.8);
    });

    document.getElementById('zoom-reset').addEventListener('click', () => {
        svg.transition().call(zoom.transform, d3.zoomIdentity);
    });

}).catch(showLoadError);
