import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
export const buttonVariants = cva("inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-px active:translate-y-0 active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0", {
  variants: { variant: { primary: "bg-mist text-espresso hover:bg-champagne", ghost: "border border-silver/35 hover:bg-mist/10" } },
  defaultVariants: { variant: "primary" },
});
export function Button({ className, variant, type = "button", ...p }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={twMerge(buttonVariants({ variant }), className)} {...p} />;
}
