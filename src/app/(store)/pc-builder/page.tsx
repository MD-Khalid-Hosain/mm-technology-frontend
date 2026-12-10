import type { Metadata } from "next";
import { PcBuilder } from "@/components/pc-builder/PcBuilder";
import { Container } from "@/components/ui/Container";
import { getBuilderGroups } from "@/lib/api/pc-builder";

export const metadata: Metadata = {
  title: "PC Builder – Build Your Own PC",
  description:
    "Build your own PC at MM Technology: choose a compatible processor, motherboard, RAM, storage, graphics card and more, then add the whole build to your cart.",
  alternates: { canonical: "/pc-builder" },
};

export default async function PcBuilderPage() {
  const groups = await getBuilderGroups();

  return (
    <Container className="py-4 md:py-6">
      <PcBuilder groups={groups} />
    </Container>
  );
}
