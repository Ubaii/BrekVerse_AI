import type { Metadata } from "next";
import BrexaStage from "@/components/chat/brexa-stage";

export const metadata: Metadata = {
  title: "Ngobrol bareng Brexa",
  description: "Ngobrol suara dengan Brexa di BrekVerse AI.",
};

export default function BrexaPage() {
  return <BrexaStage />;
}
