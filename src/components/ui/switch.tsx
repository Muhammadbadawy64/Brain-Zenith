"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "@/lib/utils"

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-colors duration-200 outline-none p-0.5 cursor-pointer",
        "data-[size=default]:h-5 data-[size=default]:w-9 data-[size=sm]:h-4 data-[size=sm]:w-7",
        "data-checked:bg-purple-600 data-unchecked:bg-zinc-700/80 hover:data-unchecked:bg-zinc-600",
        "focus-visible:ring-2 focus-visible:ring-purple-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d12]",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block rounded-full bg-white shadow-md ring-0 transition-transform duration-200",
          "group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3",
          // In RTL: unchecked is 0 (at right), checked moves left (-translate-x)
          "rtl:group-data-[size=default]/switch:data-checked:-translate-x-4 rtl:group-data-[size=sm]/switch:data-checked:-translate-x-3",
          "rtl:group-data-[size=default]/switch:data-unchecked:translate-x-0 rtl:group-data-[size=sm]/switch:data-unchecked:translate-x-0",
          // In LTR: unchecked is 0 (at left), checked moves right (+translate-x)
          "ltr:group-data-[size=default]/switch:data-checked:translate-x-4 ltr:group-data-[size=sm]/switch:data-checked:translate-x-3",
          "ltr:group-data-[size=default]/switch:data-unchecked:translate-x-0 ltr:group-data-[size=sm]/switch:data-unchecked:translate-x-0",
          // Fallback
          "group-data-[size=default]/switch:data-checked:-translate-x-4 group-data-[size=sm]/switch:data-checked:-translate-x-3 group-data-[size=default]/switch:data-unchecked:translate-x-0"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
