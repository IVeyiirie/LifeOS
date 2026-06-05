export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { initializeLifeOS } = await import("@/lib/startup");
    initializeLifeOS();
  }
}
