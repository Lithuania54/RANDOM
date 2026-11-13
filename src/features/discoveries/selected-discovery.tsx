"use client";

import { useEffect, useRef, type PointerEvent } from "react";

import { DiscoveryVisual } from "@/features/discoveries/discovery-visual";
import {
  resolveMobileSheetDrag,
  toggleMobileSheetState,
  type MobileSheetState,
} from "@/features/explore/mobile-sheet-state";
import type { RankedDiscoveryView } from "@/features/recommendations/ranking-contract";
import { SaveButton } from "@/features/saved-places/save-button";
import type { SaveControlState } from "@/features/saved-places/use-saved-places";

interface SelectedDiscoveryProps {
  saveControl?: SaveControlState;
  onOpenDetail?: () => void;
  durableDetail?: boolean;
  discovery: RankedDiscoveryView;
  focusHeading?: boolean;
  saved: boolean;
  notice: string;
  layout?: "folio" | "split";
  actionLabel?: string;
  sheetState?: MobileSheetState;
  journeyContext?: {
    position: number;
    total: number;
    nextDiscovery: RankedDiscoveryView | null;
    found: boolean;
  };
  onClose: () => void;
  onSheetStateChange?: (state: MobileSheetState) => void;
  onSave: () => void;
  onRoute?: () => void;
  onFound?: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function SelectedDiscovery({
  saveControl,
  onOpenDetail,
  durableDetail = false,
  discovery,
  focusHeading = false,
  saved,
  notice,
  layout = "folio",
  actionLabel = "Add to journey",
  sheetState = "partial",
  journeyContext,
  onClose,
  onSheetStateChange,
  onSave,
  onRoute,
  onFound,
  onPrevious,
  onNext,
}: SelectedDiscoveryProps) {
  const titleId = `selected-${discovery.id}-${layout}-title`;
  const detailRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startTime: number;
    latestY: number;
    latestTime: number;
    dragged: boolean;
    captureTarget: HTMLElement;
  } | null>(null);
  const dragFrameRef = useRef<number | null>(null);
  const dragClickResetTimerRef = useRef<number | null>(null);
  const lastGestureWasDragRef = useRef(false);

