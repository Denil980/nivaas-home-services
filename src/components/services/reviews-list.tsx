import { Star } from "lucide-react";
import { VerifiedBadge } from "@/components/ui/status";
import { formatDate } from "@/lib/utils";
import type { ReviewSummary } from "@/lib/types";

function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={
            i < rating
              ? "size-3.5 fill-[#d79a6c] text-[#d79a6c]"
              : "size-3.5 text-ink-300"
          }
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function ReviewsList({
  reviews,
  ratingAverage,
  ratingCount,
}: {
  reviews: ReviewSummary[];
  ratingAverage: number;
  ratingCount: number;
}) {
  if (!reviews.length) {
    return (
      <div className="rounded-[var(--radius-md)] border border-line bg-canvas-2 px-5 py-8 text-center">
        <p className="text-[0.875rem] text-ink-500">
          {ratingCount > 0
            ? "No written reviews yet for this service."
            : "This service is new on Nivaas. Reviews appear here after completed bookings."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4 rounded-[var(--radius-md)] border border-line bg-canvas-2 p-4">
        <div className="text-center">
          <p className="font-heading text-[1.75rem] font-extrabold leading-none text-ink-900 tabular">
            {ratingAverage.toFixed(1)}
          </p>
          <RatingStars rating={Math.round(ratingAverage)} />
          <p className="mt-1 text-[0.6875rem] text-ink-500">
            {ratingCount.toLocaleString("en-IN")} ratings
          </p>
        </div>
        <div className="h-14 w-px bg-line" aria-hidden="true" />
        <p className="text-[0.8125rem] leading-relaxed text-ink-500">
          Reviews are published only for completed bookings and are labelled as
          verified. Customer names are partially masked.
        </p>
      </div>

      <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line bg-white">
        {reviews.map((review) => (
          <li key={review.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-brand-50 text-[0.75rem] font-bold text-brand-700">
                  {review.customerName.charAt(0)}
                </span>
                <div>
                  <p className="text-[0.875rem] font-semibold text-ink-900">
                    {review.customerName}
                  </p>
                  <p className="text-[0.6875rem] text-ink-400">
                    {review.serviceName} · {formatDate(review.createdAt)}
                  </p>
                </div>
              </div>
              <RatingStars rating={review.rating} />
            </div>

            {review.title ? (
              <p className="mt-3 font-heading text-[0.9375rem] font-bold text-ink-900">
                {review.title}
              </p>
            ) : null}
            {review.comment ? (
              <p className="mt-1.5 text-[0.875rem] leading-relaxed text-ink-600">
                {review.comment}
              </p>
            ) : null}

            {review.isVerified ? (
              <div className="mt-3">
                <VerifiedBadge />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
