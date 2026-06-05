"use client";

export function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden>
      {/* Wallpaper layer */}
      <div className="absolute inset-0 bg-wallpaper bg-cover bg-center bg-no-repeat opacity-40" />

      {/* Gradient mesh blobs */}
      <div className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full bg-primary/20 blur-[100px] animate-blob" />
      <div
        className="absolute top-1/3 -right-24 w-[400px] h-[400px] rounded-full bg-info/15 blur-[90px] animate-blob"
        style={{ animationDelay: "2s" }}
      />
      <div
        className="absolute -bottom-24 left-1/3 w-[450px] h-[450px] rounded-full bg-primary/10 blur-[110px] animate-blob"
        style={{ animationDelay: "4s" }}
      />

      {/* Subtle grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}
