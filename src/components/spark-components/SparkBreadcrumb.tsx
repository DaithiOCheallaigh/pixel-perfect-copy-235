import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

/** Trail back to the MedEd case study, shown on every Spark sub-page. */
export default function SparkBreadcrumb({ parent, current }: { parent?: { to: string; label: string }; current: string }) {
  const links = [{ to: "/work/spark", label: "MedEd Workspace" }, ...(parent ? [parent] : [])];
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        {links.map((l) => (
          <Fragment key={l.to}>
            <li><Link to={l.to} className="transition-colors hover:text-foreground">{l.label}</Link></li>
            <li aria-hidden="true"><ChevronRight size={14} /></li>
          </Fragment>
        ))}
        <li aria-current="page" className="text-foreground">{current}</li>
      </ol>
    </nav>
  );
}
