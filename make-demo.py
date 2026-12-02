from pathlib import Path
import re
root=Path(__file__).parent
order=['utils/helpers.js','mocks/sample.js','mocks/sample-pages.js','mocks/reading.js','mocks/db.js','api/client.js','store/auth.js','routes/router.js','components/ui.js','vendor/pdf-engine.js','components/reader.js','layouts/layout.js','pages/public.js','pages/student.js','pages/admin.js','vendor/qr.js','main.js']
# use native ES modules in a generated single-file bundle with a simple module closure loader
out=[]
for name in order:
    path=root/'src'/name
    text=path.read_text()
    if name=='vendor/pdf-engine.js':
        text='export async function loadPdfDocument(){throw new Error("Use the Vite project for custom PDF files")}'
    def imp(m):
        spec=m.group(1); target=(path.parent/m.group(2)).resolve().relative_to((root/'src').resolve()).as_posix()
        return 'const '+spec+' = modules['+repr(target)+'];'
    text=re.sub(r'import\s+({[^}]+})\s+from\s+[\'\"]([^\'\"]+)[\'\"];?',imp,text)
    exports=re.findall(r'export\s+(?:async\s+)?(?:const|let|function|class)\s+(\w+)',text)
    text=re.sub(r'\bexport\s+(?=(?:async\s+)?(?:const|let|function|class)\b)','',text).replace('import.meta.env || {}','{}')
    out.append('modules['+repr(name)+'] = (()=>{\n'+text+'\nreturn {'+','.join(exports)+'};\n})();')
html=(root/'index.html').read_text().replace('<html lang="ru">','<html lang="ru" data-demo="true">').replace('<link rel="stylesheet" href="/src/style.css">','<style>'+ (root/'src/style.css').read_text()+'</style>').replace('<script type="module" src="/src/main.js"></script>','<script>\nconst modules={};\n'+'\n'.join(out).replace('</script','<\\/script')+'\n</script>')
(root/'demo.html').write_text(html)
