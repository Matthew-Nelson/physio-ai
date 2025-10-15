import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils.js"

const aiButtonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        // AI-themed variants
        "ai-glow": "ai-glow bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700",
        "ai-neural": "ai-neural text-white hover:opacity-90",
        "ai-matrix": "ai-matrix hover:bg-green-900",
        "ai-holographic": "ai-holographic text-white hover:opacity-90",
        "ai-pulse": "ai-pulse bg-blue-500 text-white hover:bg-blue-600",
        "ai-processing": "ai-processing bg-gray-500 text-white",
        "ai-success": "ai-success text-white",
        "ai-error": "ai-error text-white",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface AIButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof aiButtonVariants> {
  asChild?: boolean
  aiState?: 'idle' | 'processing' | 'success' | 'error'
}

const AIButton = React.forwardRef<HTMLButtonElement, AIButtonProps>(
  ({ className, variant, size, asChild = false, aiState = 'idle', ...props }, ref) => {
    const Comp = asChild ? Slot : "button"

    // Override variant based on AI state
    const effectiveVariant = aiState === 'processing' ? 'ai-processing' :
                            aiState === 'success' ? 'ai-success' :
                            aiState === 'error' ? 'ai-error' :
                            variant

    return (
      <Comp
        className={cn(aiButtonVariants({ variant: effectiveVariant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
AIButton.displayName = "AIButton"

export { AIButton, aiButtonVariants }
