import { Link, useParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import CaseImage from "../components/CaseImage";
import CaseStudyVideo from "../components/CaseStudyVideo";
import { CardGrid, Prose } from "../components/case-study/CaseLayout";
import HiringCTA from "../components/HiringCTA";
import { getSparkFeature, nextSparkFeature } from "../data/sparkFeatures";
import NotFound from "./NotFound";

export default function SparkFeatureDetail() {
  const { slug } = useParams();
  const f = getSparkFeature(slug);
  if (!f) return <NotFound />;
  const next = nextSparkFeature(f.id);

  return (
    <main className="overflow-x-hidden pt-24">
      <SEO title={`${f.title} · MedEd Workspace`} description={f.purpose} noindex />
      <section className="px-6 pb-24 pt-12 md:px-12 md:pb-32 md:pt-20 lg:px-24">
        <div key={f.id} className="mx-auto max-w-5xl">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              <li><Link to="/work/spark" className="transition-colors hover:text-foreground">MedEd Workspace</Link></li>
              <li aria-hidden="true"><ChevronRight size={14} /></li>
              <li><Link to="/work/spark#features" className="transition-colors hover:text-foreground">Features</Link></li>
              <li aria-hidden="true"><ChevronRight size={14} /></li>
              <li aria-current="page" className="text-foreground">{f.title}</li>
            </ol>
          </nav>
          <h1 className="mt-6 text-4xl font-black tracking-tighter md:text-5xl">{f.title}</h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">{f.purpose}</p>
          <CaseStudyVideo src={f.video.src} ariaLabel={f.video.alt} className="mt-10 rounded-2xl md:mt-12" />

          {f.sections.map((s) => (
            <section key={s.title} className="mt-16 md:mt-20">
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{s.title}</h2>
              {s.text && <Prose text={s.text} className="mt-4" />}
              {s.video && <CaseStudyVideo src={s.video.src} ariaLabel={s.video.alt} className="mt-8 rounded-2xl" />}
              {s.image && <CaseImage src={s.image.src} alt={s.image.alt} className="mt-8" />}
              {s.clips && (
                <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
                  {s.clips.map((clip) => (
                    <div key={clip.title}>
                      <CaseStudyVideo src={clip.src} ariaLabel={clip.alt} className="rounded-2xl" />
                      <h3 className="mb-2 mt-4 text-lg font-bold text-foreground">{clip.title}</h3>
                      <p className="text-[15px] leading-[1.7] text-muted-foreground">{clip.desc}</p>
                    </div>
                  ))}
                </div>
              )}
              {s.cards && (
                <div className="mt-6">
                  <CardGrid items={s.cards} columns={s.columns} />
                </div>
              )}
            </section>
          ))}

          {f.component && (
            <Button asChild variant="outline" className="mt-10">
              <Link to={`/work/spark/components/${f.component.id}`}>{f.component.label} →</Link>
            </Button>
          )}

          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm">
            <Link to="/work/spark#features" className="text-muted-foreground transition-colors hover:text-foreground">← All features</Link>
            <Link to={`/work/spark/features/${next.id}`} className="text-muted-foreground transition-colors hover:text-foreground">Next: {next.title} →</Link>
          </div>
        </div>
      </section>
      <hr className="swiss-hr mx-6 md:mx-12 lg:mx-24" />
      <HiringCTA />
    </main>
  );
}
