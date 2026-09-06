"use client";

import { useEffect, useRef, useState } from "react";

import { VILNIUS_PROPOSAL_BOUNDS } from "./community-contract";

import styles from "./community.module.css";

export interface ProposalLocation {
  longitude: number;
  latitude: number;
  context: string;
}

export function LocationPicker({
  value,
  onChange,
  optional = false,
}: {
  value: ProposalLocation | null;
  onChange: (value: ProposalLocation | null) => void;
  optional?: boolean;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  const markerRef = useRef<import("mapbox-gl").Marker | null>(null);
  const setPointRef = useRef<((longitude: number, latitude: number) => void) | null>(null);
  const [status, setStatus] = useState("Choose a point in Vilnius.");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = elementRef.current;
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!container || !token) {
      setStatus("Map selection is unavailable until a public Mapbox token is configured.");
      return;
    }

    let cancelled = false;
    void import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled) return;
        const map = new mapboxgl.Map({
          accessToken: token,
          container,
          style: "mapbox://styles/mapbox/standard",
          center: [25.2797, 54.6872],
          zoom: 11.6,
          attributionControl: true,
        });
        mapRef.current = map;
        map.once("load", () => {
          if (cancelled) return;
          setReady(true);
          if (!value) setStatus("Map ready. Choose a point in Vilnius.");
        });
        const marker = new mapboxgl.Marker({ color: "#c84f37", draggable: true });
        markerRef.current = marker;
        const setPoint = (longitude: number, latitude: number) => {
          if (
            longitude < VILNIUS_PROPOSAL_BOUNDS.west ||
            longitude > VILNIUS_PROPOSAL_BOUNDS.east ||
            latitude < VILNIUS_PROPOSAL_BOUNDS.south ||
            latitude > VILNIUS_PROPOSAL_BOUNDS.north
          ) {
            setStatus("Choose a point inside the Vilnius contribution area.");
            return;
          }
          marker.setLngLat([longitude, latitude]).addTo(map);
          onChange({ longitude, latitude, context: "Point selected on the Vilnius map" });
          setStatus("Point selected. Add a human-readable location note below.");
        };
        setPointRef.current = setPoint;
        map.on("click", (event) => setPoint(event.lngLat.lng, event.lngLat.lat));
        marker.on("dragend", () => {
          const point = marker.getLngLat();
          setPoint(point.lng, point.lat);
        });
        if (value) marker.setLngLat([value.longitude, value.latitude]).addTo(map);
      })
      .catch(() => setStatus("The map could not load. Try again later."));

    return () => {
      cancelled = true;
      markerRef.current?.remove();
      mapRef.current?.remove();
      markerRef.current = null;
      mapRef.current = null;
      setPointRef.current = null;
    };
    // This map is intentionally scoped to the contribution route's container lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectCrosshair() {
    const map = mapRef.current;
    if (!map) return;
    const center = map.getCenter();
    setPointRef.current?.(center.lng, center.lat);
  }

  function moveCrosshair(x: number, y: number) {
    const map = mapRef.current;
    if (!map) return;
    map.panBy([x, y], { animate: false });
    setStatus("Crosshair moved. Confirm the map crosshair when it marks the place.");
  }

  function clearPoint() {
    markerRef.current?.remove();
    onChange(null);
    setStatus("No corrected point proposed. The canonical location is unchanged.");
  }

  return (
    <section className={styles.locationPicker} aria-labelledby="location-picker-title">
      <div>
        <h2 id="location-picker-title">
          {optional ? "Propose a corrected point (optional)" : "Place the point"}
        </h2>
        <p>
          Click the map or move it with the marker. This is evidence for review, not a
          canonical location.
        </p>
      </div>
      <div
        ref={elementRef}
        className={styles.locationMap}
        aria-label="Map for selecting a Vilnius proposal location"
      />
      <div
        className={styles.crosshairControls}
        aria-label="Keyboard map crosshair controls"
      >
        <button type="button" onClick={() => moveCrosshair(0, -80)} disabled={!ready}>
          Move crosshair north
        </button>
        <button type="button" onClick={() => moveCrosshair(-80, 0)} disabled={!ready}>
          Move crosshair west
        </button>
        <button type="button" onClick={() => moveCrosshair(80, 0)} disabled={!ready}>
          Move crosshair east
        </button>
        <button type="button" onClick={() => moveCrosshair(0, 80)} disabled={!ready}>
          Move crosshair south
        </button>
        <button type="button" onClick={selectCrosshair} disabled={!ready}>
          Confirm map crosshair
        </button>
        {optional && value ? (
          <button type="button" onClick={clearPoint}>
            Clear proposed point
          </button>
        ) : null}
      </div>
      <p role="status">{status}</p>
      {value ? (
        <p>
          <strong>Selected:</strong> {value.latitude.toFixed(5)} N,{" "}
          {value.longitude.toFixed(5)} E
        </p>
      ) : null}
    </section>
  );
}
