/*  World Metal-Detecting Map  –  public-domain demo  */
const map = L.map('map').setView([20, 0], 2);

/* 1. Base layers */
const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap'
});
const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Tiles &copy; Esri'
});
const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenTopoMap'
});
osm.addTo(map);

/* 2. Tiny helper – color by metal */
function color(metal) {
  return {
    gold: '#FFD700',
    silver: '#C0C0C0',
    copper: '#B87333',
    lead: '#454545',
    zinc: '#7B7B7B'
  }[metal.toLowerCase()] || '#3388ff';
}

/* 3. Metal layer (USGS MRDS via ArcGIS REST) */
const metal = L.esri.featureLayer({
  url: 'https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/MRDS_/FeatureServer/0',
  pointToLayer(geojson, latlng) {
    const props = geojson.properties;
    const m = (props['COMMODITY'] || '').toLowerCase();
    const likely = /gold|silver|copper|lead|zinc/.test(m) ? m : 'other';
    return L.circleMarker(latlng, {
      radius: 5,
      color: '#000',
      weight: 1,
      fillColor: color(likely),
      fillOpacity: 0.8
    });
  },
  onEachFeature(f, layer) {
    const p = f.properties;
    const metals = p.COMMODITY || 'Unknown';
    const name   = p.SITE_NAME  || 'Unknown site';
    layer.bindPopup(`<b>${name}</b><br/>
                     Metals: <b>${metals}</b><br/>
                     Type: ${p.DEPOSIT_TYPE || 'N/A'}`);
  }
});

/* 4. Parks / protected areas (US only, simplified) */
const parks = L.esri.featureLayer({
  url: 'https://services1.arcgis.com/fBc8EJBxQRMcHlei/ArcGIS/rest/services/PADUS3_0/FeatureServer/0',
  simplifyFactor: 0.5,
  precision: 4,
  style() {
    return { color: '#2ca02c', weight: 1.5, opacity: 0.7, fillOpacity: 0.15 };
  },
  onEachFeature(f, layer) {
    const p = f.properties;
    const agency = p.AGENCY_NAME || 'Agency not listed';
    const unit   = p.UNIT_NAME   || 'Protected area';
    layer.bindPopup(`<b>${unit}</b><br/>Agency: ${agency}<br/>
                     Detecting: <b>Check local rules</b>`);
  }
});

/* 5. Controls */
const base = { Streets: osm, Satellite: sat, Topo: topo };
const over = { 'Metal deposits': metal, 'Parks & protected': parks };
L.control.layers(base, over, { position: 'topright' }).addTo(map);

/* 6. Legend */
const legend = L.control({ position: 'bottomleft' });
legend.onAdd = () => {
  const div = L.DomUtil.create('div', 'legend'),
        grades = ['gold', 'silver', 'copper', 'lead', 'zinc'];
  div.innerHTML += '<b>Likely metals</b><br>';
  grades.forEach(g => {
    div.innerHTML +=
      '<i style="background:' + color(g) + '"></i> ' + g + '<br>';
  });
  return div;
};
legend.addTo(map);

/* 7. Optional: load Esri Leaflet if not already present */
(function check() {
  if (!window.L.esri) {
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/esri-leaflet@3/dist/esri-leaflet.js';
    s.onload = () => metal.addTo(map);
    document.head.appendChild(s);
  } else metal.addTo(map);
})();
