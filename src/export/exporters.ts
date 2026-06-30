import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import type { Project } from '../types';

const splitParas = (body: string): string[] =>
  body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

const filename = (project: Project, ext: string): string =>
  `${project.title.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')}.${ext}`;

export async function exportToWord(project: Project): Promise<void> {
  const children: Paragraph[] = [
    new Paragraph({
      text: project.title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({ text: '' }),
  ];

  project.clauses.forEach((clause, i) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: `${i + 1}. ${clause.title}`, bold: true })],
      }),
    );
    const paras = splitParas(clause.body);
    if (paras.length === 0) {
      children.push(new Paragraph({ text: '[To be completed]' }));
    } else {
      paras.forEach((p) =>
        children.push(new Paragraph({ text: p, spacing: { after: 160 } })),
      );
    }
    children.push(new Paragraph({ text: '' }));
  });

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  saveAs(blob, filename(project, 'docx'));
}

export function exportToPdf(project: Project): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 56;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (lineHeight: number) => {
    if (y + lineHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(project.title, maxWidth);
  titleLines.forEach((line: string) => {
    ensureSpace(22);
    doc.text(line, pageWidth / 2, y, { align: 'center' });
    y += 22;
  });
  y += 16;

  project.clauses.forEach((clause, i) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    const headingLines = doc.splitTextToSize(`${i + 1}. ${clause.title}`, maxWidth);
    headingLines.forEach((line: string) => {
      ensureSpace(18);
      doc.text(line, margin, y);
      y += 18;
    });

    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    const paras = splitParas(clause.body);
    const content = paras.length ? paras : ['[To be completed]'];
    content.forEach((p) => {
      const lines = doc.splitTextToSize(p, maxWidth);
      lines.forEach((line: string) => {
        ensureSpace(15);
        doc.text(line, margin, y);
        y += 15;
      });
      y += 6;
    });
    y += 10;
  });

  doc.save(filename(project, 'pdf'));
}

/** Plain-text assembly of the whole contract, used for the document chat. */
export function assembleText(project: Project): string {
  const parts = [project.title, ''];
  project.clauses.forEach((clause, i) => {
    parts.push(`${i + 1}. ${clause.title}`);
    parts.push(clause.body || '[To be completed]');
    parts.push('');
  });
  return parts.join('\n');
}
