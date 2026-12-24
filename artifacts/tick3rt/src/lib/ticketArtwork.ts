import { toPng } from "html-to-image";

export async function captureTicketArtwork(container: HTMLElement | null) {
  const ticket = container?.querySelector<HTMLElement>("[data-ticket-artwork]");
  if (!ticket?.offsetWidth) throw new Error("Select a ticket layout and review it before publishing.");
  await document.fonts.ready;
  // Inline the cover explicitly. The image renderer otherwise silently omits failed downloads.
  const cover = ticket.querySelector<HTMLElement>("[data-ticket-cover]");
  const original = cover?.style.backgroundImage;
  try {
    if (cover?.dataset.ticketCover) {
      const url = new URL(cover.dataset.ticketCover);
      if (url.protocol !== "https:") throw new Error("Please upload your cover again.");
      const response = await fetch(url, { credentials: "omit" });
      if (!response.ok) throw new Error("Could not load your cover. Retry or replace it.");
      const blob = await response.blob();
      const image = new Image();
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      image.src = data;
      await image.decode();
      cover.style.backgroundImage = 'url("' + data + '")';
    }
    const artwork = await toPng(ticket, {
      pixelRatio: 1, canvasWidth: 1120, canvasHeight: 480, skipFonts: true,
      style: { position: "absolute", inset: "0 auto auto 0", margin: "0" },
    });
    if (!artwork.startsWith("data:image/png;base64,") || artwork.length > 3000000)
      throw new Error("Could not create ticket artwork. Try a smaller cover.");
    return artwork;
  } finally {
    if (cover && original) cover.style.backgroundImage = original;
  }
}
