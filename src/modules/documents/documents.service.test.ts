import { describe, expect, it, vi } from "vitest";
import { InvalidFileTypeError } from "../../shared/erros/invalid-file-type.error.js";
import type { OcrEngine } from "../ocr/ocr.engine.js";
import { OcrService } from "../ocr/ocr.service.js";
import type { PdfExtraction, PdfProcessor } from "../pdf/pdf.processor.js";
import { DocumentService } from "./documents.service.js";

const pdfPages = [
    { number: 1, text: "Texto da primeira página" },
    { number: 2, text: "Texto da segunda página" }
];

class FakeOcrService extends OcrService {
    readonly extractTextMock = vi.fn(async (_image: Buffer) => "Texto reconhecido");

    constructor() {
        const engine: OcrEngine = {
            extractText: async () => "Texto não utilizado",
            terminate: async () => {}
        };
        super(engine);
    }

    override async extractText(image: Buffer): Promise<string> {
        return this.extractTextMock(image);
    }
}

function createPdfProcessor(extraction: PdfExtraction) {
    const extractText = vi.fn(async (_pdf: Buffer) => extraction);
    const processor: PdfProcessor = { extractText };
    return { processor, extractText };
}

describe("DocumentService", () => {
    it("usa PdfProcessor e devolve um item em pages por página do PDF", async () => {
        const file = Buffer.from("pdf de teste");
        const { processor, extractText } = createPdfProcessor({
            pages: pdfPages
        });
        const ocrService = new FakeOcrService();
        const service = new DocumentService(ocrService, processor);

        const result = await service.execute({ file, mimetype: "application/pdf" });

        expect(extractText).toHaveBeenCalledWith(file);
        expect(result.pages).toEqual(pdfPages);
        expect(result.pages).toHaveLength(pdfPages.length);
        expect(ocrService.extractTextMock).not.toHaveBeenCalled();
    });

    it("define pageCount como o número de páginas devolvidas", async () => {
        const { processor } = createPdfProcessor({
            pages: pdfPages
        });
        const service = new DocumentService(new FakeOcrService(), processor);

        const result = await service.execute({
            file: Buffer.from("pdf de teste"),
            mimetype: "application/pdf"
        });

        expect(result.metadata.pageCount).toBe(result.pages.length);
    });

    it('identifica a extração de PDF com method "text-layer"', async () => {
        const { processor } = createPdfProcessor({
            pages: pdfPages
        });
        const service = new DocumentService(new FakeOcrService(), processor);

        const result = await service.execute({
            file: Buffer.from("pdf de teste"),
            mimetype: "application/pdf"
        });

        expect(result.metadata.method).toBe("text-layer");
    });

    it('usa OcrService e mantém method "ocr" para imagens', async () => {
        const file = Buffer.from("imagem de teste");
        const { processor, extractText } = createPdfProcessor({
            pages: pdfPages
        });
        const ocrService = new FakeOcrService();
        const service = new DocumentService(ocrService, processor);

        const result = await service.execute({ file, mimetype: "image/png" });

        expect(ocrService.extractTextMock).toHaveBeenCalledWith(file);
        expect(result.pages).toEqual([{ number: 1, text: "Texto reconhecido" }]);
        expect(result.metadata.method).toBe("ocr");
        expect(extractText).not.toHaveBeenCalled();
    });

    it("rejeita mimetype não suportado com InvalidFileTypeError", async () => {
        const { processor } = createPdfProcessor({
            pages: pdfPages
        });
        const service = new DocumentService(new FakeOcrService(), processor);

        await expect(service.execute({
            file: Buffer.from("arquivo de teste"),
            mimetype: "application/octet-stream"
        })).rejects.toBeInstanceOf(InvalidFileTypeError);
    });
});
