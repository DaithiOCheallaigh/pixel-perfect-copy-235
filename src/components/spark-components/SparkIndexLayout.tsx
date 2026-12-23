import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import HiringCTA from "../HiringCTA";
import SparkBreadcrumb from "./SparkBreadcrumb";

interface SparkIndexLayoutProps {
  title: string;
  intro: string;
  /** The other index page, linked at the foot. */
  sibling: { to: string; label: string };
  /** The cards, as list items. */
  children: ReactNode;
}

/** Shared frame for the Features and Components index pages. */
export default function SparkIndexLayout({ title, intro, sibling, children }: SparkIndexLayoutProps) {
  const link = "text-muted-foreground transition-colors hover:text-foreground";
  return (
    <main className="overflow-x-hidden pt-24">
      <section className="px-6 pb-24 pt-12 md:px-12 md:pb-32 md:pt-20 lg:px-24">
        <div className="mx-auto max-w-6xl">
          <SparkBreadcrumb current={title} />
          <h1 className="mt-6 text-4xl font-black tracking-tighter md:text-6xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">{intro}</p>
          <ul className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 md:mt-16 md:gap-6 lg:grid-cols-3">{children}</ul>
          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm">
            <Link to="/work/spark" className={link}>← Back to MedEd Workspace</Link>
            <Link to={sibling.to} className={link}>{sibling.label} →</Link>
          </div>
        </div>
      </section>
      <hr className="swiss-hr mx-6 md:mx-12 lg:mx-24" />
      <HiringCTA />
    </main>
  );
}
