import type { Metadata } from "next";
import { ChoosingSchoolApp } from "@/components/nil/ChoosingSchoolApp";

export const metadata: Metadata = {
  title: "Choosing a school - NIL",
  description:
    "Compare states by NIL tax and NIL law before you choose a school. Pick any states and see the Division I schools in each.",
};

export default function ChoosingSchoolPage() {
  return <ChoosingSchoolApp />;
}
