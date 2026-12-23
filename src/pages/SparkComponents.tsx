import { SEO } from "@/components/SEO";
import SparkIndexLayout from "../components/spark-components/SparkIndexLayout";
import { ComponentCard } from "../components/spark-components/SubpageCard";
import { sparkComponents } from "../data/sparkComponents";

export default function SparkComponents() {
  return (
    <>
      <SEO title="MedEd Workspace Components" description="Pieces of the MedEd Workspace prototype shown on their own, with what each is for and why it works." noindex />
      <SparkIndexLayout
        title="Components"
        intro="Small, well-made pieces of the MedEd Workspace, lifted out of the product so you can see how each one behaves and why it's there."
        sibling={{ to: "/work/spark/features", label: "Features" }}
      >
        {sparkComponents.map((c) => (
          <li key={c.id}><ComponentCard component={c} heading="h2" /></li>
        ))}
      </SparkIndexLayout>
    </>
  );
}
