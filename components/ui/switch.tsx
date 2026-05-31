"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";

import { cn } from "@/lib/utils";

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default";
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent shadow-xs outline-none transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=sm]:h-4 data-[size=sm]:w-7 data-[size=default]:h-5 data-[size=default]:w-9 data-[checked]:bg-primary data-[unchecked]:bg-input dark:data-[unchecked]:bg-input/80",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block rounded-full bg-background ring-0 transition-transform group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:size-4 group-data-[checked]/switch:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-[checked]:translate-x-3 group-data-[size=default]/switch:data-[checked]:translate-x-4 group-data-[unchecked]/switch:translate-x-0"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
