import type { ParsedFile } from '@/types';

import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

async function parsePdf(file: File): Promise<ParsedFile> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let text = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // Reconstruct lines using item Y positions
    const items = content.items as any[];
    let lastY: number | null = null;
    let line = '';
    for (const it of items) {
      const y = it.transform?.[5];
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        text += line.trim() + '\n';
        line = '';
      }
      line += it.str + (it.hasEOL ? '\n' : ' ');
      lastY = y;
    }
    if (line.trim()) text += line.trim() + '\n';
  }

  // Fallback: if text is sparse, render pages to images for vision
  if (text.trim().length < 40) {
    text = '';
    const images: { data: string; mimeType: string }[] = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 5); i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d')!;
      await page.render({ canvas, canvasContext: ctx, viewport } as any).promise;
      images.push({ data: canvas.toDataURL('image/jpeg', 0.85), mimeType: 'image/jpeg' });
    }
    return { name: file.name, size: file.size, type: 'application/pdf', text: '', images };
  }

  return { name: file.name, size: file.size, type: 'application/pdf', text, images: [] };
}

async function parseDocx(file: File): Promise<ParsedFile> {
  const mammoth = await import('mammoth/mammoth.browser');
  const buf = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buf });
  return { name: file.name, size: file.size, type: 'docx', text: result.value, images: [] };
}

async function parseXlsx(file: File): Promise<ParsedFile> {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  let text = '';
  wb.SheetNames.forEach((name) => {
    text += `=== ${name} ===\n`;
    text += XLSX.utils.sheet_to_csv(wb.Sheets[name]) + '\n';
  });
  return { name: file.name, size: file.size, type: 'xlsx', text, images: [] };
}

async function parseCsv(file: File): Promise<ParsedFile> {
  const text = await file.text();
  return { name: file.name, size: file.size, type: 'text/csv', text, images: [] };
}

async function parseImage(file: File): Promise<ParsedFile> {
  const dataUrl = await fileToDataUrl(file);
  return { name: file.name, size: file.size, type: file.type, text: '', images: [{ data: dataUrl, mimeType: file.type }] };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function parseFile(file: File): Promise<ParsedFile> {
  const name = file.name.toLowerCase();
  const type = file.type;

  if (type === 'application/pdf' || name.endsWith('.pdf')) return parsePdf(file);
  if (name.endsWith('.docx') || type.includes('officedocument.wordprocessing')) return parseDocx(file);
  if (name.endsWith('.xlsx') || type.includes('officedocument.spreadsheet')) return parseXlsx(file);
  if (name.endsWith('.csv') || type === 'text/csv') return parseCsv(file);
  if (type.startsWith('image/') || /\.(png|jpe?g)$/i.test(name)) return parseImage(file);
  if (type === 'text/plain' || name.endsWith('.txt')) {
    return { name: file.name, size: file.size, type, text: await file.text(), images: [] };
  }

  throw new Error(`Unsupported file type: ${file.name}`);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
