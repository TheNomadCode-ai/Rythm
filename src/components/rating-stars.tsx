type RatingStarsProps = {
  value: number;
  size?: "sm" | "md";
};

export function RatingStars({ value, size = "sm" }: RatingStarsProps) {
  const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const blockClass = size === "sm" ? "h-2.5 w-2.5" : "h-3.5 w-3.5";

  return (
    <div className="flex items-center gap-2" aria-label={`${value} out of 10`}>
      <div className="flex items-center gap-1">
        {steps.map((step) => (
          <span
            key={step}
            className={`${blockClass} inline-block border border-black/40 ${step <= value ? "bg-cyan-400" : "bg-white"}`}
          />
        ))}
      </div>
      <span className="text-xs font-semibold">{value}/10</span>
    </div>
  );
}
