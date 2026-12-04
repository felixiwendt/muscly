import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { ExerciseProgress } from "./exercise-progress";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ExerciseProgress />
    </Suspense>
  );
}
