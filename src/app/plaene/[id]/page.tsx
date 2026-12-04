import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { PlanEditor } from "./plan-editor";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PlanEditor />
    </Suspense>
  );
}
