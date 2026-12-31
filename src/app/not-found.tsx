import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-canvas-2">
      <div className="container-page py-6">
        <Link href="/" aria-label="Nivaas home">
          <BrandLogo />
        </Link>
      </div>
      <div className="container-page flex flex-1 items-center justify-center py-16">
        <div className="max-w-lg text-center">
          <p className="eyebrow">404 — Page not found</p>
          <h1 className="mt-3 font-heading text-[2rem] font-extrabold tracking-[-0.025em] text-ink-900">
            This page is not available
          </h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-500">
            The link may be old or the service may no longer be published. You can
            return home or browse the current service catalog.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to home
              </Button>
            </Link>
            <Link href="/services">
              <Button size="lg" className="w-full sm:w-auto">
                <Search className="size-4" aria-hidden="true" />
                Browse services
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
