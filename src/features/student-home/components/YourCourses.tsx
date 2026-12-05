import Link from "next/link";

import type { StudentCourseOut } from "@/lib/api-types";
import { studentCourseRoute } from "@/lib/constants";

const LINK =
  "font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** The student's courses, each opening its lecture materials. */
export function YourCourses({ courses }: { courses: readonly StudentCourseOut[] }) {
  return (
    <section aria-labelledby="your-courses-heading" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <h2 id="your-courses-heading" className="text-headline">
        Your courses
      </h2>
      <ul className="flex flex-col gap-2">
        {courses.map((course) => (
          <li key={course.id} className="flex flex-col">
            <Link href={studentCourseRoute(course.id)} className={`${LINK} text-callout`}>
              {course.title}
            </Link>
            <span className="text-footnote text-muted">
              {course.material_count === 0
                ? "No lecture materials yet"
                : `${course.material_count} lecture ${course.material_count === 1 ? "material" : "materials"}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
