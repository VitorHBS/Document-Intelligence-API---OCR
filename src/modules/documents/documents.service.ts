import { test } from "node:test";
import { InvalidFileTypeError } from "../../shared/erros/invalid-file-type.error.js";
import type { OcrService } from "../ocr/ocr.service.js";
import type { PdfProcessor } from "../pdf/pdf.processor.js";

type DocumentInput = {
    file: Buffer,
    mimetype: string
}

type ExtractionResult = {
    pages: { number: number; text: string }[]
    metadata: { pageCount: number; method: 'ocr' | 'text-layer'; processingTimeMs: number }
}

const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png'
];


export class DocumentService {
    constructor(
        private service: OcrService,
        private pdfProcessor: PdfProcessor
    ) {

    }

    async execute({ file, mimetype }: DocumentInput): Promise<ExtractionResult> {

        if (mimetype === "application/pdf") {
            const start = Date.now()
            const extraction = await this.pdfProcessor.extractText(file)
            const pages = extraction.pages

            return {
                pages,
                metadata: {
                    pageCount: pages.length,
                    method: 'text-layer',
                    processingTimeMs: Date.now() - start
                }
            }
        }

        if (allowedMimeTypes.includes(mimetype)) {

            const start = Date.now()

            const text = await this.service.extractText(file)

            const pages = [{number: 1, text: text}]

            return {
                pages,
                metadata: {
                    pageCount: pages.length,
                    method: 'ocr',
                    processingTimeMs: Date.now() - start
                }
            }
        }

        //implementar errro hanlder global para n ter dois Error iguais sendo aviado
        throw new InvalidFileTypeError()

    }
}