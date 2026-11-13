"use client";

import { useEffect, useRef, useState } from "react";

import { VILNIUS_PROPOSAL_BOUNDS } from "@/features/community/community-contract";

import styles from "./visual-direction.module.css";

export interface V2PickedLocation {
  longitude: number;
  latitude: number;
  buildingSelected: boolean;
}

export function V2LocationPicker({
  value,
  onChange,
}: {
  value: V2PickedLocation | null;
  onChange: (location: V2PickedLocation) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  const markerRef = useRef<import("mapbox-gl").Marker | null>(null);
  const buildingRef = useRef<import("mapbox-gl").TargetFeature | null>(null);
  const [pending, setPending] = useState<V2PickedLocation | null>(value);
  const [ready, setReady] = useState(false);
  const [confirmed, setConfirmed] = useState(Boolean(value));
  const [status, setStatus] = useState("Move the map, then choose a building or point.");

  useEffect(() => {
    const container = containerRef.current;
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!container || !token) {
      setStatus("Map selection is unavailable right now.");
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
          center: value ? [value.longitude, value.latitude] : [25.2797, 54.6872],
          zoom: value ? 17 : 16,
          pitch: 0,
          bearing: 0,
          minZoom: 10.5,
          maxBounds: [
            [VILNIUS_PROPOSAL_BOUNDS.west, VILNIUS_PROPOSAL_BOUNDS.south],
            [VILNIUS_PROPOSAL_BOUNDS.east, VILNIUS_PROPOSAL_BOUNDS.north],
          ],
          attributionControl: true,
          config: {
            basemap: {
              theme: "custom",
              lightPreset: "day",
              colorLand: "#f2eadb",
              colorWater: "#66b9df",
              colorGreenspace: "#78ad68",
              colorBuildings: "#c8bba8",
              colorRoads: "#fff9ed",
              colorTrunks: "#e8c66b",
              colorMotorways: "#d98260",
              colorBuildingHighlight: "#f5c64f",
              colorBuildingSelect: "#e76f51",
              show3dObjects: false,
              show3dBuildings: false,
              show3dLandmarks: false,
              showPointOfInterestLabels: false,
              showTransitLabels: false,
              showIndoor: false,
            },
          },
        });
        mapRef.current = map;
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

        const marker = new mapboxgl.Marker({ color: "#e76f51", draggable: true });
        markerRef.current = marker;
        if (value) marker.setLngLat([value.longitude, value.latitude]).addTo(map);

        function clearBuilding() {
          if (!buildingRef.current) return;
          try {
            map.setFeatureState(buildingRef.current, { select: false });
          } catch {
            // Standard tiles can replace a previously rendered building feature.
          }
          buildingRef.current = null;
        }

        function choosePoint(
          longitude: number,
          latitude: number,
          buildingSelected: boolean,
        ) {
          const next = { longitude, latitude, buildingSelected };
          marker.setLngLat([longitude, latitude]).addTo(map);
          setPending(next);
          setConfirmed(false);
          setStatus(
            buildingSelected
              ? "Building footprint selected. Confirm the coordinates below."
              : "Point selected. Confirm the coordinates below.",
          );
        }

        map.once("load", () => {
          if (cancelled) return;
          setReady(true);
          setStatus("Map ready. Click a building or choose any point in Vilnius.");
        });

        map.on("click", (event) => {
          clearBuilding();
          let selectedBuilding: import("mapbox-gl").TargetFeature | null = null;
          try {
            selectedBuilding =
              map.queryRenderedFeatures(event.point, {
                target: { featuresetId: "buildings", importId: "basemap" },
              })[0] ?? null;
          } catch {
            selectedBuilding = null;
          }
          if (selectedBuilding) {
            buildingRef.current = selectedBuilding;
            try {
              map.setFeatureState(selectedBuilding, { select: true });
            } catch {
              selectedBuilding = null;
              buildingRef.current = null;
            }
          }
          choosePoint(event.lngLat.lng, event.lngLat.lat, Boolean(selectedBuilding));
        });

        marker.on("dragend", () => {
          clearBuilding();
          const point = marker.getLngLat();
          choosePoint(point.lng, point.lat, false);
        });
      })
      .catch(() => setStatus("The map could not load. Try again later."));

    return () => {
      cancelled = true;
      if (buildingRef.current && mapRef.current) {
        try {
          mapRef.current.setFeatureState(buildingRef.current, { select: false });
        } catch {
          // The feature may no longer be present during teardown.
        }
      }
      markerRef.current?.remove();
      mapRef.current?.remove();
      markerRef.current = null;
      mapRef.current = null;
      buildingRef.current = null;
    };
    // This review map owns one instance for the Location chapter's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseCrosshair() {
    const map = mapRef.current;
    if (!map) return;
    const center = map.getCenter();
    markerRef.current?.setLngLat(center).addTo(map);
    setPending({ longitude: center.lng, latitude: center.lat, buildingSelected: false });
    setConfirmed(false);
    setStatus("Map centre selected. Confirm the coordinates below.");
  }

  function moveMap(x: number, y: number) {
    mapRef.current?.panBy([x, y], { animate: false });
    setConfirmed(false);
    setStatus("Map moved. Use the centre point or click a building.");
  }

  function confirmLocation() {
    if (!pending) return;
    onChange(pending);
    setConfirmed(true);
    setStatus(
      pending.buildingSelected
        ? "Building coordinates chosen for editorial review."
        : "Point coordinates chosen for editorial review.",
    );
  }

  return (
    <div className={styles.phase2tLocationPicker} data-ready={ready}>
      <div className={styles.locationPickerTopline}>
        <p role="status">{status}</p>
      </div>

      <div className={styles.phase2tLocationMapFrame}>
        <div
          ref={containerRef}
          className={styles.phase2tLocationMap}
          aria-label="Interactive map for choosing a Vilnius proposal location"
        />
        <span className={styles.locationCrosshair} aria-hidden="true" />
      </div>

      <div className={styles.locationPickerControls} aria-label="Move the location map">
        <button type="button" onClick={() => moveMap(0, -72)} disabled={!ready}>
          North
        </button>
        <button type="button" onClick={() => moveMap(-72, 0)} disabled={!ready}>
          West
        </button>
        <button type="button" onClick={() => moveMap(72, 0)} disabled={!ready}>
          East
        </button>
        <button type="button" onClick={() => moveMap(0, 72)} disabled={!ready}>
          South
        </button>
        <button type="button" onClick={chooseCrosshair} disabled={!ready}>
          Use map centre
        </button>
      </div>

      <div className={styles.locationPickerDecision}>
        <div>
          <span>Chosen location</span>
          <strong>
            {pending
              ? `${pending.latitude.toFixed(6)} N, ${pending.longitude.toFixed(6)} E`
              : "No point chosen"}
          </strong>
          {pending ? (
            <small>{pending.buildingSelected ? "Building footprint" : "Map point"}</small>
          ) : null}
        </div>
        <button type="button" onClick={confirmLocation} disabled={!pending}>
          {confirmed
            ? "Location chosen"
            : pending?.buildingSelected
              ? "Use this building"
              : "Use this point"}
        </button>
        {confirmed ? (
          <button type="button" onClick={() => setConfirmed(false)}>
            Change location
          </button>
        ) : null}
      </div>
    </div>
  );
}
