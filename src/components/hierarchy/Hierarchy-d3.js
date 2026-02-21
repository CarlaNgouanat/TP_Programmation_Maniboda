import * as d3 from "d3";

class HierarchyD3 {
  margin = { top: 10, right: 10, bottom: 10, left: 10 };

  constructor(el) {
    this.el = el;
  }

  create(config) {
    this.size = config.size;
    this.width = this.size.width - this.margin.left - this.margin.right;
    this.height = this.size.height - this.margin.top - this.margin.bottom;

    this.svg = d3
      .select(this.el)
      .append("svg")
      .attr("width", this.size.width)
      .attr("height", this.size.height)
      .append("g")
      .attr("transform", `translate(${this.margin.left},${this.margin.top})`);
  }

  renderHierarchy(visData, firstLevel, secondLevel, controllerMethods) {
    const rolledUp = d3.rollup(
      visData,
      (v) => v[0],
      (d) => d[firstLevel],
      (d) => d[secondLevel],
    );

    const root = d3
      .hierarchy(rolledUp)
      .sum((d) => (d[1] ? d[1].population : 0))
      .sort((a, b) => b.value - a.value);

    d3
      .treemap()
      .size([this.width, this.height])
      .paddingInner(2)
      .paddingOuter(5)(root);

    const leaf = this.svg
      .selectAll(".leafG")
      .data(root.leaves(), (d) => d.data[1].index);

    const leafEnter = leaf
      .enter()
      .append("g")
      .attr("class", "leafG")
      .on("click", (event, d) => controllerMethods.handleOnClick(d.data[1]));

    leafEnter.append("rect").attr("class", "markerRect").attr("opacity", 0.7);

    const leafMerge = leafEnter.merge(leaf);

    leafMerge
      .transition()
      .duration(1000)
      .attr("transform", (d) => `translate(${d.x0},${d.y0})`);

    leafMerge
      .select("rect")
      .attr("width", (d) => d.x1 - d.x0)
      .attr("height", (d) => d.y1 - d.y0)
      .attr("fill", (d) => {
        const crime = d.data[1].ViolentCrimesPerPop;
        return d3.interpolateRdYlGn(1 - crime);
      });

    leaf.exit().remove();
  }

  // SYNCHRONISATION ET D'AFFICHAGE DU NOM DE LA VILLE + ÉTAT AU CLIC
  highlightSelectedItems(selectedItems) {
    const selectedIds = new Set(selectedItems.map((d) => d.index));

    this.svg.selectAll(".leafG").each(function (d) {
      const isSelected = selectedIds.has(d.data[1].index);
      const group = d3.select(this);

      // Mise à jour visuelle du rectangle
      group
        .select(".markerRect")
        .transition()
        .duration(300)
        .style("stroke", isSelected ? "black" : "none")
        .style("stroke-width", isSelected ? 3 : 0)
        .style("opacity", selectedItems.length === 0 || isSelected ? 0.9 : 0.2);

      // Gestion du label Ville + État
      let label = group.select(".leafLabel");

      if (isSelected) {
        if (label.empty()) {
          label = group
            .append("text")
            .attr("class", "leafLabel")
            .attr("text-anchor", "middle")
            .style("fill", "black")
            .style("font-weight", "bold")
            .style("pointer-events", "none");
        }

        const w = d.x1 - d.x0;
        const h = d.y1 - d.y0;

        const cityName = d.data[1].communityname || "Ville";
        const stateName = d.data[1].state || "??";

        label
          .attr("x", w / 2)
          .attr("y", h / 2)
          .attr("dy", ".35em")
          .style("font-size", Math.min(w / 7, 13) + "px")
          .text(`${cityName} (${stateName})`);
      } else {
        label.remove();
      }
    });
  }

  clear() {
    d3.select(this.el).selectAll("*").remove();
  }
}

export default HierarchyD3;

// 2ème visualisation: Circle Packing
// import * as d3 from "d3";

// class HierarchyD3 {
//   margin = { top: 20, right: 20, bottom: 20, left: 20 };

//   constructor(el) {
//     this.el = el;
//   }

//   create(config) {
//     this.size = config.size;
//     this.width = this.size.width - this.margin.left - this.margin.right;
//     this.height = this.size.height - this.margin.top - this.margin.bottom;

//     this.svg = d3
//       .select(this.el)
//       .append("svg")
//       .attr("width", this.size.width)
//       .attr("height", this.size.height)
//       .append("g")
//       .attr("class", "mainG")
//       .attr("transform", `translate(${this.margin.left},${this.margin.top})`);
//   }

//   renderHierarchy(visData, firstLevel, secondLevel, controllerMethods) {
//     // 1. Transformation des données
//     const rolledUp = d3.rollup(
//       visData,
//       (v) => v[0],
//       (d) => d[firstLevel],
//       (d) => d[secondLevel],
//     );

//     const root = d3
//       .hierarchy(rolledUp)
//       .sum((d) => (d[1] ? d[1].population : 0))
//       .sort((a, b) => b.value - a.value);

