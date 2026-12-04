import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { WorkoutSummary } from "./workout-summary";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <WorkoutSummary />
    </Suspense>
  );
}
