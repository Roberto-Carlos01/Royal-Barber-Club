import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { ahoraLocal } from '../../comun/utilidades/fechas';

export interface ColumnaPdf {
  clave: string;
  titulo: string;
  ancho: number;
  alineacion?: 'left' | 'right' | 'center';
  formato?: 'moneda' | 'numero' | 'texto';
}

export interface SeccionPdf {
  subtitulo?: string;
  columnas: ColumnaPdf[];
  filas: Record<string, unknown>[];
}

export interface DocumentoPdfOpciones {
  titulo: string;
  subtitulo: string;
  resumen?: { etiqueta: string; valor: string }[];
  secciones: SeccionPdf[];
}

const COLOR_PRIMARIO = '#16181D';
const COLOR_ACENTO = '#D97745';
const COLOR_FONDO_SUAVE = '#F7F7F5';
const COLOR_BORDE = '#E3E3DD';
const COLOR_TEXTO = '#14151A';
const COLOR_SUAVE = '#646873';

@Injectable()
export class GeneradorPdfServicio {
  generar(opciones: DocumentoPdfOpciones): Promise<Buffer> {
    return new Promise((resolver, rechazar) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
      const fragmentos: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => fragmentos.push(chunk));
      doc.on('end', () => resolver(Buffer.concat(fragmentos)));
      doc.on('error', rechazar);

      const anchoUtil = doc.page.width - 80;
      this.dibujarEncabezado(doc, opciones.titulo, opciones.subtitulo, anchoUtil);

      let cursorY = 128;
      if (opciones.resumen && opciones.resumen.length > 0) {
        cursorY = this.dibujarResumen(doc, opciones.resumen, cursorY, anchoUtil);
      }

      for (const seccion of opciones.secciones) {
        if (cursorY > doc.page.height - 130) {
          doc.addPage();
          cursorY = 48;
        }
        if (seccion.subtitulo) {
          doc.fillColor(COLOR_PRIMARIO).font('Helvetica-Bold').fontSize(11).text(seccion.subtitulo, 40, cursorY);
          cursorY += 18;
        }
        cursorY = this.dibujarTabla(doc, seccion.columnas, seccion.filas, cursorY, anchoUtil);
        cursorY += 18;
      }

      const rango = doc.bufferedPageRange();
      for (let indice = 0; indice < rango.count; indice++) {
        doc.switchToPage(indice);
        doc
          .fillColor(COLOR_SUAVE)
          .font('Helvetica')
          .fontSize(8)
          .text(
            `Royal Barber Club · Reporte de gestión · Página ${indice + 1} de ${rango.count}`,
            40,
            doc.page.height - 30,
            { width: anchoUtil, align: 'center' },
          );
      }

      doc.end();
    });
  }

  private dibujarEncabezado(doc: PDFKit.PDFDocument, titulo: string, subtitulo: string, anchoUtil: number) {
    doc.rect(0, 0, doc.page.width, 96).fill(COLOR_PRIMARIO);
    doc.rect(0, 96, doc.page.width, 4).fill(COLOR_ACENTO);

    doc.fillColor(COLOR_ACENTO).font('Helvetica-Bold').fontSize(9).text('ROYAL BARBER CLUB · SISTEMA DE GESTIÓN', 40, 22);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(18).text(titulo, 40, 38, { width: anchoUtil - 140 });
    doc.fillColor('#D4D4D8').font('Helvetica').fontSize(9.5).text(subtitulo, 40, 66, { width: anchoUtil - 140 });
    doc
      .fillColor('#A1A1AA')
      .font('Helvetica')
      .fontSize(8.5)
      .text(`Emitido: ${ahoraLocal().format('DD/MM/YYYY HH:mm')}`, 40, 42, { width: anchoUtil, align: 'right' });
  }

  private dibujarResumen(
    doc: PDFKit.PDFDocument,
    resumen: { etiqueta: string; valor: string }[],
    yInicial: number,
    anchoUtil: number,
  ): number {
    const columnas = Math.min(resumen.length, 4);
    const espacio = 10;
    const anchoTarjeta = (anchoUtil - espacio * (columnas - 1)) / columnas;
    let y = yInicial;

    for (let i = 0; i < resumen.length; i += columnas) {
      const fila = resumen.slice(i, i + columnas);
      fila.forEach((item, idx) => {
        const x = 40 + idx * (anchoTarjeta + espacio);
        doc.roundedRect(x, y, anchoTarjeta, 48, 6).fillAndStroke(COLOR_FONDO_SUAVE, COLOR_BORDE);
        doc.fillColor(COLOR_SUAVE).font('Helvetica').fontSize(8).text(item.etiqueta, x + 10, y + 9, { width: anchoTarjeta - 20 });
        doc.fillColor(COLOR_TEXTO).font('Helvetica-Bold').fontSize(12).text(item.valor, x + 10, y + 23, { width: anchoTarjeta - 20 });
      });
      y += 60;
    }
    return y;
  }

  private dibujarTabla(
    doc: PDFKit.PDFDocument,
    columnas: ColumnaPdf[],
    filas: Record<string, unknown>[],
    yInicial: number,
    anchoUtil: number,
  ): number {
    const sumaPesos = columnas.reduce((acum, col) => acum + col.ancho, 0) || 1;
    const anchos = columnas.map((col) => (col.ancho / sumaPesos) * anchoUtil);
    const alturaFila = 22;

    const dibujarCabecera = (y: number) => {
      doc.rect(40, y, anchoUtil, alturaFila).fill(COLOR_PRIMARIO);
      let x = 40;
      columnas.forEach((col, indice) => {
        doc
          .fillColor('#FFFFFF')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(col.titulo, x + 6, y + 7, { width: anchos[indice] - 12, align: col.alineacion ?? 'left', ellipsis: true });
        x += anchos[indice];
      });
      return y + alturaFila;
    };

    let y = dibujarCabecera(yInicial);
    if (filas.length === 0) {
      doc.rect(40, y, anchoUtil, 30).fillAndStroke('#FFFFFF', COLOR_BORDE);
      doc
        .fillColor(COLOR_SUAVE)
        .font('Helvetica-Oblique')
        .fontSize(9)
        .text('Sin registros en el periodo seleccionado.', 40, y + 10, { width: anchoUtil, align: 'center' });
      return y + 32;
    }

    filas.forEach((fila, indiceFila) => {
      if (y + alturaFila > doc.page.height - 52) {
        doc.addPage();
        y = dibujarCabecera(48);
      }
      doc.rect(40, y, anchoUtil, alturaFila).fill(indiceFila % 2 === 0 ? '#FFFFFF' : COLOR_FONDO_SUAVE);
      doc.moveTo(40, y + alturaFila).lineTo(40 + anchoUtil, y + alturaFila).strokeColor(COLOR_BORDE).lineWidth(0.5).stroke();

      let x = 40;
      columnas.forEach((col, indiceCol) => {
        const texto = this.formatearValor(fila[col.clave], col.formato);
        doc
          .fillColor(COLOR_TEXTO)
          .font('Helvetica')
          .fontSize(8.5)
          .text(texto, x + 6, y + 7, { width: anchos[indiceCol] - 12, align: col.alineacion ?? 'left', ellipsis: true, lineBreak: false });
        x += anchos[indiceCol];
      });
      y += alturaFila;
    });

    return y;
  }

  private formatearValor(valor: unknown, formato?: ColumnaPdf['formato']): string {
    if (valor === null || valor === undefined || valor === '') {
      return '—';
    }
    if (formato === 'moneda') {
      return `Bs ${Number(valor).toFixed(2)}`;
    }
    if (formato === 'numero') {
      return String(Number(valor));
    }
    return String(valor);
  }
}
