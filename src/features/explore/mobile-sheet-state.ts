export const MOBILE_SHEET_STATES = ["peek", "partial", "full"] as const;

export type MobileSheetState = (typeof MOBILE_SHEET_STATES)[number];

const DRAG_DISTANCE_THRESHOLD = 56;
const DRAG_VELOCITY_THRESHOLD = 0.42;

function stateIndex(state: MobileSheetState) {
  return MOBILE_SHEET_STATES.indexOf(state);
}

export function moveMobileSheetState(
  state: MobileSheetState,
  direction: -1 | 1,
): MobileSheetState {
  const nextIndex = Math.min(
    MOBILE_SHEET_STATES.length - 1,
    Math.max(0, stateIndex(state) + direction),
  );
  return MOBILE_SHEET_STATES[nextIndex];
}

export function toggleMobileSheetState(state: MobileSheetState): MobileSheetState {
  if (state === "full") return "partial";
  return moveMobileSheetState(state, 1);
}

export function resolveMobileSheetDrag(
  state: MobileSheetState,
  verticalOffset: number,
  velocity: number,
): MobileSheetState {
  if (verticalOffset <= -DRAG_DISTANCE_THRESHOLD || velocity <= -DRAG_VELOCITY_THRESHOLD) {
    return moveMobileSheetState(state, 1);
  }

  if (verticalOffset >= DRAG_DISTANCE_THRESHOLD || velocity >= DRAG_VELOCITY_THRESHOLD) {
    return moveMobileSheetState(state, -1);
  }

  return state;
}
