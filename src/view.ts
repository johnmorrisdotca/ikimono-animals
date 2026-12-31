/**
 * How the view is turned, tipped, zoomed and moved. It is the detail of the `kazoku-viewchange` event of Kazoku UI's `<kazoku-view-controls>`.
 *
 * @example
 * ```ts
 * import type { View } from "@johnmorrisdotca/ikimono-animals/element";
 *
 * const fromAbove: View = { yaw: 0, tilt: -60, zoom: 1, panX: 0, panY: 0 };
 * console.log(fromAbove.tilt);
 * ```
 */
export interface View {
  /** Degrees turned to the right. */
  yaw: number;
  /** Degrees tipped: below 0 the animal is seen from above. */
  tilt: number;
  /** 1 is the usual size. */
  zoom: number;
  /** Pixels moved to the right. */
  panX: number;
  /** Pixels moved down. */
  panY: number;
}
