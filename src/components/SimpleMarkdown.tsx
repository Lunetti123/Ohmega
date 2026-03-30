import DOMPurify from 'dompurify';

export default function SimpleMarkdown({ text }: { text: string }) {
  return (
    <div className="text-sm text-gray-300 leading-relaxed space-y-2">
      {text.split('\n').map((line, i) => {
        if (/^### /.test(line)) return <p key={i} className="text-white font-bold text-base mt-4">{line.replace(/^### /, '')}</p>;
        if (/^## /.test(line))  return <p key={i} className="text-white font-extrabold text-lg mt-5 border-b border-gray-800 pb-1">{line.replace(/^## /, '')}</p>;
        if (/^# /.test(line))   return <p key={i} className="text-ohmega-green font-extrabold text-xl mt-5">{line.replace(/^# /, '')}</p>;
        if (/^[-*] /.test(line)) return <p key={i} className="flex gap-2"><span className="text-ohmega-green mt-0.5 flex-shrink-0">▸</span><span>{line.replace(/^[-*] /, '')}</span></p>;
        if (/^\d+\. /.test(line)) return <p key={i} className="flex gap-2"><span className="text-ohmega-green font-bold flex-shrink-0 w-4">{line.match(/^\d+/)?.[0]}.</span><span>{line.replace(/^\d+\. /, '')}</span></p>;
        if (line.trim() === '') return <div key={i} className="h-2" />;
        const bold = line.replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
        return <p key={i} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(bold, { ALLOWED_TAGS: ['strong'], ALLOWED_ATTR: ['class'] }) }} />;
      })}
    </div>
  );
}