//     // 2. Layout Partition (Icicle)

//     d3.partition().size([this.width, this.height]).padding(1)(root);

//     // 3. Dessin des rectangles
//     const nodes = this.svg.selectAll(".nodeG").data(
//       root.descendants().filter((d) => d.depth > 0),
//       (d) => d.data[0] || d.data[1].index,
//     );

//     const nodesEnter = nodes.enter().append("g").attr("class", "nodeG");
//     nodesEnter.append("rect").attr("class", "markerRect");

//     const nodesMerge = nodesEnter.merge(nodes);

//     nodesMerge
//       .transition()
//       .duration(1000)
//       .attr("transform", (d) => `translate(${d.x0},${d.y0})`);

//     nodesMerge
//       .select("rect")
//       .attr("width", (d) => d.x1 - d.x0)
//       .attr("height", (d) => d.y1 - d.y0)
//       .attr("fill", (d) => {
//         if (d.children) return "#ddd"; // Gris pour les États (Parents)
//         const crime = d.data[1].ViolentCrimesPerPop;
//         return d3.interpolateRdYlGn(1 - crime); // Rouge/Vert pour les Villes
//       })
//       .attr("stroke", "white")
//       .attr("opacity", 1);

//     // Interaction clic sur les feuilles (villes)
//     nodesMerge
//       .filter((d) => !d.children)
//       .on("click", (event, d) => controllerMethods.handleOnClick(d.data[1]));

//     nodes.exit().remove();
//   }

//   highlightSelectedItems(selectedItems) {
//     const selectedIds = new Set(selectedItems.map((d) => d.index));
//     this.svg
//       .selectAll(".markerRect")
//       .transition()
//       .duration(300)
//       .style("opacity", (d) => {
//         if (d.children) return 0.5;
//         return selectedItems.length === 0 || selectedIds.has(d.data[1].index)
//           ? 1
//           : 0.1;
//       })
//       .style("stroke", (d) =>
//         !d.children && selectedIds.has(d.data[1].index) ? "#000" : "white",
//       )
//       .style("stroke-width", (d) =>
//         !d.children && selectedIds.has(d.data[1].index) ? "2px" : "1px",
//       );
//   }

//   clear() {
//     d3.select(this.el).selectAll("*").remove();
//   }
// }

// export default HierarchyD3;

//3ème visualisation: Sunburst

// import * as d3 from "d3";

// class HierarchyD3 {
//   margin = { top: 10, right: 10, bottom: 10, left: 10 };

//   constructor(el) {
//     this.el = el;
//   }

//   create(config) {
//     this.size = config.size;
//     this.width = this.size.width - this.margin.left - this.margin.right;
//     this.height = this.size.height - this.margin.top - this.margin.bottom;
//     this.radius = Math.min(this.width, this.height) / 2;

//     this.svg = d3
//       .select(this.el)
//       .append("svg")
//       .attr("width", this.size.width)
//       .attr("height", this.size.height)
//       .append("g")
//       // On place le centre du Sunburst au milieu du conteneur
//       .attr(
//         "transform",
//         `translate(${this.size.width / 2},${this.size.height / 2})`,
//       );
//   }

//   renderHierarchy(visData, firstLevel, secondLevel, controllerMethods) {
//     // 1. Structure des données
//     const rolledUp = d3.rollup(
//       visData,
//       (v) => v[0],
//       (d) => d[firstLevel],
//       (d) => d[secondLevel],
//     );

//     const root = d3
//       .hierarchy(rolledUp)
//       .sum((d) => (d[1] ? d[1].population : 0))
//       .sort((a, b) => b.value - a.value);

//     // 2. Layout Partition
//     d3.partition().size([2 * Math.PI, this.radius])(root);

//     // 3. Générateur d'arcs
//     const arc = d3
//       .arc()
//       .startAngle((d) => d.x0)
//       .endAngle((d) => d.x1)
//       .innerRadius((d) => d.y0)
//       .outerRadius((d) => d.y1);

//     // 4. Dessin des arcs
//     const path = this.svg.selectAll(".nodePath").data(
//       root.descendants().filter((d) => d.depth > 0),
//       (d) => d.data[0] || d.data[1].index,
//     );

//     path.join(
//       (enter) =>
//         enter
//           .append("path")
//           .attr("class", "nodePath markerRect") // On garde markerRect pour le CSS de sélection
//           .attr("d", arc)
//           .style("stroke", "#fff")
//           .style("stroke-width", "0.5px")
//           .on("click", (event, d) => {
//             if (!d.children) controllerMethods.handleOnClick(d.data[1]);
//           })
//           .attr("fill", (d) => {
//             if (d.children) return "#ccc"; // Couleur neutre pour les États
//             const crime = d.data[1].ViolentCrimesPerPop;
//             return d3.interpolateRdYlGn(1 - crime);
//           }),
//       (update) => update.transition().duration(1000).attr("d", arc),
//     );
//   }

//   highlightSelectedItems(selectedItems) {
//     const selectedIds = new Set(selectedItems.map((d) => d.index));

