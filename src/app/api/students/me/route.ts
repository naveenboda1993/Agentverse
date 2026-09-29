import { NextResponse } from "next/server";
import { getStudent } from "@/lib/student-auth";

export const dynamic = "force-dynamic";

/** Used by the site header to show "Sign in" or "My Learning". */
export async function GET() {
  const student = await getStudent();
  return NextResponse.json(
    { student: student ? { name: student.name } : null },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
