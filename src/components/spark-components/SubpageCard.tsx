import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { Thumb } from "./Thumbs";
import { imgDims } from "../../data/imageDimensions";
import type { SparkComponentEntry } from "../../data/sparkComponents";
import type { SparkFeatureEntry } from "../../data/sparkFeatures";

interface SubpageCardProps {
  to: string;
  title: string;
  summary: string;
  cta: string;
  heading?: "h2" | "h4";
  /** `live` is true while the card is hovered or focused. */
  preview: (live: boolean) => ReactNode;
}

/** Card that leads from the MedEd case study to one of its sub-pages. */
export function SubpageCard({ to, title, summary, cta, heading: Heading = "h4", preview }: SubpageCardProps) {
  const [live, setLive] = useState(false);
  return (
    <Link
      to={to}
      onMouseEnter={() => setLive(true)}
      onMouseLeave={() => setLive(false)}
      onFocus={() => setLive(true)}
      onBlur={() => setLive(false)}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-1.5 transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl">
        <div className="absolute inset-0 transition-transform duration-300 motion-safe:group-hover:scale-[1.01]">{preview(live)}</div>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <Heading className="text-lg font-semibold text-foreground">{title}</Heading>
        <p className="text-sm text-muted-foreground">{summary}</p>
        <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-semibold text-foreground">
          {cta}
          <ArrowRight size={16} aria-hidden="true" className="transition-transform motion-safe:group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

/** Still image; the clip loads and plays only while the card is hovered or focused. */
function ClipPreview({ poster, src, live }: { poster: string; src: string; live: boolean }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const on = live && !reduce;
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (on) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
      setPlaying(false);
    }
  }, [on]);
  return (
    <>
      <video ref={ref} src={src} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" onPlaying={() => setPlaying(true)} className="absolute inset-0 h-full w-full bg-black object-cover" />
      <img src={poster} alt="" {...imgDims(poster)} loading="lazy" decoding="async" className={`no-lightbox absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${on && playing ? "opacity-0" : "opacity-100"}`} />
    </>
  );
}

export const FeatureCard = ({ feature, heading }: { feature: SparkFeatureEntry; heading?: "h2" | "h4" }) => (
  <SubpageCard
    to={`/work/spark/features/${feature.id}`}
    title={feature.title}
    summary={feature.summary}
    cta="Explore feature"
    heading={heading}
    preview={(live) => <ClipPreview poster={feature.poster} src={feature.video.src} live={live} />}
  />
);

export const ComponentCard = ({ component, heading }: { component: SparkComponentEntry; heading?: "h2" | "h4" }) => (
  <SubpageCard
    to={`/work/spark/components/${component.id}`}
    title={component.title}
    summary={component.summary}
    cta="Try it"
    heading={heading}
    preview={(live) => <Thumb id={component.id} live={live} />}
  />
);
