export type PdfPageText = {
    number: number;
    text: string;
};

export type PdfExtraction = {
    pages: PdfPageText[];
};

export interface PdfProcessor {
    extractText(pdf: Buffer): Promise<PdfExtraction>;
}
