// ===== EINSTELLUNGEN: nur diese Datei musst du anpassen =====

// An diese Adresse gehen die Meldungen (steht öffentlich im Code, am besten eine eigene Adresse).
const FEEDBACK_EMAIL = "DEINE-ADRESSE@gmail.com";

// Neue Karte = neuen Block ergänzen (Komma dazwischen nicht vergessen).
const LAYERS = [
    {
        title: "Tree Species Germany",
        subtitle: "2022 · DLR / EOC",
        url: "https://geoservice.dlr.de/eoc/land/wms",
        layer: "TREE_SPECIES_DE_2022",
        attribution: "Tree species © DLR (2025), CC BY 4.0",
        visible: true
    }
    // , {
    //     title: "Name der zweiten Karte",
    //     subtitle: "Jahr · Anbieter",
    //     url: "https://.../wms",
    //     layer: "TECHNISCHER_LAYERNAME",
    //     attribution: "© Anbieter, Lizenz",
    //     visible: false
    // }
];

// Auswahlliste, passend zu den Klassen der DLR-Karte.
const SPECIES = [
    "Pine", "Spruce", "Douglas fir", "Larch", "Fir",
    "Beech", "Oak", "Birch", "Alder", "Other tree species",
    "Canopy cover loss", "No forest", "Unknown"
];
