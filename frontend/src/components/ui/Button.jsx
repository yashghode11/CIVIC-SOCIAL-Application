
import { ArrowUpRight } from "lucide-react";

function Button({
  children,
  variant = "primary",
  showArrow = false,
  className = "",
  ...props
}) {
  const baseStyles =
    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all duration-300";

  const variants = {
    primary:
      "bg-civic-green text-white hover:bg-civic-green-light hover:-translate-y-0.5",
    secondary:
      "border border-civic-border text-civic-green hover:bg-white",
    accent:
      "bg-civic-lime text-civic-green hover:bg-[#d5ff83] hover:-translate-y-0.5",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
      {showArrow && <ArrowUpRight size={17} />}
    </button>
  );
}

export default Button;
