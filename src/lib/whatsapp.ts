/** Abre o WhatsApp com a mensagem pronta e sem destinatário: quem testa escolhe para quem enviar. */
export const linkDoWhatsApp = (mensagem: string): string => `https://wa.me/?text=${encodeURIComponent(mensagem)}`;
