/** Runs once when the Node.js server starts. Fails fast on bad deployment config. */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertConfig } = await import("@campusos/config");
    assertConfig();
  }
}
