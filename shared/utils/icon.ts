import { isUUID } from "validator";
import { IconType } from "../types";
import { iconNames } from "./IconNames";
const builtInIconNames = new Set<string>(iconNames);
export const determineIconType = (
  icon?: string | null
): IconType | undefined => {
  if (!icon) {
    return;
  }
  return builtInIconNames.has(icon)
    ? IconType.SVG
    : isUUID(icon)
      ? IconType.Custom
      : IconType.Emoji;
};
