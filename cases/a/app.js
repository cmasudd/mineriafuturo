const byId = (id) => document.getElementById(id);
const coordinates = area.features[0].geometry.coordinates[0];
const mapElement = byId("map");
let regional = false;
let map;
let polygon;
let demOverlay;
let tiles;
let boundaries;
let fallback;
let fallbackZoom = 1;
const salarColor = "#ed2029";
const fallbackLayers = [];
let chemistryReady = false;
const imagery = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
if (window.L) {
  map = L.map(mapElement, { scrollWheelZoom: true });
  tiles = L.tileLayer(imagery, {
    attribution: "Imágenes © Esri, Maxar, Earthstar Geographics y colaboradores",
    maxZoom: 18
  }).addTo(map);
  tiles.on("tileerror", () => mapElement.classList.add("tiles-unavailable"));
  boundaries = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
    attribution: "Límites y topónimos © Esri", maxZoom: 18, maxNativeZoom: 16
  }).addTo(map);
  boundaries.setZIndex(2);
  map.createPane("dem-relief").style.zIndex = 300;
  map.createPane("hydro-basin").style.zIndex = 510;
  map.createPane("hydro-aquifer").style.zIndex = 540;
  map.createPane("hydro-drains").style.zIndex = 550;
  map.createPane("salar-outline").style.zIndex = 625;
  map.createPane("facility-plan").style.zIndex = 660;
  demOverlay = L.imageOverlay("dem-pular-original.png", [[-24.43429779770816,-68.11983910881985],[-24.098044625803492,-67.77373528975724]],{pane:"dem-relief",opacity:.92});
  polygon = L.geoJSON(area, { pane: "salar-outline", style: { color: salarColor, weight: 3, fillColor: salarColor, fillOpacity: .42 } }).addTo(map);
  polygon.bindPopup("<strong>Área del salar de Pular</strong><br>33,33 km² · AREA.zip");
} else {
  fallback = document.createElement("canvas");
  fallback.width = 800;
  fallback.height = 480;
  fallback.setAttribute("role", "img");
  fallback.setAttribute("aria-label", "Contorno del área de estudio del salar de Pular");
  mapElement.append(fallback);
  fallback.addEventListener("wheel", event => {
    if (!event.deltaY) return;
    event.preventDefault();
    fallbackZoom = Math.min(4, Math.max(.5, fallbackZoom * (event.deltaY < 0 ? 1.2 : 1 / 1.2)));
    updateMap();
  }, {passive:false});
}
function updateMap() {
  const visible = byId("area-toggle").checked;
  byId("regional").setAttribute("aria-pressed", regional);
  byId("local").setAttribute("aria-pressed", !regional);
  if (map) {
    if (visible) polygon.addTo(map);
    else polygon.remove();
    if (regional) map.setView([-24.24, -67.99], 8);
    else map.fitBounds(polygon.getBounds(), { padding: [30, 30], maxZoom: 13 });
    return;
  }
  const context = fallback.getContext("2d");
  context.fillStyle = "#304137";
  context.fillRect(0, 0, 800, 480);
  context.fillStyle = "#fff5df";
  context.font = "21px sans-serif";
  context.fillText("Cartografía base no disponible · " + (regional ? "vista regional" : "vista local"), 25, 40);
  const easternView = regional && activeScene >= 0 && scenes[activeScene] === "lineas-base";
  const territoryView = regional && activeScene >= 0 && scenes[activeScene] === "territorio";
  const factor = fallbackZoom * (regional ? (["encargo","territorio"].includes(activeScene >= 0 ? scenes[activeScene] : "") ? (territoryView ? 72 : 115) : easternView ? 206 : 160) : 4000);
  const project = ([lon,lat]) => [
    400 + (lon + (regional ? (easternView ? 68.23 : territoryView ? 66.55 : 68.8) : 67.94)) * factor * .91,
    265 - (lat + (regional ? 23.7 : 24.27)) * factor
  ];
  function drawPath(points, color, closed, fill = true, alpha = "28") {
    context.beginPath();
    points.forEach((point,index) => index ? context.lineTo(...project(point)) : context.moveTo(...project(point)));
    if (closed) {
      context.closePath();
      if (fill) {
        context.fillStyle = color + alpha;
        context.fill();
      }
    }
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.stroke();
  }
  const localityLabels = [];
  fallbackLayers.filter(item => item.visible).forEach(item => {
    const features = item.data.type === "FeatureCollection" ? item.data.features : [item.data];
    features.forEach(feature => {
      const geometry = feature.geometry || feature;
      if (geometry.type === "LineString") drawPath(geometry.coordinates,item.color,false);
      if (geometry.type === "Polygon") geometry.coordinates.forEach(ring => drawPath(ring,item.color,true,!["existing-2","salta"].includes(item.id)));
      if (geometry.type === "MultiPolygon") geometry.coordinates.forEach(poly => drawPath(poly[0],feature.properties?.contacto ? "#58dfd1" : item.color,true));
      if (geometry.type === "MultiLineString") geometry.coordinates.forEach(line => drawPath(line,item.color,false));
      if (geometry.type === "Point") {
        context.beginPath();
        const [x,y] = project(geometry.coordinates);
        context.arc(x,y,4,0,Math.PI*2);
        if (["localidades","localidad-argentina"].includes(item.id) && feature.properties?.name) localityLabels.push([feature.properties.name,x+8,y-5]);
        context.fillStyle = item.color;
        context.fill();
      }
    });
  });
  context.font = "bold 13px sans-serif";
  context.lineWidth = 3;
  context.strokeStyle = "#182d28";
  context.fillStyle = "#fff";
  localityLabels.forEach(([name,x,y]) => {
    context.strokeText(name,x,y);
    context.fillText(name,x,y);
  });
  if (chemistryReady && byId("chem-visible")?.checked) {
    const key = byId("chem-variable").value;
    const limits = chemistryBins(key);
    chemistryData.forEach(row => {
      context.beginPath();
      context.arc(...project([row.LONG_WGS84,row.LAT_WGS84]), regional ? 1.5 : 3, 0, Math.PI*2);
      context.fillStyle = chemistryColors[chemistryClass(row[key],limits)];
      context.fill();
    });
  }
  if (typeof sectionLineVisible === "function" && sectionLineVisible()) {
    context.setLineDash([9,6]);
    drawPath([[Math.min(...coordinates.map(p=>p[0])),-24.273],[Math.max(...coordinates.map(p=>p[0])),-24.273]],"#b9f0eb",false);
    context.setLineDash([]);
  }
  if (visible) drawPath(coordinates,salarColor,true,!["flora-fauna","hidrogeologia","diseno","geoquimica-diseno","paisaje"].includes(scenes[activeScene]),"6b");
}
byId("regional").onclick = () => { regional = true; fallbackZoom = 1; updateMap(); };
byId("local").onclick = () => { regional = false; fallbackZoom = 1; updateMap(); };
byId("area-toggle").onchange = () => {
  if (!map) updateMap();
  else if (byId("area-toggle").checked) polygon.addTo(map);
  else polygon.remove();
};
updateMap();

