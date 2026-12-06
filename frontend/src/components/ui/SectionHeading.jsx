
function SectionHeading({ eyebrow, title, description, className = "" }) {
  return (
    <div className={className}>
      {eyebrow && (
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-civic-green-light">
          {eyebrow}
        </p>
      )}

      <h2 className="font-display text-3xl font-bold tracking-tight text-civic-green md:text-4xl">
        {title}
      </h2>

      {description && (
        <p className="mt-3 max-w-xl text-sm leading-7 text-civic-muted md:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

export default SectionHeading;
