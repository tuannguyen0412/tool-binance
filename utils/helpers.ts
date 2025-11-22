import { Post } from "../types";

export async function sha1(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-1', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

export function exportToCSV(posts: Post[]) {
  const headers = ['ID', 'Content', 'Hash', 'Status', 'Account', 'Scheduled Time', 'Original Source'];
  const rows = posts.map(post => [
    post.id,
    `"${post.content.replace(/"/g, '""')}"`, // Escape quotes
    post.hash,
    post.status,
    post.accountId || 'Auto',
    post.scheduledTime ? new Date(post.scheduledTime).toISOString() : '',
    post.originalSource || ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(e => e.join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `binance_square_export_${new Date().toISOString().slice(0,10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function splitPost(content: string, maxChars: number = 500): string[] {
    if (content.length <= maxChars) return [content];
    
    const parts: string[] = [];
    let currentPart = "";
    
    const sentences = content.match(/[^.!?]+[.!?]+[\s\n]*/g) || [content];

    sentences.forEach(sentence => {
        if ((currentPart + sentence).length > maxChars) {
            parts.push(currentPart.trim());
            currentPart = sentence;
        } else {
            currentPart += sentence;
        }
    });
    if (currentPart) parts.push(currentPart.trim());
    
    return parts;
}