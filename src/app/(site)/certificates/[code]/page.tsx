import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { queryOne } from "@/lib/db";
import { siteConfig } from "@/lib/site";
import { getStudent } from "@/lib/student-auth";
import { PrintButton } from "@/components/lms/PrintButton";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string }> };

async function loadCertificate(code: string) {
  if (!/^AV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return null;
  return queryOne<{
    student_id: number;
    student_name: string;
    course_title: string;
    course_slug: string;
    completed_at: Date;
    instructor_name: string | null;
  }>(
    `SELECT e.student_id, s.name AS student_name, c.title AS course_title, c.slug AS course_slug,
            e.completed_at, c.instructor_name
     FROM course_enrollments e
     JOIN students s ON s.id = e.student_id
     JOIN courses c ON c.id = e.course_id
     WHERE e.certificate_code = ?`,
    [code]
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cert = await loadCertificate((await params).code);
  return {
    title: cert ? `Certificate — ${cert.course_title}` : "Certificate not found",
    robots: { index: false, follow: false },
  };
}

export default async function CertificatePage({ params, searchParams }: Props) {
  const { code } = await params;
  const { new: isNew } = await searchParams;
  const cert = await loadCertificate(code);
  if (!cert) notFound();

  const student = await getStudent();
  const isOwner = student?.id === cert.student_id;
  const date = new Date(cert.completed_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const verifyUrl = `${siteConfig.url}/certificates/${code}`;

  return (
    <section className="bg-mist pb-16 pt-28 print:bg-white print:p-0">
      <style>{`@media print { header, footer, .fixed { display: none !important; } @page { size: A4 landscape; margin: 0; } }`}</style>
      <div className="container-x">
        <div className="mb-6 flex flex-col gap-4 print:hidden sm:flex-row sm:items-center sm:justify-between">
          <div>
            {isNew && isOwner ? (
              <>
                <h1 className="text-2xl font-bold text-ink">Congratulations, {cert.student_name.split(" ")[0]}! 🎉</h1>
                <p className="mt-1 text-muted">You completed the course. Download your certificate or share the verification link.</p>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-ink">Certificate verification</h1>
                <p className="mt-1 text-sm text-green-700">✓ This is a valid certificate issued by {siteConfig.name}.</p>
              </>
            )}
          </div>
          <div className="flex gap-3">
            {isOwner && <PrintButton />}
            <Link href={isOwner ? "/dashboard" : "/courses"} className="btn-outline">
              {isOwner ? "My Learning" : "Browse courses"}
            </Link>
          </div>
        </div>

        <div className="mx-auto aspect-[1.414/1] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-xl print:max-w-none print:rounded-none print:shadow-none">
          <div className="relative flex h-full flex-col items-center justify-between border-[10px] border-deep p-[5%] text-center">
            <div className="pointer-events-none absolute inset-3 border border-azure/40" />
            <div className="flex items-center gap-3">
              <Image src="/logos/agentverse-logo-64.png" alt="" width={44} height={44} />
              <span className="font-display text-lg font-semibold text-deep sm:text-xl">{siteConfig.name}</span>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-azure sm:text-sm">Certificate of Completion</p>
              <p className="mt-4 text-sm text-muted sm:mt-6">This certifies that</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink sm:text-5xl">{cert.student_name}</p>
              <p className="mt-4 text-sm text-muted sm:mt-6">has successfully completed the course</p>
              <p className="mt-2 text-xl font-semibold text-deep sm:text-3xl">{cert.course_title}</p>
            </div>
            <div className="grid w-full grid-cols-3 items-end gap-4 text-xs text-muted sm:text-sm">
              <div className="text-left">
                <p className="font-semibold text-ink">{date}</p>
                <p className="border-t border-line pt-1">Date of completion</p>
              </div>
              <div>
                <p className="font-semibold text-ink">{cert.instructor_name || `${siteConfig.shortName} Team`}</p>
                <p className="border-t border-line pt-1">Instructor</p>
              </div>
              <div className="text-right">
                <p className="font-mono font-semibold text-ink">{code}</p>
                <p className="border-t border-line pt-1 break-all">Verify: {verifyUrl.replace(/^https?:\/\//, "")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
