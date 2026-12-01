import type { Metadata } from "next";
import { AlreadyCommittedApp } from "@/components/nil/AlreadyCommittedApp";

export const metadata: Metadata = {
  title: "Already committed - NIL",
  description:
    "Planning help for athletes who have already chosen a school: state returns, quarterly estimates, business structure and a state checklist.",
};

export default function AlreadyCommittedPage() {
  return <AlreadyCommittedApp />;
}
