// Vite build: render PDFs as canvas pixels, not through the browser PDF plug-in.
export async function loadPdfDocument(url){
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs.getDocument({url,isEvalSupported:false}).promise;
}
