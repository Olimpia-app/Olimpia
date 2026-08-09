import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AuthProvider } from "@/hooks/useAuth";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import {
  applyUserPrefsToDocument,
  getUserPrefs,
  hydrateUserPrefsFromCloud,
  resetUserPrefsHydration,
} from "@/hooks/useUserPrefs";
import { useAuth } from "@/hooks/useAuth";

function UserPrefsSync({ queryClient }: { queryClient: QueryClient }) {
  const { user } = useAuth();
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: ["olympiads-merged"] });
    if (!user) {
      resetUserPrefsHydration();
      return;
    }
    void hydrateUserPrefsFromCloud();
  }, [user?.id, queryClient]);
  return null;
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar para o início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Não foi possível carregar
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado. Tente novamente ou volte para o início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    applyUserPrefsToDocument(getUserPrefs());
    const handler = () => applyUserPrefsToDocument(getUserPrefs());
    window.addEventListener("olimpia:user-prefs", handler);
    return () => window.removeEventListener("olimpia:user-prefs", handler);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <UserPrefsSync queryClient={queryClient} />
        <div className="min-h-screen flex flex-col">
          <AppHeader />
          <main className="flex-1 pb-20 md:pb-0">
            <Outlet />
          </main>
          <MobileBottomNav />
        </div>
        <SonnerToaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
