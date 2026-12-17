export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

export function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}
