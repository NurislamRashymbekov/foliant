export async function loadPdfDocument(url) {
  const pdfjs = await import('pdfjs-dist');
  // A bundled worker also runs when a local HTML preview disallows external scripts.
  if (import.meta.env.VITE_OFFLINE === 'true') {
    globalThis.pdfjsWorker = await import('pdfjs-dist/build/pdf.worker.min.mjs');
  } else {
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  }
  const source = url.startsWith('data:application/pdf;base64,')
    ? { data: Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0)) }
    : { url };
  return pdfjs.getDocument({ ...source, isEvalSupported: false }).promise;
}
