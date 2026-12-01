import type { Metadata } from "next";
import { ChoosingSchoolApp } from "@/components/nil/ChoosingSchoolApp";

export const metadata: Metadata = {
  title: "Choosing a school - NIL",
  description:
    "Compare school NIL offers by after-tax cash. Pick states, enter yearly or total offers per school, then commit to one for planning.",
};

export default function ChoosingSchoolPage() {
  return <ChoosingSchoolApp />;
}