const scenarios = {
  base: ["Referencia conceptual", "Medir niveles y variación estacional en pozos, lagunas y humedales."],
  pump: ["2,16 m al año 10", "Descenso máximo simulado cerca de los pozos. Parámetros sintéticos del PDF."],
  dry: ["Sensibilidad cualitativa", "Evaluar recuperación hidráulica y conectividad con humedales."]
};
function drawCut() {
  const scenario = byId("scenario").value;
  const [title, description] = scenarios[scenario];
  byId("scenario-result").innerHTML = '<p class="eyebrow">Escenario académico</p><h3>' + title + '</h3><p>' + description + '</p>';
  const ctx = byId("cut").getContext("2d");
  function shape(points, fill, stroke, width = 2) {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  function label(text, x, y, color = "#26382d") {
    ctx.fillStyle = color;
    ctx.font = "600 22px sans-serif";
    ctx.fillText(text, x, y);
  }
  ctx.fillStyle = "#e3e9de";
  ctx.fillRect(0,0,900,440);
  shape([[0,178],[110,85],[210,160],[300,217],[405,239],[690,244],[780,199],[900,126],[900,440],[0,440]],"#b99c77");
  shape([[0,281],[165,244],[316,277],[477,305],[650,304],[780,269],[900,225],[900,440],[0,440]],"#776b5b");
  shape([[0,375],[215,340],[390,350],[620,363],[900,326],[900,440],[0,440]],"#514c43");
  shape([[248,262],[329,245],[419,258],[694,259],[746,276],[678,331],[466,345],[312,309]],"#426d74");
  shape([[403,241],[456,239],[470,248],[405,248]],"#81a66e");
  shape([[470,244],[690,244]],null,"#fff5db",6);
  shape([[132,157],[168,204],[239,244],[303,264]],null,"#386b74",4);
  shape([[303,264],[283,264],[294,247]],null,"#386b74",4);
  const dip = scenario === "base" ? 0 : scenario === "pump" ? 22 : 37;
  ctx.setLineDash([8,6]);
  shape([[340,279],[490,282],[569,283+dip/2],[615,283+dip],[665,284+dip/2],[710,287]],null,"#d4efe8",3);
  ctx.setLineDash([]);
  if (scenario !== "base") shape([[615,218],[615,324]],null,"#25352e",6);
  label("Recarga potencial",25,62);
  label("Humedal marginal",278,206);
  label("Costra salina",465,220);
  if (scenario !== "base") label("Pozo",630,220);
  label("Unidad saturada",370,309,"#fff8df");
  label("Basamento conceptual",280,407,"#fff8df");
}
byId("scenario").onchange = drawCut;
drawCut();

const conditions = [
  ["Diseño","Regional","Biodiversidad","Delimitar receptores y áreas de evitación","El proponente levanta datos estacionales y cartografía de humedales. La autoridad revisa los límites y la mesa documenta usos.","Replantear la zona si existe superposición con receptores sensibles."],
  ["Diseño","Local","Tecnología","Comparar tecnologías y emplazamientos","El proponente presenta balances preliminares de agua, energía y residuos y ensayos de recuperación.","Mantener ambas alternativas abiertas si los ensayos son insuficientes."],
  ["Construcción","Local","Clima","Asegurar accesos frente a crecidas","El titular acredita capacidad de drenaje y un plan de tránsito y emergencias, revisado por los organismos competentes.","Rediseñar o relocalizar obras expuestas."],
  ["Construcción","Local","Valor social","Acordar medidas sobre tránsito y servicios","Titular, municipios y usuarios definen indicadores de interferencia y un mecanismo de reclamos.","Ajustar horarios, trazados o medidas de apoyo ante interferencias verificadas."],
  ["Operación","Regional","Tecnología","Vincular bombeo con alertas","El operador reporta niveles, salinidad, caudal y estado de receptores. La autoridad verifica según los instrumentos aplicables.","Investigar, reducir o suspender la extracción conforme al protocolo que se apruebe."],
  ["Cierre","Local","Biodiversidad","Restaurar y verificar el uso futuro","Titular y autoridades verifican sellado, retiro y restauración. La mesa participa en la definición del uso futuro.","Aplicar medidas correctivas si los indicadores de restauración se apartan de la trayectoria acordada."],
  ["Postcierre","Regional","Valor social","Financiar seguimiento y acceso a datos","El plan identifica quién mantiene la red, su financiamiento y cómo se entregan los datos a autoridades y usuarios.","Mantener el seguimiento mientras persistan riesgos o no se alcancen los criterios de término."]
];
const filters = ["phase","scale","theme"].map(byId);
filters.forEach((select, column) => {
  select.add(new Option("Todas las opciones", ""));
  new Set(conditions.map(row => row[column])).forEach(value => select.add(new Option(value, value)));
  select.onchange = updateConditions;
});
function updateConditions() {
  const results = conditions.filter(row => filters.every((select, column) => !select.value || row[column] === select.value));
  byId("commitments").innerHTML = results.length ? results.map(([phase, scale, theme, title, evidence, response]) =>
    '<article class="commitment"><p class="eyebrow">' + phase + ' · ' + scale + ' · ' + theme + '</p><h3>' + title + '</h3><details><summary>Verificación y respuesta</summary><p>' + evidence + '</p><p><strong>Respuesta.</strong> ' + response + '</p><p><strong>Base formativa.</strong> ' + ({Biodiversidad:'Minería Nature-Positive · impactos, valor ecosistémico y monitoreo',Tecnología:'Tecnología · seguimiento y decisión',Clima:'Cambio climático · infraestructura resiliente','Valor social':'Desarrollo Territorial/Social · participación y gobernanza'}[theme]) + '</p></details></article>'
  ).join("") : "<p>No hay condiciones para esta combinación. Cambia un filtro para ver otras propuestas.</p>";
}
updateConditions();

const scenes = ["encargo","territorio","gobernanza","lineas-base","flora-fauna","arqueologia","hidrogeologia","paisaje","diseno","geoquimica-diseno","reservorio-diseno","captacion-diseno","construccion","operacion","cierre","postcierre","decisiones","evaluacion","fuentes"];
const sceneNames = ["Inicio","Territorio","Gobernanza","Medio humano","Flora y fauna","Arqueología","Hidrogeología","Paisaje","Modelo geológico","Geoquímica","Reservorio","Captación","Construcción","Operación","Cierre","Postcierre","Propuestas","Evaluación","Fuentes"];
var activeScene = -1;
function sectionLineVisible() { return byId("cut-toggle").checked; }
let sectionLine;
if (map) {
  const bounds = polygon.getBounds();
  const latitude = bounds.getCenter().lat;
  sectionLine = L.polyline([[latitude, bounds.getWest()], [latitude, bounds.getEast()]], {
    color: "#b9f0eb", weight: 3, dashArray: "7 6"
  }).bindTooltip("Traza conceptual del corte · orientación ilustrativa");
}
function activateScene(index) {
  if (index === activeScene) return;
  activeScene = index;
  byId("scene-label").textContent = (index + 1) + " / " + scenes.length + " · " + sceneNames[index];
  byId("scene-prev").disabled = index === 0;
  byId("scene-next").disabled = index === scenes.length - 1;
  applySceneMap(scenes[index]);
  if (sectionLine) {
    if (byId("cut-toggle").checked) sectionLine.addTo(map);
    else sectionLine.remove();
  }
}
function navigateScene(offset) {
  const index = activeScene + offset;
  if (!scenes[index]) return;
  activateScene(index);
  byId(scenes[index]).scrollIntoView({behavior:"instant"});
}
byId("scene-prev").onclick = () => navigateScene(-1);
byId("scene-next").onclick = () => navigateScene(1);

function followScroll() {
  const readingLine = innerHeight * (matchMedia("(max-width: 820px)").matches ? .58 : .42);
  const current = scenes.findLastIndex(id => byId(id).getBoundingClientRect().top <= readingLine);
  if (current !== -1) activateScene(current);
}
addEventListener("scroll", followScroll, {passive:true});
addEventListener("hashchange", () => {
  const index = scenes.indexOf(location.hash.slice(1));
  if (index !== -1) activateScene(index);
});

const sceneLayers = new Map();
const facilityMapLayers = {};
function addFacilityPlanLayer(id, title, features) {
  if (!map) return;
  const layer = L.geoJSON({type:"FeatureCollection",features}, {
    pane:"facility-plan",
    style: feature => ({color:feature.properties.color,weight:2.5,fillColor:feature.properties.color,fillOpacity:.62}),
    pointToLayer: (feature,latlng) => L.circleMarker(latlng,{pane:"facility-plan",radius:7,color:"#173d34",weight:2,fillColor:feature.properties.color,fillOpacity:1}),
    onEachFeature: (feature,item) => item.bindTooltip(feature.properties.name,{sticky:true})
  });
  const label = document.createElement("label");
  label.className = "layer-row";
  const toggle = document.createElement("input");
  toggle.type = "checkbox";
  toggle.checked = false;
  toggle.addEventListener("change",() => {
    if (toggle.checked) layer.addTo(map); else layer.remove();
    label.classList.toggle("scene-layer-inactive",!toggle.checked);
  });
  const symbol = document.createElement("span");
  symbol.className = "layer-symbol polygon";
  symbol.style.setProperty("--layer-color",id === "plan-site" ? "#0b6d71" : "#d3e8f2");
  const caption = document.createElement("span");
  caption.textContent = title;
  label.append(toggle,symbol,caption);
  byId("facility-layers").append(label);
  label.classList.add("scene-layer-inactive");
  facilityMapLayers[id] = layer;
  sceneLayers.set(id,{toggle,layer,label});
}
if (typeof facilityPlan !== "undefined") {
  addFacilityPlanLayer("plan-site","Implantación · activos y conducciones",facilityPlan.features.filter(f => f.properties.group === "site"));
  addFacilityPlanLayer("plan-process","Interior de la nave · zonas",facilityPlan.features.filter(f => f.properties.group === "process"));
}
function addMapLayer({id, nombre, datos, color = "#82d3c8"}, group = "layer-list") {
  const featureTypes = ["FeatureCollection","Feature","Point","MultiPoint","LineString","MultiLineString","Polygon","MultiPolygon","GeometryCollection"];
  if (!featureTypes.includes(datos?.type)) throw new Error("Tipo GeoJSON inválido");
  const geologicalUnit = id.startsWith("geo-");
  const outlineOnly = ["existing-2","salta","cuenca-superficial","cuenca-hidro"].includes(id);
  const accessRoute = id === "existing-0" || id === "existing-1";
  const pane = {"cuenca-superficial":"hydro-basin","cuenca-hidro":"hydro-aquifer",drenajes:"hydro-drains"}[id];
  let layer;
  if (map) {
    layer = L.geoJSON(datos, {
      pane,
      style: feature => outlineOnly
        ? {color,weight:id === "cuenca-superficial" ? 3 : 2.5,fill:false}
        : accessRoute
        ? {color,weight:4.5,opacity:.95,lineCap:"round",lineJoin:"round"}
        : feature.properties?.contacto
        ? {color:"#58dfd1",weight:3,fillOpacity:.24}
        : {color,weight:geologicalUnit ? 1.5 : id === "pastoreo" ? 1 : 2,fillColor:color,fillOpacity:geologicalUnit ? .68 : id === "arqueo-sectores" ? .28 : .16},
      pointToLayer: (feature, latlng) => {
        if (["localidades","localidad-argentina"].includes(id)) {
          const label = document.createElement("span");
          label.className = "locality-name";
          label.style.setProperty("--locality-color",color);
          label.textContent = feature.properties.name;
          return L.marker(latlng,{
            icon:L.divIcon({html:label,className:"locality-marker",iconSize:[12,12],iconAnchor:[6,6]}),
            interactive:false,
            keyboard:false
          });
        }
        return L.circleMarker(latlng,{radius:5,color:"#182d28",fillColor:color,fillOpacity:1,weight:1});
      }
    });
    if (!layer.getBounds().isValid()) throw new Error("La capa no contiene geometría visible.");
    if (!["localidades","localidad-argentina"].includes(id) && id !== "drenajes") {
      layer.bindTooltip(item => {
        const info = item.feature?.properties || {};
        const title = document.createElement("span");
        title.textContent = info.comuna || info.name || info.nombre || nombre;
        return title;
      });
    }
    layer.addTo(map);
  } else {
    const item = {id,data:datos,color,visible:true};
    fallbackLayers.push(item);
    layer = {
      addTo() { item.visible = true; updateMap(); },
      remove() { item.visible = false; updateMap(); }
    };
    updateMap();
  }
  const label = document.createElement("label");
  const toggle = document.createElement("input");
  toggle.type = "checkbox";
  toggle.checked = true;
  toggle.onchange = () => toggle.checked ? layer.addTo(map) : layer.remove();
  label.className = "layer-row";
  const symbol = document.createElement("span");
  const geometry = datos.geometry || datos.features?.[0]?.geometry || datos;
  symbol.className = "layer-symbol " + (geometry.type.includes("Polygon") ? "polygon" : geometry.type.includes("Point") ? "point" : "line");
  if (outlineOnly) symbol.classList.add("outline-only");
  symbol.style.setProperty("--layer-color",color);
  const caption = document.createElement("span");
  caption.textContent = nombre;
  label.append(toggle, symbol, caption);
  byId(group).append(label);
  if (id) sceneLayers.set(id,{toggle,layer,label});
}
storyLayers.forEach((item,index) => addMapLayer({...item,id:"existing-"+index}, item.datos.geometry.type === "LineString" ? "access-layers" : "territory-layers"));
socialLayers.forEach(item => addMapLayer(item,["comunas","salta"].includes(item.id) ? "commune-layers" : ["cuenca-hidro","cuenca-superficial","geo-basamento","geo-aluvial","geo-lacustre","geo-evaporitas","paisaje-salar","paisaje-borde","paisaje-laderas","flora-influencia","flora-vegetacion"].includes(item.id) ? "territory-layers" : "social-map-layers"));
byId("layer-file").addEventListener("change", async event => {
  const [file] = event.target.files;
  if (!file) return;
  try {
    addMapLayer({nombre:file.name,datos:JSON.parse(await file.text())});
    byId("layer-message").textContent = "Capa añadida durante esta sesión.";
  } catch (error) {
    byId("layer-message").textContent = "No se pudo cargar la capa. " + error.message;
  } finally {
    event.target.value = "";
  }
});

let chemistryLayer;
const chemistryColors = ["#4b8064","#b5cd69","#eef27b","#edb868","#d66c58"];
function chemistryBins(key) {
  if (key === "Li_mgL") return [700,800,1000,1200];
  const values = chemistryData.map(row => row[key]);
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  return [1,2,3,4].map(i => min + span * i / 5);
}
function chemistryClass(value, limits) {
  const index = limits.findIndex(limit => value < limit);
  return index === -1 ? limits.length : index;
}
function updateChemistry() {
  const key = byId("chem-variable").value;
  byId("map-chem-variable").value = key;
  const limits = chemistryBins(key);
  const values = chemistryData.map(row => row[key]);
  const format = value => value.toLocaleString("es-CL", {maximumFractionDigits:2});
  byId("chem-stats").innerHTML = [
    [Math.min(...values), "Mínimo"], [values.reduce((a,b) => a+b,0)/values.length, "Media"], [Math.max(...values), "Máximo"]
  ].map(([value,label]) => '<div><strong>' + format(value) + '</strong><span>' + label + '</span></div>').join("");
  const labels = ["< " + format(limits[0]), ...limits.slice(0,-1).map((limit,i) => format(limit) + " – < " + format(limits[i+1])), "≥ " + format(limits.at(-1))];
  byId("chem-legend").innerHTML = labels.map((label,i) => '<span class="chem-key"><i style="background:' + chemistryColors[i] + '"></i>' + label + '</span>').join("");
  byId("map-chem-legend").innerHTML = '<p>' + byId("chem-variable").selectedOptions[0].textContent + '</p>' + byId("chem-legend").innerHTML;
  byId("map-chem-legend").hidden = !byId("chem-visible").checked;
  const counts = Array(labels.length).fill(0);
  values.forEach(value => counts[chemistryClass(value, limits)]++);
  byId("chem-histogram").innerHTML = labels.map((label, index) =>
    '<li><span>' + label + '</span><meter min="0" max="' + values.length + '" value="' +
    counts[index] + '"></meter><strong>' + counts[index] + '</strong></li>'
  ).join("");
  const canvas = byId("chem-canvas");
  const context = canvas.getContext("2d");
  const project = (lon,lat) => [325 + (lon+67.941)*5600, 280-(lat+24.273)*5600];
  context.fillStyle = "#e8ede6";
  context.fillRect(0,0,650,550);
  context.beginPath();
  coordinates.forEach(([lon,lat],i) => i ? context.lineTo(...project(lon,lat)) : context.moveTo(...project(lon,lat)));
  context.closePath();
  context.fillStyle = "#d6ded3";
  context.fill();
  context.strokeStyle = "#526e5b";
  context.stroke();
  chemistryData.forEach(row => {
    context.beginPath();
    context.arc(...project(row.LONG_WGS84,row.LAT_WGS84),4.5,0,Math.PI*2);
    context.fillStyle = chemistryColors[chemistryClass(row[key],limits)];
    context.fill();
    context.strokeStyle = "#344e41";
    context.lineWidth = .6;
    context.stroke();
  });
  if (map) {
    if (chemistryLayer) chemistryLayer.remove();
    chemistryLayer = L.layerGroup(chemistryData.map(row =>
      L.circleMarker([row.LAT_WGS84,row.LONG_WGS84], {
        radius:5,color:"#26382d",weight:.7,fillColor:chemistryColors[chemistryClass(row[key],limits)],fillOpacity:.95
      }).bindPopup("<strong>" + row.ID + "</strong><br>Dato sintético · Escenario favorable<br><strong>" + byId("chem-variable").selectedOptions[0].textContent + ": " + format(row[key]) + "</strong><br>Li " + format(row.Li_mgL) +
        " mg/L<br>K " + format(row.K_mgL) + " mg/L<br>B " + format(row.B_mgL) + " mg/L<br>Mg/Li " + format(row.Mg_Li))
    ));
    if (byId("chem-visible").checked) chemistryLayer.addTo(map);
  }
}
const chemistryToggle = document.createElement("label");
const chemistryCheckbox = document.createElement("input");
chemistryCheckbox.id = "chem-visible";
chemistryCheckbox.type = "checkbox";
chemistryCheckbox.checked = true;
chemistryToggle.className = "layer-row";
const chemSymbol = document.createElement("span");
chemSymbol.className = "layer-symbol point";
chemSymbol.style.setProperty("--layer-color","#d6a56b");
chemistryToggle.append(chemistryCheckbox, chemSymbol, "134 puntos · Grilla de 500 m");
byId("chemistry-layers").append(chemistryToggle);
chemistryCheckbox.onchange = () => {
  byId("map-chem-legend").hidden = !chemistryCheckbox.checked;
  if (!chemistryLayer) { updateMap(); return; }
  if (chemistryCheckbox.checked) chemistryLayer.addTo(map);
  else chemistryLayer.remove();
};
byId("chem-variable").onchange = () => { updateChemistry(); if (!map) updateMap(); };
updateChemistry();
chemistryReady = true;
if (!map) updateMap();
function updateActorScores() {
  const group = byId("score-group").value;
  byId("score-rows").replaceChildren(...actorScores.filter(row => !group || row.grupo === group)
    .sort((a,b) => b.criticidad-a.criticidad).map(row => {
      const tr = document.createElement("tr");
      [row.name, row.criticidad.toLocaleString("es-CL"), row.relevancia.toLocaleString("es-CL")].forEach(value => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      });
      return tr;
    }));
}
byId("score-group").onchange = updateActorScores;
updateActorScores();

