import { PDFParse } from "pdf-parse";
import type { PdfExtraction, PdfProcessor } from "./pdf.processor.js";

export class PdfParseProcessor implements PdfProcessor {
    async extractText(pdf: Buffer): Promise<PdfExtraction> {
        const parser = new PDFParse({ data: pdf });

        try {
            const result = await parser.getText();

            return {
                pages: result.pages.map(({ num, text }) => ({
                    number: num,
                    text
                }))
            };
        } finally {
            await parser.destroy();
        }
    }
}
