"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

/**
 * Map of partner pharmacies (Admin p.36) — Leaflet with OpenStreetMap tiles (no API key).
 * Markers are circles (no image assets). Selecting a row highlights its marker and opens the popup.
 *
 * @param {object[]} items      pharmacies with lat / lng
 * @param {string}   selectedId
 * @param {Function} onSelect   (id) => void
 * @param {object}   pick       { lat, lng, onPick(lat, lng) } — single-marker "click to place" mode for the edit drawer
 */
export default function PharmacyMap({ items = [], selectedId, onSelect, pick, className, label = "Map of partner pharmacies" }) {
  const box = useRef(null);
  const map = useRef(null);
  const L = useRef(null);
  const layer = useRef(null);
  const markers = useRef(new Map());
  const onSelectRef = useRef(onSelect);
  const pickRef = useRef(pick);

  useEffect(() => {
    onSelectRef.current = onSelect;
    pickRef.current = pick;
  });

  // Create the map once (Leaflet needs the browser)
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      if (cancelled || map.current || !box.current) return;
      L.current = mod.default ?? mod;
      map.current = L.current.map(box.current, { zoomControl: true, attributionControl: true }).setView([45.46, 9.19], 5);
      L.current
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' })
        .addTo(map.current);
      layer.current = L.current.layerGroup().addTo(map.current);
      map.current.on("click", (e) => pickRef.current?.onPick?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))));
      draw();
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function draw() {
    if (!map.current || !L.current) return;
    layer.current.clearLayers();
    markers.current.clear();
    const points = pick ? (pick.lat != null && pick.lng != null ? [{ id: "pick", lat: pick.lat, lng: pick.lng, name: "Pharmacy location" }] : []) : items.filter((p) => p.lat != null && p.lng != null);
    for (const p of points) {
      const on = p.id === selectedId || p.id === "pick";
      const marker = L.current
        .circleMarker([p.lat, p.lng], { radius: on ? 10 : 7, weight: 2, color: "#fff", fillColor: p.status === "paused" ? "#7a86b0" : on ? "#6d4ae0" : "#0f1e4a", fillOpacity: 1 })
        .addTo(layer.current);
      if (!pick) {
        marker.bindPopup(`<strong>${escapeHtml(p.name)}</strong><br>${escapeHtml(p.address)}, ${escapeHtml(p.postcode ?? "")} ${escapeHtml(p.city)}${p.openingHours ? `<br>Open ${escapeHtml(p.openingHours)}` : ""}<br>${p.eRx ? "e-Rx ✓" : "No e-Rx"}`);
        marker.on("click", () => onSelectRef.current?.(p.id));
      }
      markers.current.set(p.id, marker);
    }
    if (points.length && !selectedId) {
      const bounds = L.current.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.current.fitBounds(bounds, { padding: [32, 32], maxZoom: pick ? 15 : 13 });
    }
  }

  useEffect(() => {
    draw();
    const m = selectedId && markers.current.get(selectedId);
    if (m && map.current) {
      map.current.setView(m.getLatLng(), Math.max(map.current.getZoom(), 14));
      m.openPopup();
    }
  }, [items, selectedId, pick?.lat, pick?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={box} className={className} role="region" aria-label={label} />;
}

function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
