// German Forest Observation: map, legend and validation

const map = L.map("map").setView([51.1657, 10.4515], 6);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
}).addTo(map);

const $ = id => document.getElementById(id);
const say = text => { $("message").textContent = text; };

// ---------- Legend ----------
const legend = L.control({ position: "bottomright" });
legend.onAdd = function () {
    const box = L.DomUtil.create("details", "legend");
    box.open = window.innerWidth > 800;
    box.innerHTML = "<summary>Legend</summary><div></div>";
    L.DomEvent.disableClickPropagation(box);
    L.DomEvent.disableScrollPropagation(box);
    return box;
};
legend.addTo(map);

function updateLegend() {
    const body = legend.getContainer().querySelector("div");
    body.innerHTML = "";
    LAYERS.forEach((cfg, i) => {
        if (!map.hasLayer(wmsLayers[i])) return;
        const title = document.createElement("strong");
        title.textContent = cfg.title;
        const img = document.createElement("img");
        const separator = cfg.url.includes("?") ? "&" : "?";
        img.src = cfg.url + separator +
            "SERVICE=WMS&VERSION=1.1.1&REQUEST=GetLegendGraphic&FORMAT=image/png&LAYER=" +
            encodeURIComponent(cfg.layer);
        img.alt = "Legend: " + cfg.title;
        img.onerror = () => img.replaceWith("Legend could not be loaded.");
        body.append(title, img);
    });
    if (!body.childElementCount) body.textContent = "No map selected.";
}

// ---------- Map layers ----------
const wmsLayers = LAYERS.map(cfg => {
    const layer = L.tileLayer.wms(cfg.url, {
        layers: cfg.layer,
        format: "image/png",
        transparent: true,
        version: "1.1.1",
        attribution: cfg.attribution
    });
    layer.on("tileload", () => { $("status").textContent = "● MAP LOADED"; });
    layer.on("tileerror", () => { $("status").textContent = "● MAP SERVICE ERROR"; });
    return layer;
});

LAYERS.forEach((cfg, i) => {
    const row = document.createElement("label");
    row.className = "map-option";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = cfg.visible;
    const text = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = cfg.title;
    const sub = document.createElement("small");
    sub.textContent = cfg.subtitle;
    text.append(name, sub);
    row.append(box, text);
    $("layerList").append(row);

    if (cfg.visible) wmsLayers[i].addTo(map);
    box.addEventListener("change", () => {
        if (box.checked) wmsLayers[i].addTo(map);
        else map.removeLayer(wmsLayers[i]);
        updateLegend();
    });
});
updateLegend();

// ---------- Feedback ----------
const feedbackData = [];  // only for this visit, nothing is stored on the device

function mailText(entry) {
    return Object.entries(entry).map(([key, value]) => key + ": " + value).join("\n") +
        "\nmap_link: https://www.openstreetmap.org/?mlat=" + entry.latitude +
        "&mlon=" + entry.longitude + "#map=17/" + entry.latitude + "/" + entry.longitude;
}

// Shows the prepared e-mail: as a link, and as text for people who only use webmail
function buildResult(entry) {
    const subject = "GFO validation: " + entry.species + " / " + entry.validation;
    const text = mailText(entry);
    const box = document.createElement("div");
    box.className = "feedback-form";
    box.innerHTML = `
        <h3>One more step</h3>
        <p>Open the e-mail and press <b>Send</b>.</p>
        <a class="mail-button">Open e-mail</a>
        <label>No mail program? Copy this text and send it to <span></span>
            <textarea readonly rows="6"></textarea>
        </label>`;
    box.querySelector("a").href = "mailto:" + FEEDBACK_EMAIL +
        "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
    box.querySelector("span").textContent = FEEDBACK_EMAIL;
    box.querySelector("textarea").value = text;
    return box;
}

function buildForm(latlng) {
    const form = document.createElement("form");
    form.className = "feedback-form";
    form.innerHTML = `
        <h3>Validate this location</h3>
        <p>Latitude: ${latlng.lat.toFixed(6)}<br>Longitude: ${latlng.lng.toFixed(6)}</p>
        <label>Observed tree species
            <select name="species" required>
                <option value="">Select species</option>
                ${SPECIES.map(s => `<option>${s}</option>`).join("")}
            </select>
        </label>
        <label>Is the map classification correct?
            <select name="validation" required>
                <option value="">Select answer</option>
                <option>Correct</option>
                <option>Incorrect</option>
                <option>Uncertain</option>
            </select>
        </label>
        <label>Additional comments
            <textarea name="comment" maxlength="500" placeholder="Describe your observation..."></textarea>
        </label>
        <p>You send your entry yourself by e-mail. <a href="datenschutz.html" target="_blank">Datenschutz</a></p>
        <button type="submit">Prepare e-mail</button>`;
    return form;
}

map.on("click", event => {
    const latlng = event.latlng.wrap();
    const form = buildForm(latlng);
    const popup = L.popup({ minWidth: 240, maxHeight: 340 })
        .setLatLng(latlng)
        .setContent(form)
        .openOn(map);

    form.addEventListener("submit", e => {
        e.preventDefault();
        const data = new FormData(form);
        const entry = {
            latitude: latlng.lat.toFixed(6),
            longitude: latlng.lng.toFixed(6),
            species: data.get("species"),
            validation: data.get("validation"),
            comment: data.get("comment"),
            maps: LAYERS.filter((c, i) => map.hasLayer(wmsLayers[i])).map(c => c.layer).join(" "),
            timestamp: new Date().toISOString()
        };
        feedbackData.push(entry);

        popup.setContent(buildResult(entry));
        L.marker(latlng).addTo(map);
        say("Please send the prepared e-mail to complete your validation.");
    });
});

// ---------- CSV export (entries from this visit) ----------
$("exportBtn").addEventListener("click", () => {
    if (!feedbackData.length) {
        alert("No feedback has been collected yet.");
        return;
    }
    const headers = ["latitude", "longitude", "species", "validation", "comment", "maps", "timestamp"];
    const cell = value => {
        let text = String(value ?? "");
        if (/^[=+@]/.test(text)) text = "'" + text;  // no formulas in Excel
        return '"' + text.replace(/"/g, '""') + '"';
    };
    const csv = [headers.join(","), ...feedbackData.map(e => headers.map(h => cell(e[h])).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "GFO_validation_data.csv";
    link.click();
    URL.revokeObjectURL(url);
});

// Keep the map size correct when the layout changes
new ResizeObserver(() => map.invalidateSize()).observe($("map"));
