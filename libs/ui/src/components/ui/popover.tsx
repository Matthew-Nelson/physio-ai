'use client';

import * as React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';

import { cn } from '../../lib/utils.js';

/**
 * Popover - Non-modal overlays for contextual content
 *
 * Use cases:
 * - Date pickers and time selectors
 * - Filter panels and settings
 * - Info tooltips with rich content
 * - Action menus that don't require focus trap
 * - Inline forms and confirmations
 *
 * @example Basic Popover
 * ```tsx
 * <Popover>
 *   <PopoverTrigger asChild>
 *     <Button variant="outline">Open</Button>
 *   </PopoverTrigger>
 *   <PopoverContent>
 *     <div className="space-y-2">
 *       <h4 className="font-medium">Popover Title</h4>
 *       <p className="text-sm text-muted-foreground">
 *         Popover content goes here.
 *       </p>
 *     </div>
 *   </PopoverContent>
 * </Popover>
 * ```
 *
 * @example Filter Panel
 * ```tsx
 * <Popover>
 *   <PopoverTrigger asChild>
 *     <Button variant="outline">
 *       <Filter className="mr-2 h-4 w-4" />
 *       Filters
 *     </Button>
 *   </PopoverTrigger>
 *   <PopoverContent className="w-80">
 *     <div className="space-y-4">
 *       <h4 className="font-medium">Filter Patients</h4>
 *       <div className="space-y-2">
 *         <Label htmlFor="status">Status</Label>
 *         <Select id="status">
 *           <option>Active</option>
 *           <option>Inactive</option>
 *         </Select>
 *       </div>
 *       <div className="space-y-2">
 *         <Label htmlFor="date">Last Visit</Label>
 *         <Input id="date" type="date" />
 *       </div>
 *       <Button className="w-full">Apply Filters</Button>
 *     </div>
 *   </PopoverContent>
 * </Popover>
 * ```
 *
 * @example With Positioning
 * ```tsx
 * <Popover>
 *   <PopoverTrigger asChild>
 *     <Button variant="ghost">Info</Button>
 *   </PopoverTrigger>
 *   <PopoverContent side="top" align="start" sideOffset={5}>
 *     <p className="text-sm">Additional information</p>
 *   </PopoverContent>
 * </Popover>
 * ```
 *
 * **Positioning Props:**
 * - `side`: "top" | "right" | "bottom" | "left" (default: "bottom")
 * - `align`: "start" | "center" | "end" (default: "center")
 * - `sideOffset`: Distance from trigger (default: 4)
 * - `alignOffset`: Offset along align axis
 */

const Popover = PopoverPrimitive.Root;

const PopoverTrigger = PopoverPrimitive.Trigger;

const PopoverAnchor = PopoverPrimitive.Anchor;

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = 'center', sideOffset = 4, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        'z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none',
        'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
        'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
        'data-[side=top]:slide-in-from-bottom-2',
        'data-[side=right]:slide-in-from-left-2',
        'data-[side=bottom]:slide-in-from-top-2',
        'data-[side=left]:slide-in-from-right-2',
        className
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
));
PopoverContent.displayName = PopoverPrimitive.Content.displayName;

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
