"use client";

import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import type { CmsMentorItem } from "@/types/cms";

function MentorTiltCard({
  mentor,
  isRtl,
  reducedMotion,
  isTouchDevice,
}: {
  mentor: CmsMentorItem;
  isRtl: boolean;
  reducedMotion: boolean;
  isTouchDevice: boolean;
}) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const name = isRtl ? mentor.nameAr : mentor.nameEn;
  const lesson = isRtl ? mentor.lessonAr : mentor.lessonEn;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || isTouchDevice) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 10, ry: x * 12 });
  };

  return (
    <div style={{ perspective: "1000px" }}>
      <article
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: reducedMotion
            ? "none"
            : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: reducedMotion
            ? "none"
            : "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)",
          transformStyle: "preserve-3d",
        }}
        className="group flex h-full flex-col overflow-hidden rounded-3xl border border-brand-white/15 bg-brand-white/[0.03] transition-colors hover:border-brand-electric"
      >
        {mentor.imageUrl && (
          <div className="aspect-[4/4.2] w-full overflow-hidden bg-brand-indigo/30">
            <img
              src={mentor.imageUrl}
              alt={name}
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </div>
        )}
        <div className="flex flex-1 flex-col justify-between p-6">
          <div>
            <h3 className="font-display-active text-xl font-bold text-brand-white">
              {name}
            </h3>
            {lesson && (
              <p className="font-body-active mt-2.5 text-sm text-brand-white/75">
                {lesson}
              </p>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

export function MentorsSection({
  mentors,
  locale,
}: {
  mentors: CmsMentorItem[];
  locale: string;
}) {
  const isRtl = locale === "ar";
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);

    const coarse = window.matchMedia("(pointer: coarse)");
    setIsTouchDevice(coarse.matches);

    return () => mq.removeEventListener("change", handler);
  }, []);

  const visibleMentors = useMemo(
    () =>
      (mentors || [])
        .filter((m) => m.visible && (m.nameEn || m.nameAr || m.imageUrl))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [mentors]
  );

  // Empty section hidden from visitors
  if (visibleMentors.length === 0) return null;

  return (
    <section className="border-t border-brand-white/10 bg-brand-charcoal py-24 text-brand-white lg:py-28">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="max-w-2xl space-y-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-brand-orange" />
            <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
              {isRtl ? "تقدير وامتنان" : "Mentors & Influences"}
            </span>
          </div>
          <h2 className="font-display-active text-3xl font-bold sm:text-5xl">
            {isRtl ? "من تعلمت منهم" : "People I Learned From"}
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleMentors.map((mentor) => (
            <MentorTiltCard
              key={mentor.id}
              mentor={mentor}
              isRtl={isRtl}
              reducedMotion={reducedMotion}
              isTouchDevice={isTouchDevice}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
