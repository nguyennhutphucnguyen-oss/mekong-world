import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import { MekongProvider } from "@/components/mekong/context";
import { DiscoveryLocationProvider } from "@/components/mekong/discovery-location";
import { FirstRunGate } from "@/components/mekong/first-run-gate";
import { AppLockGate } from "@/components/mekong/app-lock";
import { Toaster } from "@/components/ui/sonner";
import appCss from "../styles.css?url";
import { RouteError } from "@/components/route-error";

function NotFoundComponent() {
 const uiCopy = useUiCopy();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{uiCopy.u_946cfeb1c5}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{uiCopy.u_e4c11e4ed6}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >{uiCopy.u_8a211a3b6f}</Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: UI_COPY.vi.u_ad6016449d },
      {
        name: "description",
        content: "Local Stories. Global Connections. Discover Vietnam’s Mekong Delta.",
      },
      { name: "author", content: UI_COPY.vi.u_ad6016449d },
      { property: "og:title", content: UI_COPY.vi.u_ad6016449d },
      {
        property: "og:description",
        content: "Local Stories. Global Connections. Discover Vietnam’s Mekong Delta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: RouteError,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <MekongProvider>
        <DiscoveryLocationProvider>
        <AppLockGate><FirstRunGate><main><Outlet /></main></FirstRunGate></AppLockGate>
        <Toaster />
        </DiscoveryLocationProvider>
      </MekongProvider>
    </QueryClientProvider>
  );
}