//     this.svg
//       .selectAll(".nodePath")
//       .transition()
//       .duration(300)
//       .style("opacity", (d) => {
//         if (d.children) return 0.5; // Les parents restent visibles
//         return selectedItems.length === 0 || selectedIds.has(d.data[1].index)
//           ? 1
//           : 0.1;
//       })
//       .style("stroke", (d) =>
//         !d.children && selectedIds.has(d.data[1].index) ? "#000" : "#fff",
//       )
//       .style("stroke-width", (d) =>
//         !d.children && selectedIds.has(d.data[1].index) ? "2px" : "0.5px",
//       );
//   }

//   clear() {
//     d3.select(this.el).selectAll("*").remove();
//   }
// }

// export default HierarchyD3;

//4ème visualisation: Icicle Plot
// import * as d3 from "d3";

// class HierarchyD3 {
//   margin = { top: 20, right: 20, bottom: 20, left: 20 };

//   constructor(el) {
//     this.el = el;
//   }

//   create(config) {
//     this.size = config.size;
//     this.width = this.size.width - this.margin.left - this.margin.right;
//     this.height = this.size.height - this.margin.top - this.margin.bottom;

//     this.svg = d3
//       .select(this.el)
//       .append("svg")
//       .attr("width", this.size.width)
//       .attr("height", this.size.height)
//       .append("g")
//       .attr("class", "mainG")
//       .attr("transform", `translate(${this.margin.left},${this.margin.top})`);
//   }

//   renderHierarchy(visData, firstLevel, secondLevel, controllerMethods) {
//     // 1. Transformation des données
//     const rolledUp = d3.rollup(
//       visData,
//       (v) => v[0],
//       (d) => d[firstLevel],
//       (d) => d[secondLevel],
//     );

//     const root = d3
//       .hierarchy(rolledUp)
//       .sum((d) => (d[1] ? d[1].population : 0))
//       .sort((a, b) => b.value - a.value);

//     // 2. Calcul du diamètre et centrage
//     const diameter = Math.min(this.width, this.height);
//     const offsetX = (this.width - diameter) / 2;
//     const offsetY = (this.height - diameter) / 2;

//     d3.pack().size([diameter, diameter]).padding(3)(root);

//     // 3. Dessin
//     // On crée un groupe de centrage pour que le cercle ne soit pas collé à gauche
//     const centerGroup = this.svg.selectAll(".centerGroup").data([null]);
//     const centerGroupMerge = centerGroup
//       .enter()
//       .append("g")
//       .attr("class", "centerGroup")
//       .merge(centerGroup)
//       .attr("transform", `translate(${offsetX},${offsetY})`);

//     const nodes = centerGroupMerge
//       .selectAll(".nodeG")
//       .data(
//         root.descendants(),
//         (d) => d.data[0] || (d.data[1] ? d.data[1].index : "root"),
//       );

//     const nodesEnter = nodes.enter().append("g").attr("class", "nodeG");

//     nodesEnter.append("circle");

//     const nodesMerge = nodesEnter.merge(nodes);

//     nodesMerge
//       .transition()
//       .duration(1000)
//       .attr("transform", (d) => `translate(${d.x},${d.y})`);

//     nodesMerge
//       .select("circle")
//       .attr("class", (d) => (d.children ? "nodeParent" : "leafG markerCircle"))
//       .attr("r", (d) => (d.children ? d.r : Math.max(2.5, d.r))) // Taille min pour visibilité
//       .attr("fill", (d) => {
//         if (d.depth === 0) return "none"; // On cache le cercle racine
//         if (d.children) return "white"; // États en blanc pour plus de clarté

//         const crime = d.data[1].ViolentCrimesPerPop;
//         return d3.interpolateRdYlGn(1 - crime);
//       })
//       .attr("stroke", (d) => (d.depth === 0 ? "none" : "#ccc"))
//       .attr("stroke-width", "1px")
//       .attr("opacity", (d) => (d.children ? 1 : 0.9));

//     // Interaction au clic sur les feuilles uniquement
//     nodesMerge
//       .filter((d) => !d.children)
//       .on("click", (event, d) => controllerMethods.handleOnClick(d.data[1]));

//     nodes.exit().remove();
//   }

//   highlightSelectedItems(selectedItems) {
//     const selectedIds = new Set(selectedItems.map((d) => d.index));
//     this.svg
//       .selectAll(".markerCircle")
//       .transition()
//       .duration(300)
//       .style("opacity", (d) =>
//         selectedItems.length === 0 || selectedIds.has(d.data[1].index)
//           ? 0.9
//           : 0.1,
//       )
//       .style("stroke", (d) =>
//         selectedIds.has(d.data[1].index) ? "#000" : "#ccc",
//       )
//       .style("stroke-width", (d) =>
//         selectedIds.has(d.data[1].index) ? "2px" : "1px",
//       );
//   }

//   clear() {
//     d3.select(this.el).selectAll("*").remove();
//   }
// }

// export default HierarchyD3;
