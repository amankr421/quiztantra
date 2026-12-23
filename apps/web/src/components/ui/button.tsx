import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
export const buttonVariants = cva(
  "btn inline-flex shrink-0 items-center justify-center gap-2 font-bold",
  {
    variants: {
      variant: {
        primary: "primary",
        outline: "outline-btn",
        ghost: "ghost",
        solid: "solid",
      },
      size: { standard: "", compact: "compact", icon: "icon" },
    },
    defaultVariants: { variant: "primary", size: "standard" },
  },
);
export function Button({
  asChild,
  variant,
  size,
  className,
  ...rest
}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Element = asChild ? Slot : "button";
  return (
    <Element
      className={cn(buttonVariants({ variant, size }), className)}
      {...rest}
    />
  );
}
