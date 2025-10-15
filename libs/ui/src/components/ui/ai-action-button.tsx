import * as React from "react"
import { cn } from "../../lib/utils.js"
import { AIButton } from "./ai-button.js"
import { Brain, Zap, Sparkles } from "lucide-react"

export interface AIActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  aiState?: 'idle' | 'processing' | 'success' | 'error'
  effect?: 'glow' | 'neural' | 'matrix' | 'holographic' | 'pulse'
  showIcon?: boolean
  iconPosition?: 'left' | 'right'
  className?: string
}

const AIActionButton = React.forwardRef<HTMLButtonElement, AIActionButtonProps>(
  ({
    children,
    aiState = 'idle',
    effect = 'glow',
    showIcon = true,
    iconPosition = 'left',
    className,
    ...props
  }, ref) => {
    const getIcon = () => {
      switch (aiState) {
        case 'processing':
          return <Brain className="h-4 w-4 animate-pulse" />
        case 'success':
          return <Sparkles className="h-4 w-4" />
        case 'error':
          return <Zap className="h-4 w-4" />
        default:
          return <Brain className="h-4 w-4" />
      }
    }

    const getEffectVariant = () => {
      if (aiState !== 'idle') return aiState
      return `ai-${effect}` as any
    }

    return (
      <AIButton
        ref={ref}
        variant={getEffectVariant()}
        aiState={aiState}
        className={cn("relative overflow-hidden", className)}
        {...props}
      >
        {showIcon && iconPosition === 'left' && (
          <span className="mr-2">{getIcon()}</span>
        )}
        <span className="relative z-10">{children}</span>
        {showIcon && iconPosition === 'right' && (
          <span className="ml-2">{getIcon()}</span>
        )}

        {/* Additional AI effect overlay */}
        {effect === 'neural' && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
        )}

        {effect === 'matrix' && (
          <div className="absolute inset-0 bg-gradient-to-br from-green-400/20 via-transparent to-green-400/20 animate-pulse" />
        )}
      </AIButton>
    )
  }
)

AIActionButton.displayName = "AIActionButton"

export { AIActionButton }
