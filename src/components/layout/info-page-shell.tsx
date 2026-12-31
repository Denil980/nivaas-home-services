import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPlatformConfig, getServiceLocations } from "@/server/services-repo";

export async function InfoPageShell({
  eyebrow,
  title,
  description,
  wide = false,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const [config, locations] = await Promise.all([
    getPlatformConfig(),
    getServiceLocations(),
  ]);

  const containerClass = wide
    ? "mx-auto w-full max-w-[1440px] px-5 md:px-8 xl:px-12"
    : "container-page";

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader locations={locations} />
      <main className="flex-1">
        <section className="border-b border-brand-800/40 bg-green-fade py-12 sm:py-16 text-white">
          <div className={containerClass}>
            <nav aria-label="Breadcrumb" className="mb-4 text-[0.8125rem] text-white/75">
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <span className="mx-2 text-white/40">/</span>
              <span className="text-white">{title}</span>
            </nav>
            <p className="text-[0.75rem] font-bold uppercase tracking-[0.14em] text-brand-200">
              {eyebrow}
            </p>
            <h1 className="mt-2 font-heading text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-white/80">
              {description}
            </p>
          </div>
        </section>

        <section className="py-12 sm:py-16">
          <div className={containerClass}>{children}</div>
        </section>
      </main>
      <SiteFooter config={config} locations={locations} />
    </div>
  );
}
