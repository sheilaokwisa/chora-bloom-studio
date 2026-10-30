export function csvFile(rows: Record<string, unknown>[]) {
  if (!rows.length) return '';
  const columns = Object.keys(rows[0]);
  const cell = (value: unknown) => {
    let text = String(value ?? '');
    if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return [columns.map(cell).join(','), ...rows.map(row => columns.map(key => cell(row[key])).join(','))].join('\r\n');
}
export function downloadFile(name: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function portfolioFile(creators: { id: string; display_name: string; bio: string | null; status: string }[], products: { creator_id: string; title: string; description?: string | null; story?: string | null; status: string }[]) {
  const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>ChoraNami approved portfolio</title><body><h1>ChoraNami approved portfolio</h1>${creators.filter(creator => creator.status === 'approved').map(creator => `<section><h2>${escape(creator.display_name)}</h2><p>${escape(creator.bio)}</p>${products.filter(product => product.creator_id === creator.id && product.status === 'approved').map(product => `<article><h3>${escape(product.title)}</h3><p>${escape(product.description)}</p><p>${escape(product.story)}</p></article>`).join('')}</section>`).join('')}</body></html>`;
}