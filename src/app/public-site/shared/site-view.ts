export function whatsappLink(number: string | null | undefined, message: string): string {
  return `https://wa.me/${(number ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}
