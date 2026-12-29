/** Opens the device's share sheet, or copies the link where there isn't one. */
export async function shareLink(title: string, path: string): Promise<"shared" | "copied" | "failed"> {
  const url = new URL(path, window.location.origin).href;
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
    } catch {
      // Closed without sharing.
    }
    return "shared";
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
