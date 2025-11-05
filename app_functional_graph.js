chart = {

// --- LOAD DATA ---
const data = await FileAttachment("ecommerce_site_structure_with_comments.json").json();

// --- BUILD TREE STRUCTURE ---
const roots = Array.isArray(data) ? data : [data];

// --- SETUP ---
const width = 1200;
const dx = 20;
const dy = 200;
const treeLayout = d3.tree().nodeSize([dx, dy]);
const color = d3.scaleOrdinal(d3.schemeTableau10);

// Build a node map for lookup
const nodes = new Map();
(function collect(node, parent = null) {
  if (!node.id) return;
  nodes.set(node.id, { ...node, parent: parent ? parent.id : null });
  if (node.children) node.children.forEach(child => collect(child, node));
})({ id: "root", children: roots }, null);

// --- SVG GRAPH ---
const svg = d3.create("svg")
  .attr("width", width)
  .attr("height", 400)
  .attr("viewBox", [0, 0, width, 200])
  .attr("style", "font: 12px sans-serif; background: #fafafa;")
  .call(d3.zoom().scaleExtent([0.5, 3]).on("zoom", (event) => {
    g.attr("transform", event.transform);
  }));

const g = svg.append("g").attr("transform", "translate(50,50)");

let yOffset = 0;

// --- INFO PANE ---
const infoPane = d3.create("div")
  .attr("id", "info-pane")
  .style("margin-top", "10px")
  .style("padding", "10px")
  .style("border-top", "1px solid #ccc")
  .style("font-family", "sans-serif")
  .style("font-size", "13px")
  .style("background", "#fff");

function updateInfoPane(d) {
  const parentName = d.data.parent && nodes.get(d.data.parent)
    ? nodes.get(d.data.parent).name
    : "None";
  const nextName = d.data.next && nodes.get(d.data.next)
    ? nodes.get(d.data.next).name
    : "None";
  const commentText = d.data.comment || "No comment.";

  infoPane.html(`
    <strong>Page Name:</strong> ${d.data.name}<br>
    <strong>Type:</strong> ${d.data.type}<br>
    <strong>Parent:</strong> ${parentName}<br>
    <strong>Next Page:</strong> ${nextName}<br>
    <strong>Children:</strong> ${(d.children || []).map(c => c.data.name).join(", ") || "None"}<br>
    <strong>Comment:</strong> ${commentText}
  `);
}

// --- DRAW EACH TREE ---
for (const rootNode of roots) {
  const hierarchy = d3.hierarchy(rootNode, d => d.children);
  const tree = treeLayout(hierarchy);

  tree.each(d => { d.y += yOffset; });
  yOffset += 400;

  // Links
  g.append("g")
    .selectAll("path")
    .data(tree.links())
    .join("path")
    .attr("fill", "none")
    .attr("stroke", "#555")
    .attr("stroke-opacity", 0.5)
    .attr("stroke-width", 1.5)
    .attr("d", d3.linkHorizontal()
      .x(d => d.y)
      .y(d => d.x)
    );

  // Nodes
  const node = g.append("g")
    .selectAll("g")
    .data(tree.descendants())
    .join("g")
    .attr("transform", d => `translate(${d.y},${d.x})`)
    .style("cursor", "pointer");

  node.append("circle")
    .attr("r", 5)
    .attr("fill", d => color(d.data.type))
    .on("click", (event, d) => updateInfoPane(d));

  node.append("text")
    .attr("dy", "0.31em")
    .attr("x", d => d.children ? -10 : 10)
    .attr("text-anchor", d => d.children ? "end" : "start")
    .text(d => d.data.name)
    .clone(true).lower()
    .attr("stroke", "white")
    .on("click", (event, d) => updateInfoPane(d));
}

// --- LEGEND ---
const allTypes = new Set();
(function collectTypes(nodes) {
  for (const n of nodes) {
    allTypes.add(n.type);
    if (n.children) collectTypes(n.children);
  }
})(roots);

const legendPane = d3.create("div")
  .attr("id", "legend-pane")
  .style("width", "180px")
  .style("padding", "10px")
  .style("border-right", "1px solid #ccc")
  .style("font-family", "sans-serif")
  .style("font-size", "13px")
  .style("background", "#fff");

legendPane.append("div")
  .style("font-weight", "bold")
  .style("margin-bottom", "5px")
  .text("Page Types");

Array.from(allTypes).forEach(t => {
  const row = legendPane.append("div")
    .style("display", "flex")
    .style("align-items", "center")
    .style("margin-bottom", "4px");

  row.append("div")
    .style("width", "12px")
    .style("height", "12px")
    .style("border-radius", "50%")
    .style("margin-right", "6px")
    .style("background", color(t));

  row.append("div").text(t);
});

// --- CONTAINER LAYOUT ---
const container = d3.create("div")
  .style("display", "flex")
  .style("flex-direction", "column")
  .style("width", `${width + 200}px`)
  .style("background", "#fafafa");

const topRow = container.append("div")
  .style("display", "flex")
  .style("flex-direction", "row");

topRow.append(() => legendPane.node());
topRow.append(() => svg.node());
container.append(() => infoPane.node());

return container.node();

}
