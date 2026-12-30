import { Link } from "@tanstack/react-router";
import { Calendar, ChevronRight, ImageIcon, MapPin, Wrench } from "lucide-react";
import type { BlogPost } from "@/lib/blog-rss.functions";
import { WATER_THAWING_SLUG } from "@/lib/seo-taxonomy";

export function FieldCard({ post }: { post: BlogPost }) {
  return (
    <Link
      to="/field/$slug"
      params={{ slug: post.slug }}
      className="group flex flex-col rounded-2xl bg-card border border-border overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="aspect-[16/10] w-full bg-muted overflow-hidden flex items-center justify-center">
        {post.image ? (
          <img
            src={post.image}
            alt={`${post.region ?? "안산·시흥·화성"} ${post.workType ?? "누수탐지"} 시공 현장 - ${post.title}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition group-hover:scale-105"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <ImageIcon className="w-10 h-10 text-muted-foreground/40" />
        )}
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="flex flex-wrap gap-1.5">
          {post.region && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-semibold">
              <MapPin className="w-3 h-3" /> {post.dong ?? post.region}
            </span>
          )}
          {post.workType && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold">
              <Wrench className="w-3 h-3" /> {post.workType}
            </span>
          )}
          {post.serviceSlugs.includes(WATER_THAWING_SLUG) && post.workType !== "수도동파·해빙" && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-semibold">수도동파·해빙</span>
          )}
        </div>
        <h3 className="mt-2 font-bold text-base md:text-lg leading-snug line-clamp-2 break-keep group-hover:text-primary transition">
          {post.title}
        </h3>
        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" /> {post.pubDateLabel}
        </div>
        <div className="mt-auto pt-4 text-primary text-xs font-semibold inline-flex items-center gap-1">
          자세히 보기 <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </Link>
  );
}

export function FieldGrid({ posts, empty = "등록된 시공 현장이 없습니다.", originalLinks = false }: { posts: BlogPost[]; empty?: string; originalLinks?: boolean }) {
  if (posts.length === 0) {
    return (
      <div className="mt-8 p-8 rounded-2xl bg-card border border-border text-center text-muted-foreground text-sm">
        {empty}
      </div>
    );
  }
  return (
    <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
      {posts.map((p) => originalLinks ? (
        <div key={p.slug} className="flex flex-col">
          <FieldCard post={p} />
          {originalLinks && p.link && (
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="mt-3 text-sm font-semibold text-primary hover:underline" aria-label={`${p.title} 네이버 원문 보기`}>네이버 원문 보기 →</a>
          )}
        </div>
      ) : <FieldCard key={p.slug} post={p} />)}
    </div>
  );
}
