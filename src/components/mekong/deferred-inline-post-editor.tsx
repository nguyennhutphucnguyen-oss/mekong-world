import { lazy, Suspense, type ComponentProps } from "react";
import { useUiCopy } from "./use-ui-copy";

const Editor = lazy(() => import("./inline-post-editor").then(module => ({ default: module.InlinePostEditor })));
export function DeferredInlinePostEditor(props: ComponentProps<typeof Editor>) {
  const copy = useUiCopy();
  return <Suspense fallback={<p role="status" className="p-4 text-sm text-muted-foreground">{copy.u_577a1d5910}</p>}><Editor {...props} /></Suspense>;
}