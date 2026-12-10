import { WorkflowMascot } from "@/components/brand/workflow-mascot";
import AnimatedContent from "@/components/react-bits/animated-content";

export function PageOverview({ kind, total, secondary, loading, unavailable }: {
  kind: "content" | "kol"; total: number; secondary: number; loading: boolean; unavailable: boolean;
}) {
  const content = kind === "content";
  const value = (number: number) => unavailable ? "—" : loading ? "…" : number.toLocaleString("id-ID");
  return (
    <AnimatedContent key={kind} className="page-overview" stagger={0.06}>
      <div className="overview-intro"><WorkflowMascot kind={kind} action="manage" className="overview-mascot" /><div className="overview-heading">
        <p className="eyebrow">MINDUCK / {content ? "CONTENT LIBRARY" : "CREATOR RELATIONS"}</p>
        <h1>{content ? "Konten terkurasi." : "Kolaborasi terarah."}</h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">{content ? "Semua referensi, aset, dan catatan. Siap untuk ide berikutnya." : "Dari negosiasi sampai tayang. Setiap kerja sama, tercatat."}</p>
      </div>
      </div>
      <dl className="overview-numbers">
        <div><dt>{content ? "Total konten" : "Total KOL"}</dt><dd>{value(total)}</dd></div>
        <div><dt>{content ? "Dengan file" : "Terjadwal upload"}</dt><dd>{value(secondary)}</dd></div>
      </dl>
    </AnimatedContent>
  );
}
