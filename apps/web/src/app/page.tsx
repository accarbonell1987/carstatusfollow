import { BoxesIcon } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <section className="from-background to-muted/20 border-b bg-gradient-to-b">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 flex justify-center">
              <div className="bg-primary/10 rounded-full p-4">
                <BoxesIcon className="text-primary h-12 w-12" />
              </div>
            </div>
            <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              Web
            </h1>
            <p className="text-muted-foreground mb-8 text-lg md:text-xl">
              web webapp
            </p>
            <p className="text-muted-foreground text-sm">
              No features yet. Create your first one under{' '}
              <code className="bg-muted rounded px-1.5 py-0.5">src/features/</code> and add
              a thin route wrapper in <code className="bg-muted rounded px-1.5 py-0.5">src/app/</code>.
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-8 text-center text-2xl font-semibold">Screaming Architecture</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="bg-card rounded-lg border p-6">
              <h3 className="mb-2 font-semibold">Feature-based Structure</h3>
              <p className="text-muted-foreground text-sm">
                Each feature is self-contained: its own page, components, hooks and types.
              </p>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="mb-2 font-semibold">Shared Primitives</h3>
              <p className="text-muted-foreground text-sm">
                Tables, pagination and CRUD state live in @core/ui and @core/core — not copied here.
              </p>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="mb-2 font-semibold">Domain Services</h3>
              <p className="text-muted-foreground text-sm">
                Centralized service registry with @core/core for type-safe API calls.
              </p>
            </div>
            <div className="bg-card rounded-lg border p-6">
              <h3 className="mb-2 font-semibold">Thin App Router Pages</h3>
              <p className="text-muted-foreground text-sm">
                Route pages are thin wrappers that re-export feature components.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