  useEffect(
    () => () => {
      if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current);
      if (dragClickResetTimerRef.current !== null) {
        window.clearTimeout(dragClickResetTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
  }, [focusHeading]);

  function setDragOffset(offset: number) {
    if (dragFrameRef.current !== null) return;
    dragFrameRef.current = requestAnimationFrame(() => {
      dragFrameRef.current = null;
      const drag = dragRef.current;
      detailRef.current?.style.setProperty(
        "--mobile-sheet-drag-offset",
        `${drag ? drag.latestY - drag.startY : offset}px`,
      );
    });
  }

  function clearDragOffset() {
    if (dragFrameRef.current !== null) {
      cancelAnimationFrame(dragFrameRef.current);
      dragFrameRef.current = null;
    }
    detailRef.current?.style.removeProperty("--mobile-sheet-drag-offset");
    detailRef.current?.removeAttribute("data-sheet-dragging");
  }

  function handleSheetPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!onSheetStateChange || (event.pointerType === "mouse" && event.button !== 0))
      return;
    lastGestureWasDragRef.current = false;
    const now = performance.now();
    const eventTarget = event.target;
    const captureTarget =
      eventTarget instanceof HTMLElement
        ? (eventTarget.closest<HTMLElement>(".discovery-detail__sheet-handle") ??
          event.currentTarget)
        : event.currentTarget;
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startTime: now,
      latestY: event.clientY,
      latestTime: now,
      dragged: false,
      captureTarget,
    };
    if (typeof captureTarget.setPointerCapture === "function") {
      captureTarget.setPointerCapture(event.pointerId);
    }
    detailRef.current?.setAttribute("data-sheet-dragging", "true");
  }

  function handleSheetPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    drag.latestY = event.clientY;
    drag.latestTime = performance.now();
    drag.dragged ||= Math.abs(drag.latestY - drag.startY) > 8;
    setDragOffset(drag.latestY - drag.startY);
  }

  function finishSheetDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const offset = drag.latestY - drag.startY;
    const elapsed = Math.max(1, drag.latestTime - drag.startTime);
    lastGestureWasDragRef.current = drag.dragged;
    if (drag.dragged) {
      if (dragClickResetTimerRef.current !== null) {
        window.clearTimeout(dragClickResetTimerRef.current);
      }
      dragClickResetTimerRef.current = window.setTimeout(() => {
        lastGestureWasDragRef.current = false;
        dragClickResetTimerRef.current = null;
      }, 0);
    }
    clearDragOffset();
    dragRef.current = null;
    if (
      typeof drag.captureTarget.hasPointerCapture === "function" &&
      drag.captureTarget.hasPointerCapture(event.pointerId)
    ) {
      drag.captureTarget.releasePointerCapture(event.pointerId);
    }
    if (!drag.dragged || !onSheetStateChange) return;
    onSheetStateChange(resolveMobileSheetDrag(sheetState, offset, offset / elapsed));
  }

  function toggleSheet() {
    if (lastGestureWasDragRef.current) {
      lastGestureWasDragRef.current = false;
      return;
    }
    if (onSheetStateChange) onSheetStateChange(toggleMobileSheetState(sheetState));
  }

  const sheetControlLabel =
    sheetState === "full"
      ? "Collapse selected discovery to partial details"
      : sheetState === "peek"
        ? "Expand selected discovery to partial details"
        : "Expand selected discovery to full details";

  return (
    <article
      ref={detailRef}
      className="discovery-detail"
      data-layout={layout}
      data-sheet-state={sheetState}
      aria-labelledby={titleId}
    >
      <div
        className="discovery-detail__sheet-grab-area"
        onPointerDown={handleSheetPointerDown}
        onPointerMove={handleSheetPointerMove}
        onPointerUp={finishSheetDrag}
        onPointerCancel={finishSheetDrag}
      >
        <button
          type="button"
          className="discovery-detail__sheet-handle"
          aria-label={sheetControlLabel}
          aria-expanded={sheetState === "full"}
          onClick={toggleSheet}
        >
          <span aria-hidden="true" />
        </button>
      </div>
      <p className="discovery-detail__sheet-status" aria-live="polite">
        Discovery details: {sheetState}
      </p>
      <figure className="discovery-detail__image">
        <DiscoveryVisual key={discovery.id} discovery={discovery} />
      </figure>

      <div className="discovery-detail__copy">
        <p className="discovery-detail__found" aria-hidden="true">
          FOUND <span>Vilnius</span>
        </p>
        <p className="discovery-detail__context">
          {discovery.neighborhood} · {discovery.category}
        </p>
        <h1 ref={headingRef} id={titleId} tabIndex={-1}>
          {discovery.name}
        </h1>
        <p className="discovery-detail__sentence">{discovery.editorialSentence}</p>

        <div className="discovery-detail__reason">
          <span>Why it fits</span>
          <ul>
            {discovery.reasons.slice(0, 3).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        <ul className="discovery-detail__traits" aria-label="Relevant traits">
          {discovery.traits.slice(0, 4).map((trait) => (
            <li key={trait}>{trait.replace("-", " ")}</li>
          ))}
        </ul>

        <dl className="discovery-detail__facts">
          <div>
            <dt>Address</dt>
            <dd>{discovery.officialAddress}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>{discovery.priceContext}</dd>
          </div>
          <div>
            <dt>Best time</dt>
            <dd>{discovery.timeContext}</dd>
          </div>
          <div>
            <dt>Verified source</dt>
            <dd>
              <a href={discovery.sourceUrl} target="_blank" rel="noreferrer">
                Visit source ↗
              </a>
            </dd>
          </div>
        </dl>

        {journeyContext ? (
          <section className="discovery-detail__journey" aria-label="Journey context">
            <span>
              Stop {journeyContext.position} of {journeyContext.total}
            </span>
            <strong>
              {journeyContext.nextDiscovery
                ? `Onward to ${journeyContext.nextDiscovery.name}`
                : "The line ends here"}
            </strong>
          </section>
        ) : null}

        {discovery.communityFlag ? (
          <p className="discovery-detail__provenance">
            Community-suggested · details are being reviewed
          </p>
        ) : null}

        <p className="discovery-detail__notice" aria-live="polite">
          {notice}
        </p>

        <div className="discovery-detail__actions">
          {saveControl ? (
            <SaveButton state={saveControl} onClick={onSave} />
          ) : (
            <button type="button" aria-pressed={saved} onClick={onSave}>
              <i aria-hidden="true" /> {saved ? "Saved" : "Save"}
            </button>
          )}
          {onRoute ? (
            <button type="button" className="discovery-detail__route" onClick={onRoute}>
              {actionLabel} <span aria-hidden="true">→</span>
            </button>
          ) : null}
          {journeyContext && onFound ? (
            <button type="button" aria-pressed={journeyContext.found} onClick={onFound}>
              {journeyContext.found ? "Found" : "Mark found"}
            </button>
          ) : null}
        </div>

        {onOpenDetail && durableDetail ? (
          <button className="discovery-detail__permalink" type="button" onClick={onClose}>
            Back to Explore
          </button>
        ) : onOpenDetail ? (
          <a
            className="discovery-detail__permalink"
            href={`/discoveries/${discovery.slug}`}
            onClick={(event) => {
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              onOpenDetail();
            }}
          >
            Open place page ↗
          </a>
        ) : null}

        <div
          className="discovery-detail__sequence-controls"
          aria-label="Move between discoveries"
        >
          <button type="button" onClick={onPrevious} aria-label="Previous ranked discovery">
            ←
          </button>
          <span>More nearby</span>
          <button type="button" onClick={onNext} aria-label="Next ranked discovery">
            →
          </button>
        </div>
      </div>

      <button
        type="button"
        className="discovery-detail__close"
        onClick={onClose}
        aria-label="Close selected discovery"
      >
        <span aria-hidden="true">×</span>
      </button>
    </article>
  );
}
