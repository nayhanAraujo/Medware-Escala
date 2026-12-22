// Exportações da 2.5: PDF simples (sem biblioteca) e calendário .ics.
window.MedwareExport = (() => {
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  const latin1 = (s) =>
    s.replace(/[^\x00-\xff]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  function pdf(title, lines, filename) {
    const perPage = 42;
    const pages = [];
    for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
    if (!pages.length) pages.push([]);
    const objects = [];
    const add = (body) => { objects.push(body); return objects.length; };
    const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fontBoldId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const pageIds = [];
    pages.forEach((pageLines, pageIndex) => {
      let content = 'BT /F2 16 Tf 48 792 Td (' + latin1(title) + ') Tj ET\n';
      content += 'BT /F1 10 Tf 48 772 Td (Medware Escala \\267 gerado em ' +
        latin1(new Date().toLocaleString('pt-BR')) + ') Tj ET\n';
      let y = 742;
      for (const line of pageLines) {
        const bold = line.startsWith('## ');
        const text = bold ? line.slice(3) : line;
        content += 'BT /' + (bold ? 'F2 12' : 'F1 11') + ' Tf 48 ' + y + ' Td (' + latin1(text) + ') Tj ET\n';
        y -= bold ? 20 : 16;
      }
      content += 'BT /F1 9 Tf 48 36 Td (P\\341gina ' + (pageIndex + 1) + ' de ' + pages.length + ') Tj ET\n';
      const streamId = add('<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream');
      pageIds.push(add('<< /Type /Page /Parent PAGES /MediaBox [0 0 595 842] ' +
        '/Resources << /Font << /F1 ' + fontId + ' 0 R /F2 ' + fontBoldId + ' 0 R >> >> ' +
        '/Contents ' + streamId + ' 0 R >>'));
    });
    const pagesId = add('<< /Type /Pages /Kids [' + pageIds.map((id) => id + ' 0 R').join(' ') +
      '] /Count ' + pageIds.length + ' >>');
    const catalogId = add('<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
    let out = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((body, i) => {
      offsets.push(out.length);
      out += (i + 1) + ' 0 obj\n' + body.replace('PAGES', pagesId + ' 0 R') + '\nendobj\n';
    });
    const xref = out.length;
    out += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
      out += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    out += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + catalogId +
      ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
    download(new Blob([bytes], { type: 'application/pdf' }), filename);
  }

  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const stamp = (d, time) => iso(d).replace(/-/g, '') + 'T' + time.replace(':', '') + '00';

  // Gera os próximos 8 semanas de expediente (seg–sex), pulando feriados,
  // folgas, férias e ausências já cadastrados no calendário.
  function ics(mine, personId, events) {
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Medware Escala//2.5//PT-BR',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Minha escala Medware'];
    let count = 0;
    for (let week = 0; week < 8; week++) {
      for (let i = 0; i < 5; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + week * 7 + i);
        if (date < today) continue;
        const day = iso(date);
        const off = events.some((e) => e.inicio <= day && e.fim >= day &&
          ((e.tipo === 'feriado' && !e.colaborador_id) ||
            (e.colaborador_id === personId && ['folga', 'ferias', 'ausencia', 'feriado'].includes(e.tipo))));
        if (off) continue;
        const raw = String(mine.dias[i] || '17:00');
        const start = raw.includes('-') ? raw.split('-')[0] : '08:00';
        const end = (raw.includes('-') ? raw.split('-')[1] : raw).replace('*', '');
        const lunch = String(mine.dias[i] || '').endsWith('*') ? '2h' : '1h';
        lines.push('BEGIN:VEVENT',
          'UID:medware-' + day + '-' + mine.tecnico.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '@escalamedware',
          'DTSTAMP:' + stamp(new Date(), pad(new Date().getHours()) + ':' + pad(new Date().getMinutes())),
          'DTSTART:' + stamp(date, start),
          'DTEND:' + stamp(date, end),
          'SUMMARY:Expediente Medware',
          'DESCRIPTION:Escala de ' + mine.tecnico + ' · almoço de ' + lunch +
            '. Confira folgas e feriados no Medware Escala.',
          'END:VEVENT');
        count++;
      }
    }
    lines.push('END:VCALENDAR');
    download(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }),
      'minha-escala-medware.ics');
    return count;
  }

  return { pdf, ics };
})();
