import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { ExerciseSession } from "./exercise-session";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ExerciseSession />
    </Suspense>
  );
}