const chapterLinks = [...document.querySelectorAll('nav a[href^="#"], .lifecycle-nav a')];
const chapterObserver = new IntersectionObserver(entries => {
  const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => b.intersectionRatio-a.intersectionRatio)[0];
  if (!visible) return;
  chapterLinks.forEach(link => {
    if (link.hash === "#" + visible.target.id) link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  });
}, {rootMargin:"-10% 0px -55% 0px",threshold:[0,.1,.3]});
["territorio","agua","gobernanza","decisiones","fuentes"].forEach(id => chapterObserver.observe(byId(id)));

const evaluationCriteria = [
  {area:"Social", title:"Actores territoriales", phase:"Diseño → postcierre", scale:"Regional y local", target:"gobernanza",
   proposal:"Completar la matriz de actores con intereses, riesgos, usos y capacidad de incidencia. Revisarla al cambiar de fase.",
   evidence:"La tabla de 21 entradas aporta una primera priorización. Identificar usuarios dispersos, mujeres, jóvenes, cuidadores y actores con baja representación mediante diagnóstico participativo.",
   pending:"Validar denominaciones, vínculo territorial y grupos excluidos. Registrar quién fue convocado y quién pudo participar."},
  {area:"Social", title:"Participación y derechos", phase:"Diseño → postcierre", scale:"Regional y local", target:"gobernanza",
   proposal:"Mesa territorial con agenda acordada, devolución de resultados y registro de respuestas. Someter alternativas de emplazamiento y seguimiento a deliberación documentada.",
   evidence:"La mesa propone cambios al diseño y verifica compromisos. Las autoridades ejercen sus atribuciones y determinan los procedimientos de participación y consulta aplicables.",
   pending:"Definir representantes, medios de acceso, plazos e incidencia de cada mecanismo. Acordar cómo se registra la aceptación, modificación o rechazo motivado de propuestas."},
  {area:"Social", title:"Valor social compartido", phase:"Diseño, construcción, operación y cierre", scale:"Regional y local", target:"decisiones",
   proposal:"Programa de formación y proveedores locales, diseñado con el territorio a partir de brechas verificadas. Incluir capacidades transferibles para actividades posteriores al cierre.",
   evidence:"Proponente financia y mesa acuerda criterios de acceso equitativo. Reportar participación, inserción laboral y continuidad de proveedores, desagregando grupos cuando sea pertinente.",
   pending:"Diagnóstico de necesidades, presupuesto y metas acordadas. Las metas de empleo y compras del borrador siguen siendo propuestas del equipo."},
  {area:"Social", title:"Gobernanza, cierre y legado", phase:"Diseño → postcierre", scale:"Regional y local", target:"decisiones",
   proposal:"Definir uso futuro, custodio de datos y responsable de monitoreo. Incorporar costos de continuidad y recursos de cierre en el instrumento correspondiente.",
   evidence:"El titular prepara y financia el cierre y el aporte que corresponda. Tras el certificado final chileno, las medidas cubiertas por el Fondo siguen el régimen de la Ley 20.551; los compromisos sociales y otras obligaciones ambientales conservan responsables y financiamiento propios.",
   pending:"Formalizar responsables, reglas de decisión, financiamiento y criterios de término del seguimiento. Verificar capacidad del custodio al transferir funciones."},
  {area:"Ambiental", title:"Diagnóstico y área de influencia", phase:"Diseño y actualización por fase", scale:"Regional y local", target:"territorio",
   proposal:"Delimitar el área por componente y mecanismo de afectación, incluyendo flujos y usos que crucen límites administrativos.",
   evidence:"Disponibles el polígono local, la grilla sintética y antecedentes metodológicos de Monturaqui. Completar agua, ecosistemas, biodiversidad, áreas protegidas y relaciones territoriales.",
   pending:"Validar capas oficiales y construir áreas de influencia justificadas para agua, biodiversidad y medio humano."},
  {area:"Ambiental", title:"Impactos y servicios ecosistémicos", phase:"Construcción → postcierre", scale:"Regional y local", target:"decisiones",
   proposal:"Evaluar bombeo → cambio de niveles → condición de humedal → uso territorial, como cadena causal a comprobar. Considerar menor recarga y otras presiones.",
   evidence:"La matriz P × I prioriza riesgos. Evaluar por separado significancia, extensión, reversibilidad y duración. Identificar regulación hídrica, hábitat y usos de pastoreo potencialmente afectados.",
   pending:"Vincular cada servicio con sus usuarios y evidencias locales. Estimar impactos acumulativos y recuperación, con incertidumbre explícita."},
  {area:"Ambiental", title:"Mitigación y nature-positive", phase:"Diseño → postcierre", scale:"Local con contexto regional", target:"decisiones",
   proposal:"Evitar receptores sensibles al elegir ubicación, minimizar huella y extracción, y restaurar áreas intervenidas con objetivos verificables.",
   evidence:"Medir superficie y condición de hábitat frente a línea base y referencia comparable. Evaluar adicionalidad y balance de pérdidas y ganancias en horizontes acordados.",
   pending:"Definir unidad de biodiversidad, referencia, permanencia y trayectoria de restauración. La ganancia neta requiere resultados demostrados y una metodología acordada."},
  {area:"Ambiental", title:"Monitoreo, resiliencia y seguimiento", phase:"Diseño → postcierre", scale:"Regional y local", target:"operacion",
   proposal:"Vincular estaciones, métodos, fuentes, frecuencia, responsables y umbrales. Integrar lluvias extremas, accesos y sensibilidad a menor recarga.",
   evidence:"Las fases de operación y postcierre vinculan caudales, niveles, receptores y responsabilidades. Frecuencias y umbrales académicos requieren calibración con series locales.",
   pending:"Georreferenciar red, definir calidad de datos, destinatarios y protocolo de respuesta. Financiar seguimiento postcierre y ensayar contingencias climáticas."},
  {area:"Tecnología", title:"Desempeño del proceso propuesto", phase:"Diseño y operación", scale:"Local", target:"captacion-diseno",
   proposal:"Comparar selectividad DLE, recuperación de boro y potasio, consumo de reactivos y energía, calidad de productos y capacidad de reinyección bajo una misma alimentación.",
   evidence:"El diagrama y el balance diario explicitan la secuencia y sus rendimientos supuestos; no demuestran desempeño industrial ni autorizaciones.",
   pending:"Ensayos integrados de salmuera, balance de masa y energía, compatibilidad del retorno y criterios de parada. Ficha transversal del caso, adicional a los ocho criterios del PDF docente."},
  {area:"Clima", title:"Robustez ante menor recarga y eventos extremos", phase:"Diseño → postcierre", scale:"Cuenca y accesos", target:"hidrogeologia",
   proposal:"Evaluar menor recarga, lluvias intensas y cortes de acceso en el modelo hídrico, la operación segura y el seguimiento de receptores.",
   evidence:"El DEM, los drenajes y los escenarios de sensibilidad permiten localizar preguntas de diseño; no constituyen una proyección climática específica de Pular.",
   pending:"Series locales, escenarios climáticos justificados, modelación de respuesta y umbrales de contingencia. Ficha transversal del caso, adicional a los ocho criterios del PDF docente."}
];
function renderCriteria() {
  const filter = byId("criteria-filter").value;
  byId("criteria-cards").innerHTML = evaluationCriteria.filter(item => !filter || item.area === filter).map(item =>
    '<article class="commitment"><p class="eyebrow">' + item.area + '</p><h3>' + item.title +
    '</h3><p class="note">' + item.phase + ' · ' + item.scale +
    '</p><p>' + item.proposal + '</p><details><summary>Evidencia y trabajo pendiente</summary><p>' +
    item.evidence + '</p><p><strong>Por completar.</strong> ' + item.pending +
    '</p></details><a class="criterion-link" href="#' + item.target + '">Ver en el StoryMap ↗</a></article>'
  ).join("");
}
byId("criteria-filter").addEventListener("change", renderCriteria);
renderCriteria();
chapterObserver.observe(byId("evaluacion"));


