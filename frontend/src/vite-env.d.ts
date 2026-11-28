// src/vite-env.d.ts
/// <reference types="vite/client" />

declare module "pdfmake/build/pdfmake" {
  import type {
    TCreatedPdf,
    TDocumentDefinitions,
    TVirtualFileSystem,
  } from "pdfmake/interfaces";

  const pdfMake: {
    addVirtualFileSystem(vfs: TVirtualFileSystem): void;
    createPdf(documentDefinitions: TDocumentDefinitions): TCreatedPdf;
  };
  export default pdfMake;
}

declare module "pdfmake/build/vfs_fonts" {
  import type { TVirtualFileSystem } from "pdfmake/interfaces";

  const virtualFileSystem: TVirtualFileSystem;
  export default virtualFileSystem;
}
