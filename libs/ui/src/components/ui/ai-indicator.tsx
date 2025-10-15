import * as React from "react"
import { cn } from "../../lib/utils.js"
import { Brain, CheckCircle, AlertCircle, Loader2 } from "lucide-react"

export interface AIIndicatorProps {
  state: 'idle' | 'processing' | 'success' | 'error'
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}

const AIIndicator = React.forwardRef<HTMLDivElement, AIIndicatorProps>(
  ({ state, size = 'md', showText = true, className }, ref) => {
    const getIcon = () => {
      const iconClass = cn(
        "animate-pulse",
        size === 'sm' && "h-3 w-3",
        size === 'md' && "h-4 w-4",
        size === 'lg' && "h-6 w-6"
      )

      switch (state) {
        case 'processing':
          return <Loader2 className={cn(iconClass, "animate-spin")} />
        case 'success':
          return <CheckCircle className={cn(iconClass, "text-green-500")} />
        case 'error':
          return <AlertCircle className={cn(iconClass, "text-red-500")} />
        default:
          return <Brain className={cn(iconClass, "text-blue-500")} />
      }
    }

    const getText = () => {
      switch (state) {
        case 'processing':
          return "AI Processing..."
        case 'success':
          return "AI Complete"
        case 'error':
          return "AI Error"
        default:
          return "AI Ready"
      }
    }

    const getContainerClass = () => {
      const baseClass = "inline-flex items-center gap-2 px-3 py-2 rounded-md transition-all duration-300"

      switch (state) {
        case 'processing':
          return cn(baseClass, "bg-blue-50 text-blue-700 border border-blue-200 ai-pulse")
        case 'success':
          return cn(baseClass, "bg-green-50 text-green-700 border border-green-200")
        case 'error':
          return cn(baseClass, "bg-red-50 text-red-700 border border-red-200")
        default:
          return cn(baseClass, "bg-gray-50 text-gray-700 border border-gray-200")
      }
    }

    return (
      <div ref={ref} className={cn(getContainerClass(), className)}>
        {getIcon()}
        {showText && (
          <span className={cn(
            "font-medium",
            size === 'sm' && "text-xs",
            size === 'md' && "text-sm",
            size === 'lg' && "text-base"
          )}>
            {getText()}
          </span>
        )}
      </div>
    )
  }
)

AIIndicator.displayName = "AIIndicator"

export { AIIndicator }