const territorialPrograms = [
  {
    "topic": "Comunidades",
    "phases": [
      "Diseño",
      "Construcción",
      "Operación",
      "Cierre",
      "Postcierre"
    ],
    "title": "Mesa territorial y decisiones registradas",
    "action": "Durante los primeros 60 días, validar las 21 entradas de la matriz de actores y levantar intereses, usos y representación. Realizar 4 sesiones de mesa y 2 recorridos participativos al año. El calendario de reuniones con cada comunidad se acordará por separado con sus representantes.",
    "owner": "Los 2 profesionales sociales coordinan. Representantes se definen mediante el mecanismo que acuerde cada organización.",
    "benefit": "Usuarios y comunidades reciben actas, mapas comprensibles y respuestas a sus propuestas. El registro debe mostrar qué cambió en accesos, emplazamiento o seguimiento.",
    "evidence": "Padrón validado, 4 actas/año y matriz de respuestas. Meta de gestión propuesta: responder solicitudes dentro de 15 días hábiles.",
    "continuity": "Presupuesto académico de CLP 18 millones/año para logística y facilitación. Revisión anual de representatividad y grupos excluidos. Derechos y consulta aplicables se determinan por jurisdicción."
  },
  {
    "topic": "Personal",
    "phases": [
      "Diseño",
      "Construcción",
      "Operación"
    ],
    "title": "24 cupos anuales de formación",
    "action": "Abrir 24 cupos/año en muestreo y registro de datos, operación de procesos y mantenimiento. Implementar 120 horas de formación por participante y evaluación práctica.",
    "owner": "Equipo de personas con institución formadora por seleccionar. Operación y seguridad validan contenidos y requisitos.",
    "benefit": "Participantes adquieren competencias certificables. Meta académica: alcanzar al menos 16 de los 52 puestos propios con residentes locales que cumplan requisitos.",
    "evidence": "Convocatoria, asistencia, evaluación, certificación e incorporación efectiva. Definir residencia local antes del proceso y reportar barreras de acceso.",
    "continuity": "CLP 30 millones/año de formación, excluidos salarios. El escenario de 52 puestos se dimensionará con el caudal, proceso y plan de turnos."
  },
  {
    "topic": "Proveedores",
    "phases": [
      "Diseño",
      "Construcción",
      "Operación",
      "Cierre"
    ],
    "title": "12 proveedores con plan de habilitación",
    "action": "En los primeros 90 días, levantar capacidad local para transporte, alimentación, alojamiento, mantenimiento, muestreo y restauración. Seleccionar hasta 12 proveedores para acompañamiento técnico anual.",
    "owner": "Administración/abastecimiento verifica requisitos y equipo social facilita convocatoria accesible.",
    "benefit": "Pequeñas empresas reciben asistencia para cotizar, cumplir requisitos y diversificar clientes. Meta académica: 20 % del gasto anual elegible en proveedores locales.",
    "evidence": "Registro de proveedores, cotizaciones, adjudicaciones y gasto elegible. Reportar pagos efectivos con objetivo de gestión de 30 días desde factura aceptada.",
    "continuity": "CLP 24 millones/año para acompañamiento, excluido valor de contratos. Publicar definición de proveedor local y categorías elegibles. Revisar diversificación antes del cierre."
  },
  {
    "topic": "Universidades",
    "phases": [
      "Diseño",
      "Operación",
      "Cierre",
      "Postcierre"
    ],
    "title": "Dos líneas de investigación aplicada",
    "action": "Proponer una alianza con una institución chilena y otra argentina. Ejecutar dos líneas: conectividad y balance hídrico; seguimiento ecológico y social. Ofrecer 6 prácticas supervisadas y 4 trabajos de titulación por año.",
    "owner": "Coordinación técnica y contrapartes universitarias por seleccionar. Cada convenio define tutor, entregable y acceso a datos.",
    "benefit": "Estudiantes y territorio reciben formación, series depuradas y dos informes técnicos anuales con resultados discutidos públicamente.",
    "evidence": "Convenios firmados, cupos ocupados, informes y conjuntos de datos con control de calidad. Las universidades aliadas se identifican después de acordar condiciones.",
    "continuity": "CLP 36 millones/año indicativos. Definir propiedad intelectual, independencia técnica y protección de información cultural antes de entregar datos."
  },
  {
    "topic": "Legado social",
    "phases": [
      "Operación",
      "Cierre",
      "Postcierre"
    ],
    "title": "Transición de trabajadores y proveedores",
    "action": "Iniciar 24 meses antes del cierre una evaluación individual de los 52 puestos y de los 12 proveedores acompañados. Ofrecer 24 cupos de reconversión y asesorar a proveedores en otras demandas territoriales.",
    "owner": "Equipo de personas y abastecimiento, con institución formadora y entidades de desarrollo por acordar.",
    "benefit": "Trabajadores obtienen certificación transferible; proveedores preparan una cartera de clientes posterior a la mina.",
    "evidence": "52 evaluaciones laborales, 12 planes de diversificación y seguimiento a 6 y 12 meses después del egreso. Medir inserción y continuidad empresarial efectivas.",
    "continuity": "CLP 30 millones de formación y CLP 24 millones de acompañamiento por cada uno de los dos años previos al cierre, reasignados desde sus programas respectivos."
  },
  {
    "topic": "Legado social",
    "phases": [
      "Cierre",
      "Postcierre"
    ],
    "title": "Cinco años de observación y acceso a datos",
    "action": "Presupuestar un horizonte inicial de 5 años de postcierre, con revisión anual y extensión según riesgos y obligaciones. Entregar un reporte público trimestral y una revisión independiente anual.",
    "owner": "El titular financia la provisión y define custodio y operador antes del cierre. En Chile, las medidas cubiertas por el Fondo siguen el régimen de la Ley 20.551 tras el aporte y certificado final; los compromisos adicionales mantienen responsables propios.",
    "benefit": "Comunidades, autoridades y centros de estudio acceden a series verificadas y explicaciones de cambios en agua y ecosistemas.",
    "evidence": "20 reportes trimestrales y 5 revisiones anuales durante el horizonte inicial. Disponibilidad, calidad de series e incidencias se incluyen en los reportes públicos del programa.",
    "continuity": "CLP 42 millones/año como provisión académica para seguimiento y datos adicionales. El presupuesto se ajustará a las estaciones, medidas cubiertas por el Fondo y exigencias de cada jurisdicción."
  },
  {
    "topic": "Legado social",
    "phases": [
      "Diseño",
      "Cierre",
      "Postcierre"
    ],
    "title": "Restauración y uso futuro con aceptación",
    "action": "Antes de construir, inventariar toda superficie intervenida y acordar condición objetivo y referencia por unidad. Al cierre, entregar expediente por sector con obras, riesgos residuales y trayectoria de restauración.",
    "owner": "Ambiente y coordinación de cierre ejecutan; autoridades verifican y usuarios acuerdan el uso futuro según derechos y competencias.",
    "benefit": "El territorio recibe áreas estables, acceso seguro y funciones ecológicas en recuperación. Los equipos se transfieren únicamente con receptor identificado y mantenimiento financiado.",
    "evidence": "Inventario del 100 % de la huella, fichas de restauración por sector y actas de recepción cuando corresponda. Contrastar condición ecológica con referencia y verificar adicionalidad.",
    "continuity": "Costos de obras y restauración se cuantifican con la huella y el diseño de cierre. No se asigna un beneficio monetario ni una ganancia de biodiversidad antes de medir resultados."
  }
];
function renderTerritorialPrograms() {
  const topic = byId("territorial-topic").value;
  const phase = byId("territorial-phase").value;
  const programs = territorialPrograms.filter(item => (!topic || item.topic === topic) && (!phase || item.phases.includes(phase)));
  byId("territorial-cards").innerHTML = programs.length ? programs.map(item =>
    '<article class="commitment"><p class="eyebrow">' + item.topic + '</p><h3>' + item.title +
    '</h3><p class="note">' + item.phases.join(" · ") + '</p><p>' + item.action +
    '</p><details><summary>Beneficio, responsable y continuidad</summary><p><strong>Beneficiarios.</strong> ' + item.benefit +
    '</p><p><strong>Responsable.</strong> ' + item.owner + '</p><p><strong>Verificación.</strong> ' + item.evidence +
    '</p><p><strong>Continuidad.</strong> ' + item.continuity + '</p></details></article>'
  ).join("") : '<p>No hay propuestas para esta combinación. Cambia el ámbito o la fase.</p>';
}
["territorial-topic","territorial-phase"].forEach(id => byId(id).addEventListener("change", renderTerritorialPrograms));
renderTerritorialPrograms();


