import { SEO } from "@/components/SEO";
import SparkIndexLayout from "../components/spark-components/SparkIndexLayout";
import { FeatureCard } from "../components/spark-components/SubpageCard";
import { sparkFeatures } from "../data/sparkFeatures";

export default function SparkFeatures() {
  return (
    <>
      <SEO title="MedEd Workspace Features" description="The MedEd Workspace student features, each with its screens and what students can do there." noindex />
      <SparkIndexLayout
        title="Features"
        intro="The main parts of the MedEd Workspace student experience. Open one to see its screens and what students can do there."
        sibling={{ to: "/work/spark/components", label: "Components" }}
      >
        {sparkFeatures.map((f) => (
          <li key={f.id}><FeatureCard feature={f} heading="h2" /></li>
        ))}
      </SparkIndexLayout>
    </>
  );
}
