import { useMekong } from "./context";
import { UI_COPY } from "@/lib/mekong/ui-copy";
export function useUiCopy() { return UI_COPY[useMekong().language]; }
