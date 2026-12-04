import { useState } from "react";
import { CheckCircle2, Download, FileText, LoaderCircle, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deliverFile } from "@/lib/download-file";
import { useAnalysisData } from "@/data/analysis-context";
import type { AnalysisData } from "@/data/analysis-data";

const ANALYSIS_PDF_FILENAME = "gabriel-analyse-psychologue.pdf";

type ExportState = "idle" | "preparing" | "ready" | "error";

async function preparePdf(data: AnalysisData) {
  const [regularResponse, boldResponse, { createAnalysisPdf }] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}fonts/DejaVuSans.ttf`, { cache: "force-cache" }),
    fetch(`${import.meta.env.BASE_URL}fonts/DejaVuSans-Bold.ttf`, { cache: "force-cache" }),
    import("@/lib/analysis-pdf"),
  ]);
  if (!regularResponse.ok || !boldResponse.ok) throw new Error("Les polices du document ne sont pas disponibles.");
  const [regular, bold] = await Promise.all([regularResponse.arrayBuffer(), boldResponse.arrayBuffer()]);
  const result = await createAnalysisPdf({ regular: new Uint8Array(regular), bold: new Uint8Array(bold) }, data);
  const pdfBuffer = new ArrayBuffer(result.bytes.byteLength);
  new Uint8Array(pdfBuffer).set(result.bytes);
  return {
    blob: new Blob([pdfBuffer], { type: "application/pdf" }),
    pageCount: result.pageCount,
  };
}

export function AnalysisPdfExport() {
  const data = useAnalysisData();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ExportState>("idle");
  const [file, setFile] = useState<Blob | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const prepare = async () => {
    setState("preparing");
    try {
      const result = await preparePdf(data);
      setFile(result.blob);
      setPageCount(result.pageCount);
      setState("ready");
    } catch {
      setState("error");
    }
  };

  const onOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && state === "idle") void prepare();
  };

  return (
    <>
      <button type="button" onClick={() => onOpenChange(true)} aria-label="Exporter l’analyse en PDF" title="Exporter l’analyse en PDF" className="mt-3 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card shadow-[var(--shadow-soft)] transition-transform active:scale-95 min-[641px]:mt-0">
        <Download size={17} strokeWidth={1.6} />
      </button>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-[24px] p-5 sm:max-w-[420px]">
          <DialogHeader className="pr-8 text-left">
            <span className="mb-2 grid h-11 w-11 place-items-center rounded-[15px] bg-pastel"><FileText size={19} /></span>
            <DialogTitle className="text-xl font-medium">Exporter l’analyse</DialogTitle>
            <DialogDescription className="leading-relaxed">Un PDF complet avec la synthèse, les commentaires, les indicateurs et les personas.</DialogDescription>
          </DialogHeader>

          {(state === "idle" || state === "preparing") && <div className="flex items-center gap-3 rounded-[18px] bg-muted p-4" role="status"><LoaderCircle size={18} className="animate-spin" /><div><p className="text-sm font-medium">Préparation du document…</p><p className="mt-1 text-xs text-muted-foreground">Mise en page des données et des fiches.</p></div></div>}

          {state === "ready" && file && <div>
            <div className="flex items-center gap-3 rounded-[18px] bg-pastel p-4"><CheckCircle2 size={19} /><div><p className="text-sm font-medium">Votre PDF est prêt</p><p className="mt-1 text-xs text-muted-foreground">{pageCount} pages · {Math.max(1, Math.round(file.size / 1024))} Ko</p></div></div>
            <button type="button" onClick={() => void deliverFile(file, ANALYSIS_PDF_FILENAME)} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground"><Download size={16} />Télécharger le PDF</button>
            <p className="mt-2 text-center text-xs text-muted-foreground">Le téléchargement ou le partage s’ouvrira selon votre appareil.</p>
          </div>}

          {state === "error" && <div role="alert"><p className="text-sm leading-relaxed text-muted-foreground">Le PDF n’a pas pu être préparé. Vérifiez votre connexion puis réessayez.</p><button type="button" onClick={() => void prepare()} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"><RotateCcw size={15} />Réessayer</button></div>}
        </DialogContent>
      </Dialog>
    </>
  );
}
