// A thin React wrapper round `<ikimono-animal>`.
import { createElement, type HTMLAttributes, type ReactElement, type Ref, useEffect } from "react";
import type { IkimonoAnimal as AnimalElement } from "./element.ts";

/**
 * The props of `IkimonoAnimal`: the element's attributes, and any other HTML attribute.
 *
 * @example
 * ```ts
 * import type { IkimonoAnimalProps } from "@johnmorrisdotca/ikimono-animals/react";
 *
 * const props: IkimonoAnimalProps = { animal: "manta", paused: true };
 * console.log(props.animal);
 * ```
 */
export interface IkimonoAnimalProps extends HTMLAttributes<HTMLElement> {
  /** The id of an animal, such as `clownfish`. */
  animal?: string;
  /** How many. Left out, schooling animals come in a small school. */
  count?: number;
  /** `water`, `sky`, `room`, `none` or a CSS colour. */
  background?: string;
  /** Holds it still. */
  paused?: boolean;
  /** What a screen reader says. Left out, the animal's name. */
  label?: string;
  /** The element itself, with `play()`, `pause()` and `startle()`. */
  ref?: Ref<AnimalElement>;
}

/**
 * `<ikimono-animal>` as a React component. It loads the element in the browser, after the first render.
 *
 * @param props - The {@link IkimonoAnimalProps}.
 * @returns The `<ikimono-animal>` React element.
 * @example
 * ```ts
 * import { createElement } from "react";
 * import { renderToStaticMarkup } from "react-dom/server";
 * import { IkimonoAnimal } from "@johnmorrisdotca/ikimono-animals/react";
 *
 * console.log(renderToStaticMarkup(createElement(IkimonoAnimal, { animal: "manta" })));
 * ```
 */
export function IkimonoAnimal({ paused, ...rest }: IkimonoAnimalProps): ReactElement {
  useEffect(() => {
    void import("./element.ts");
  }, []);
  return createElement("ikimono-animal", { ...rest, paused: paused ? "" : undefined });
}