byId("cut-toggle").addEventListener("change", () => {
  if (sectionLine) {
    if (byId("cut-toggle").checked) sectionLine.addTo(map);
    else sectionLine.remove();
  } else updateMap();
});
byId("dem-toggle").addEventListener("change", () => {
  if (!map) return;
  if (byId("dem-toggle").checked) demOverlay.addTo(map);
  else demOverlay.remove();
});
[["imagery-toggle", tiles], ["labels-toggle", boundaries]].forEach(([id,layer]) => {
  const toggle = byId(id);
  toggle.disabled = !map;
  toggle.checked = Boolean(map);
  toggle.addEventListener("change", () => {
    if (toggle.checked) layer.addTo(map);
    else layer.remove();
  });
});
if (!map) byId("basemap-message").textContent = "Vista esquemática sin conexión. Las capas temáticas permanecen disponibles.";


byId("map-chem-variable").addEventListener("change", () => {
  byId("chem-variable").value = byId("map-chem-variable").value;
  chemistryCheckbox.checked = true;
  updateChemistry();
  if (!map) updateMap();
});

const processSteps = [
  ["Captación de salmuera","Pozos de extracción","Definir caudal admisible con pruebas de bombeo y modelo hidrogeológico. El escenario de la imagen utiliza 700 m³/día.","Ingeniería e hidrogeología","Ensayo de bombeo, respuesta de niveles y balance hídrico."],
  ["Acondicionamiento","Filtración y ajuste","Retirar sólidos y ajustar las condiciones del fluido antes de la separación. Determinar el tratamiento con ensayos de salmuera representativa.","Procesos y laboratorio","Calidad de alimentación, consumo de reactivos y residuo generado."],
  ["Recuperación de boro","Solventes y cristalización","Evaluar extracción por solventes y cristalización para producir ácido bórico. La recuperación referencial del escenario es 90 %.","Metalurgia y ambiente","Selectividad, pérdidas de solvente, seguridad y pureza del producto."],
  ["Extracción directa de litio","Adsorción selectiva y conversión","Evaluar adsorción, elución, purificación y conversión a carbonato de litio. La recuperación global inicial se supone en 80 %.","Metalurgia y procesos","Ensayos de ciclos, consumo de agua, reactivos, energía y pureza."],
  ["Recuperación de potasio","Concentración y cristalización","Evaluar concentración y cristalización fraccionada para KCl. La recuperación referencial del escenario es 85 %.","Procesos y laboratorio","Balance de sales, energía, calidad del producto y efluentes."],
  ["Tratamiento residual","Ajuste y control","Caracterizar la salmuera tras las separaciones. Remover residuos incompatibles y verificar condiciones de retorno al reservorio.","Procesos, ambiente e hidrogeología","Química final, sólidos, temperatura y balance de agua."],
  ["Reinyección","Retorno condicionado al reservorio","Ubicar pozos y evaluar admisión, incrustación, mezcla y respuesta hidráulica. Definir el retorno con el balance del proceso y pruebas de campo.","Hidrogeología y ambiente","Compatibilidad geoquímica, presión, niveles y receptores sensibles."]
];
let processActive = 0;
function selectProcessStep(index, focus = false) {
  processActive = index;
  [...byId("process-tabs").children].forEach((tab,i) => {
    tab.setAttribute("aria-selected", i === index);
    tab.tabIndex = i === index ? 0 : -1;
    byId("process-node-" + i).classList.toggle("active", i === index);
  });
  const [title,method,action,owner,evidence] = processSteps[index];
  byId("process-detail").setAttribute("aria-labelledby","process-tab-"+index);
  byId("process-detail").innerHTML = '<p class="eyebrow">Etapa ' + (index+1) + ' · ' + method + '</p><h3>' + title + '</h3><p>' + action + '</p><p class="note"><strong>Responsable.</strong> ' + owner + '<br><strong>Entregable de diseño.</strong> ' + evidence + '</p>';
  if (focus) byId("process-tab-"+index).focus();
}
processSteps.forEach(([name],index) => {
  const button = document.createElement("button");
  button.id = "process-tab-"+index;
  button.type = "button";
  button.setAttribute("role","tab");
  button.setAttribute("aria-controls","process-detail");
  button.textContent = (index+1) + " · " + name;
  button.onclick = () => selectProcessStep(index);
  button.addEventListener("keydown",event => {
    if (!["ArrowRight","ArrowLeft","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? 6 : (index + (event.key === "ArrowRight" ? 1 : 6)) % 7;
    selectProcessStep(next,true);
  });
  byId("process-tabs").append(button);
});
function updateProcessBalance() {
  const q = Number(byId("process-q").value);
  const recovery = Number(byId("process-recovery").value);
  const format = value => value.toLocaleString("es-CL",{maximumFractionDigits:2});
  byId("process-q-value").textContent = format(q) + " m³/día · " + format(q/86.4) + " L/s";
  byId("process-recovery-value").textContent = recovery + " %";
  const products = [
    ["Li₂CO₃",q*949*(recovery/100)/1e6*5.323],
    ["H₃BO₃",q*677.6962686567164*.90/1e6*5.720],
    ["KCl",q*11497.688059701493*.85/1e6*1.907]
  ];
  byId("process-products").innerHTML = products.map(([name,value]) => '<div><span>' + name + ' · Rendimiento teórico</span><strong>' + format(value) + '</strong><span>t/día de producto puro equivalente</span></div>').join("");
}
["process-q","process-recovery"].forEach(id => byId(id).addEventListener("input",updateProcessBalance));
byId("process-reset").onclick = () => {
  byId("process-q").value = 700;
  byId("process-recovery").value = 80;
  updateProcessBalance();
};
byId("process-motion").onclick = () => {
  const paused = byId("process-motion").getAttribute("aria-pressed") !== "true";
  byId("process-motion").setAttribute("aria-pressed",paused);
  document.querySelector(".process-stage").classList.toggle("paused",paused);
  byId("process-motion").textContent = paused ? "Animar flujo" : "Pausar flujo";
};
selectProcessStep(0);
updateProcessBalance();
chapterObserver.observe(byId("diseno"));

const designViews = ["volume","section","results"];
function selectDesignView(view, focus = false) {
  designViews.forEach(name => {
    const selected = view === name;
    const tab = byId("model-"+name+"-tab");
    tab.setAttribute("aria-selected",selected);
    tab.tabIndex = selected ? 0 : -1;
    byId("model-"+name+"-view").hidden = !selected;
  });
  if (focus) byId("model-"+view+"-tab").focus();
}
designViews.forEach((view,index) => {
  byId("model-"+view+"-tab").onclick = () => selectDesignView(view);
  byId("model-"+view+"-tab").addEventListener("keydown",event => {
    if (!["ArrowRight","ArrowLeft","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? 2 : (index+(event.key==="ArrowRight"?1:2))%3;
    selectDesignView(designViews[next],true);
  });
});
function updateDesignVolume() {
  const thickness = Number(byId("model-thickness").value);
  const sy = Number(byId("model-sy").value)/100;
  const volume = 33.33e6 * thickness * sy;
  const lithium = volume * .949 / 1000;
  const lce = lithium * 5.323;
  const format = (value, digits=0) => value.toLocaleString("es-CL",{maximumFractionDigits:digits});
  byId("model-thickness-value").textContent = thickness+" m";
  byId("model-sy-value").textContent = format(sy*100)+" %";
  byId("reservoir-thickness").textContent = thickness+" m saturados";
  const depth = thickness * .9;
  byId("reservoir-thickness").setAttribute("y",275+depth/2);
  byId("reservoir-front").setAttribute("d","M55 185 295 285V"+(285+depth)+"L55 "+(185+depth)+"Z");
  byId("reservoir-side").setAttribute("d","M295 285 650 195V"+(195+depth)+"L295 "+(285+depth)+"Z");
  byId("reservoir-bottom").setAttribute("d","M55 "+(185+depth)+" 295 "+(285+depth)+" 650 "+(195+depth)+"V"+(215+depth)+"L295 "+(305+depth)+" 55 "+(205+depth)+"Z");
  byId("model-volume-kpis").innerHTML = [
    [format(volume/1e6,2),"Mm³ de salmuera drenable"],
    [format(lithium),"t de Li contenido hipotético"],
    [format(lce),"t LCE · Contenido equivalente"],
    [format(lce*.6*.8),"t LCE · Potencial acumulado"]
  ].map(([value,label])=>'<div><strong>'+value+'</strong><span>'+label+'</span></div>').join("");
}
["model-thickness","model-sy"].forEach(id=>byId(id).addEventListener("input",updateDesignVolume));
byId("model-reset").onclick=()=>{
  byId("model-thickness").value=50;
  byId("model-sy").value=12;
  updateDesignVolume();
};
const resultOutline = document.createElement("div");
resultOutline.className="model-result-outline";
resultOutline.setAttribute("aria-hidden","true");
document.querySelector(".model-result-figure").append(resultOutline);
function updateDesignResult() {
  const index=["initial","final","drawdown"].indexOf(byId("model-result").value);
  const comparison=byId("model-compare").getAttribute("aria-pressed")==="true";
  resultOutline.style.left=(comparison?3.8:[3.8,31.5,56.8][index])+"%";
  resultOutline.style.width=(comparison?50:24.1)+"%";
  byId("model-compare").textContent=comparison?"Ver selección":"Comparar antes / después";
}
byId("model-result").onchange=()=>{
  byId("model-compare").setAttribute("aria-pressed","false");
  updateDesignResult();
};
byId("model-compare").onclick=()=>{
  byId("model-compare").setAttribute("aria-pressed",byId("model-compare").getAttribute("aria-pressed")!=="true");
  updateDesignResult();
};
byId("process-motion").addEventListener("click",()=>{
  document.querySelector(".design-model").classList.toggle("paused",byId("process-motion").getAttribute("aria-pressed")==="true");
});
updateDesignVolume();
updateDesignResult();


["construccion","operacion","cierre","postcierre"].forEach(id=>chapterObserver.observe(byId(id)));
document.querySelectorAll(".works-toggle").forEach(button => {
  button.addEventListener("click", () => {
    const visible = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", visible);
    byId("works-path-" + button.dataset.route).style.display = visible ? "" : "none";
  });
});

document.querySelectorAll(".route-focus").forEach(button => {
  button.addEventListener("click", () => {
    if (!map) return;
    const target = button.dataset.route;
    if (target === "site") {
      const site = sceneLayers.get("existing-3")?.layer;
      map.fitBounds((site?.getBounds().isValid() ? site.getBounds() : polygon.getBounds()).pad(.5),{padding:[30,30],maxZoom:15});
      return;
    }
    const routeIds = target === "all" ? ["existing-0","existing-1"] : ["existing-" + target];
    const bounds = sceneLayers.get(routeIds[0]).layer.getBounds();
    routeIds.slice(1).forEach(id => bounds.extend(sceneLayers.get(id).layer.getBounds()));
    routeIds.forEach(id => {
      const entry = sceneLayers.get(id);
      entry.toggle.checked = true;
      entry.layer.addTo(map);
      entry.label.classList.remove("scene-layer-inactive");
    });
    map.fitBounds(bounds,{padding:[30,30],maxZoom:12});
  });
});

document.querySelectorAll(".plan-view-button").forEach(button => {
  button.addEventListener("click", () => {
    const selected = button.dataset.plan;
    document.querySelectorAll(".plan-view-button").forEach(item => {
      const active = item === button;
      item.classList.toggle("is-active",active);
      item.setAttribute("aria-pressed",String(active));
    });
    document.querySelectorAll("[data-plan-view]").forEach(view => {
      if (view.dataset.planView === selected) view.removeAttribute("hidden");
      else view.setAttribute("hidden","");
    });
    const processEntry = sceneLayers.get("plan-process");
    if (processEntry && sceneLayers.get("plan-site")?.toggle.checked) {
      processEntry.toggle.checked = selected === "process";
      processEntry.toggle.dispatchEvent(new Event("change"));
    }
  });
});

byId("plan-on-map").addEventListener("click", () => {
  if (!map) return;
  const siteEntry = sceneLayers.get("plan-site");
  const processEntry = sceneLayers.get("plan-process");
  siteEntry.toggle.checked = true;
  siteEntry.toggle.dispatchEvent(new Event("change"));
  processEntry.toggle.checked = document.querySelector(".plan-view-button.is-active")?.dataset.plan === "process";
  processEntry.toggle.dispatchEvent(new Event("change"));
  map.fitBounds(sceneLayers.get("existing-3").layer.getBounds().pad(.28),{padding:[28,28],maxZoom:17});
});


const mapPresets = {
  encargo: ["comunas"],
  territorio: ["comunas","salta"],
  gobernanza: ["existing-2","localidades","localidad-argentina"],
  "lineas-base": ["existing-2","pastoreo","troperas","localidades","localidad-argentina"],
  "flora-fauna": ["flora-influencia","flora-vegetacion","fauna-vertebrada","fauna-invertebrada"],
  arqueologia: ["cuenca-superficial","arqueo-sectores","arqueo-transectas"],
  hidrogeologia: ["cuenca-superficial","cuenca-hidro","drenajes"],
  paisaje: ["paisaje-salar","paisaje-borde","paisaje-laderas","paisaje-observacion","paisaje-direcciones"],
  diseno: ["cuenca-superficial","geo-basamento","geo-aluvial","geo-lacustre","geo-evaporitas"],
  "geoquimica-diseno": [],
  "reservorio-diseno": ["cuenca-hidro"],
  "captacion-diseno": ["existing-3","existing-4"],
  construccion: ["existing-0","existing-1","existing-3"],
  operacion: ["existing-3"],
  cierre: ["existing-3"],
  postcierre: ["existing-3","existing-2"],
  decisiones: ["existing-3","existing-4"],
  evaluacion: ["existing-3","existing-4"],
  fuentes: ["comunas"]
};
function refreshLayerLegend(scene) {
  const active = new Set(mapPresets[scene]);
  sceneLayers.forEach(({label},id) => {
    label.hidden = !active.has(id) && !(scene === "construccion" && id.startsWith("plan-"));
  });
  for (const id of ["social-map-layers","access-layers","facility-layers"]) {
    const group = byId(id).closest(".layer-group");
    group.hidden = !group.querySelector(".layer-row:not([hidden])");
  }
  byId("dem-layer-group").hidden = !map || scene !== "hidrogeologia";
  byId("chemistry-layers").closest(".layer-group").hidden = scene !== "geoquimica-diseno";
  byId("cut-toggle").closest(".layer-group").hidden = !["reservorio-diseno","operacion"].includes(scene);
  byId("area-toggle").nextElementSibling.classList.toggle("outline-only",["flora-fauna","hidrogeologia","geoquimica-diseno"].includes(scene));
}
function applySceneMap(scene) {
  const enabled = mapPresets[scene];
  const regionalScene = ["encargo","territorio","gobernanza","lineas-base","fuentes"].includes(scene);
  regional = regionalScene;
  fallbackZoom = 1;
  if (map) {
    if (scene === "hidrogeologia") demOverlay.addTo(map);
    else demOverlay.remove();
    map.getPane("salar-outline").style.zIndex = scene === "hidrogeologia" ? 530 : 625;
  }
  byId("dem-toggle").checked = Boolean(map) && scene === "hidrogeologia";
  const notes = {
    territorio: "San Pedro de Atacama en turquesa · Salta en azul · Salar en rojo",
    diseno: "Modelo geológico sintético · Unidades superficiales de la cuenca",
    "geoquimica-diseno": "Geoquímica sintética · 134 muestras",
    "reservorio-diseno": "Reservorio y cuenca hidrogeológica",
    "captacion-diseno": "Emplazamiento y método de captación",
    gobernanza: "Localidades de Chile y Argentina, área de influencia y salar",
    "lineas-base": "Sector oriental · Localidades, rutas troperas y pastoreo",
    "flora-fauna": "Área de influencia · Capas biológicas sintéticas",
    arqueologia: "Sectores de revisión patrimonial y transectas sintéticas",
    hidrogeologia: "DEM · Cuenca superficial, salar, cuenca hidrogeológica y drenajes",
    paisaje: "Unidades visuales y observadores · escenario sintético",
    construccion: "Tramos 1 y 2 del KML · Emplazamiento A · Salar"
  };
  const note = notes[scene] ?? (enabled.includes("comunas") ? "San Pedro de Atacama en turquesa · Salar en rojo"
    : "Área del salar y capas de la fase");
  byId("scene-map-note").textContent = note;
  sceneLayers.forEach(({toggle,layer,label}, id) => {
    toggle.checked = enabled.includes(id);
    if (map) {
      if (toggle.checked) layer.addTo(map);
      else layer.remove();
    } else {
      fallbackLayers.find(item => item.id === id).visible = toggle.checked;
    }
    label.classList.toggle("scene-layer-inactive", !toggle.checked);
  });
  byId("area-toggle").checked = true;
  if (map) polygon.setStyle({fillOpacity: ["flora-fauna","hidrogeologia","geoquimica-diseno"].includes(scene) ? 0 : .42});
  byId("cut-toggle").checked = scene === "reservorio-diseno" || scene === "operacion";
  chemistryCheckbox.checked = scene === "geoquimica-diseno";
  chemistryCheckbox.onchange();
  refreshLayerLegend(scene);
  updateMap();
  if (map && scene === "diseno") {
    map.fitBounds(sceneLayers.get("cuenca-superficial").layer.getBounds(),{padding:[18,18],maxZoom:11});
  } else if (map && scene === "lineas-base") {
    const envelope = sceneLayers.get("existing-2").layer.getBounds();
    map.fitBounds([[envelope.getSouth(),envelope.getCenter().lng],envelope.getNorthEast()],
      {padding:[14,14],maxZoom:11});
  } else if (map && scene === "flora-fauna") {
    map.fitBounds(sceneLayers.get("flora-influencia").layer.getBounds(),{padding:[24,24],maxZoom:13});
  } else if (map && scene === "paisaje") {
    map.fitBounds(sceneLayers.get("paisaje-observacion").layer.getBounds().pad(.18),{padding:[18,18],maxZoom:12});
  } else if (map && scene === "arqueologia") {
    map.fitBounds(polygon.getBounds().pad(.65),{padding:[20,20],maxZoom:12});
  } else if (map && scene === "hidrogeologia") {
    map.fitBounds(demOverlay.getBounds(),{padding:[18,18],maxZoom:12});
  } else if (map && scene === "construccion") {
    const routes = sceneLayers.get("existing-0").layer.getBounds();
    routes.extend(sceneLayers.get("existing-1").layer.getBounds());
    routes.extend(polygon.getBounds());
    map.fitBounds(routes,{padding:[24,24],maxZoom:10});
  } else if (map && regionalScene) {
    const bounds = polygon.getBounds().pad(0);
    sceneLayers.forEach(({toggle,layer}) => { if (toggle.checked) bounds.extend(layer.getBounds()); });
    map.fitBounds(bounds,{padding:[16,16],maxZoom:10});
  }
}
if (location.hash === "#reportabilidad") {
  history.replaceState(null,"","#operacion");
  byId("operacion").scrollIntoView({block:"start"});
}
activateScene(Math.max(0,scenes.indexOf(location.hash.slice(1))));
