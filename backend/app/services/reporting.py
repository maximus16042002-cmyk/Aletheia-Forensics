from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import datetime, timezone
from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from sqlalchemy.orm import Session

from app.models.analysis import AnalysisResult
from app.models.case import Case
from app.models.evidence import EvidenceFile
from app.models.user import User
from app.models.chain_of_custody import ChainOfCustodyRecord
from app.services.supabase_storage import storage_service


@dataclass
class ElaFinding:
    evidence_filename: str
    result_data: dict[str, Any]
    image_bytes: bytes | None


@dataclass
class CopyMoveFinding:
    evidence_filename: str
    result_data: dict[str, Any]
    image_bytes: bytes | None


@dataclass
class ReportData:
    case: Case
    investigator: User | None
    evidence: list[EvidenceFile]
    analyses: list[AnalysisResult]
    ela_findings: list[ElaFinding]
    copy_move_findings: list[CopyMoveFinding]
    coc_records: list[ChainOfCustodyRecord]
    generated_at: datetime


class InvestigationReportGenerator:
    """Creates a court-ready, evidence-backed forensic PDF report."""

    def __init__(self) -> None:
        styles = getSampleStyleSheet()
        self.title = ParagraphStyle(
            "AletheiaTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=26,
            leading=32,
            textColor=colors.HexColor("#0284C7"),
            alignment=TA_CENTER,
            spaceAfter=12,
        )
        self.subtitle = ParagraphStyle(
            "AletheiaSubtitle",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=11,
            leading=16,
            textColor=colors.HexColor("#475569"),
            alignment=TA_CENTER,
        )
        self.heading = ParagraphStyle(
            "AletheiaHeading",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=14,
            leading=18,
            textColor=colors.HexColor("#0F172A"),
            spaceBefore=14,
            spaceAfter=6,
        )
        self.body = ParagraphStyle(
            "AletheiaBody",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#1E293B"),
        )
        self.small = ParagraphStyle(
            "AletheiaSmall",
            parent=self.body,
            fontSize=7.5,
            leading=10,
        )
        self.code = ParagraphStyle(
            "AletheiaCode",
            parent=self.small,
            fontName="Courier",
            fontSize=7.0,
            leading=9,
        )

    async def collect_data(self, db: Session, case: Case) -> ReportData:
        evidence = (
            db.query(EvidenceFile)
            .filter(EvidenceFile.case_id == case.id)
            .order_by(EvidenceFile.uploaded_at.asc())
            .all()
        )
        evidence_ids = [item.id for item in evidence]
        analyses: list[AnalysisResult] = []
        if evidence_ids:
            analyses = (
                db.query(AnalysisResult)
                .filter(
                    AnalysisResult.evidence_id.in_(evidence_ids),
                    AnalysisResult.status == "COMPLETED",
                )
                .order_by(AnalysisResult.created_at.asc())
                .all()
            )

        coc_records = (
            db.query(ChainOfCustodyRecord)
            .filter(ChainOfCustodyRecord.case_id == case.id)
            .order_by(ChainOfCustodyRecord.timestamp.asc())
            .all()
        )

        investigator_id = case.assigned_to or case.created_by
        investigator = db.get(User, investigator_id) if investigator_id else None
        evidence_by_id = {item.id: item for item in evidence}

        ela_findings: list[ElaFinding] = []
        copy_move_findings: list[CopyMoveFinding] = []

        for analysis in analyses:
            evidence_file = evidence_by_id.get(analysis.evidence_id)
            fname = evidence_file.original_filename if evidence_file else analysis.evidence_id
            res_dict = analysis.result_data if isinstance(analysis.result_data, dict) else {}

            if analysis.analysis_type == "ELA":
                image_bytes = None
                if analysis.output_file_path:
                    try:
                        image_bytes = await storage_service.download_file(analysis.output_file_path)
                    except Exception:
                        image_bytes = None
                ela_findings.append(
                    ElaFinding(
                        evidence_filename=fname,
                        result_data=res_dict,
                        image_bytes=image_bytes,
                    )
                )
            elif analysis.analysis_type == "COPY_MOVE":
                image_bytes = None
                if analysis.output_file_path:
                    try:
                        image_bytes = await storage_service.download_file(analysis.output_file_path)
                    except Exception:
                        image_bytes = None
                copy_move_findings.append(
                    CopyMoveFinding(
                        evidence_filename=fname,
                        result_data=res_dict,
                        image_bytes=image_bytes,
                    )
                )

        return ReportData(
            case=case,
            investigator=investigator,
            evidence=evidence,
            analyses=analyses,
            ela_findings=ela_findings,
            copy_move_findings=copy_move_findings,
            coc_records=coc_records,
            generated_at=datetime.now(timezone.utc),
        )

    def generate(self, report: ReportData) -> bytes:
        output = BytesIO()
        document = SimpleDocTemplate(
            output,
            pagesize=A4,
            leftMargin=1.6 * cm,
            rightMargin=1.6 * cm,
            topMargin=1.6 * cm,
            bottomMargin=1.6 * cm,
            title=f"Aletheia Investigation Report - {report.case.case_number}",
            author="Aletheia Forensics Engine",
        )
        story: list[Any] = []
        self._add_cover_page(story, report)
        story.append(PageBreak())
        self._add_case_summary(story, report)
        self._add_fusion_verdict_section(story, report)
        self._add_evidence_manifest(story, report)
        self._add_metadata_analysis(story, report)
        self._add_ela_analysis(story, report)
        self._add_copy_move_analysis(story, report)
        self._add_ai_detection_analysis(story, report)
        self._add_chain_of_custody(story, report)
        self._add_analysis_summary(story, report)
        self._add_analyst_conclusion(story, report)
        self._add_limitations(story)
        document.build(story, onFirstPage=self._draw_footer, onLaterPages=self._draw_footer)
        return output.getvalue()

    def _add_cover_page(self, story: list[Any], report: ReportData) -> None:
        investigator = self._investigator_name(report.investigator)
        story.extend([
            Spacer(1, 4.5 * cm),
            Paragraph("Aletheia", self.title),
            Paragraph("DIGITAL FORENSICS INVESTIGATION REPORT", self.subtitle),
            Spacer(1, 1.2 * cm),
            self._key_value_table([
                ("Case number", report.case.case_number),
                ("Case title", report.case.title),
                ("Lead Investigator", investigator),
                ("Report generated", self._format_date(report.generated_at)),
                ("Evidence items analyzed", str(len(report.evidence))),
                ("Completed forensic tasks", str(len(report.analyses))),
            ], [4.5 * cm, 11.5 * cm]),
            Spacer(1, 1.2 * cm),
            Paragraph(
                "This certified document records cryptographic chain-of-custody, Error Level Analysis, EXIF metadata, Copy-Move clone detection, and AI synthetic media heuristics for the referenced investigation.",
                self.subtitle,
            ),
        ])

    def _add_case_summary(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "1. Case Summary")
        story.append(self._key_value_table([
            ("Description", report.case.description),
            ("Status", self._display_value(report.case.status)),
            ("Priority", self._display_value(report.case.priority)),
            ("Created date", self._format_date(report.case.created_at)),
        ], [4.5 * cm, 11.5 * cm]))

    def _add_fusion_verdict_section(self, story: list[Any], report: ReportData) -> None:
        fusion_results = [a for a in report.analyses if a.analysis_type == "FUSION" and isinstance(a.result_data, dict)]
        if not fusion_results:
            return

        self._section(story, "2. Forensic Fusion Verdict")
        evidence_names = {item.id: item.original_filename for item in report.evidence}
        for f in fusion_results:
            data = f.result_data or {}
            fname = evidence_names.get(f.evidence_id, f.evidence_id)
            story.append(Paragraph(f"Evidence: <b>{fname}</b>", self.body))

            rows = [
                ("Overall Verdict", data.get("verdict_label", data.get("verdict", "N/A"))),
                ("Authenticity Score", f"{data.get('authenticity_score', 'N/A')}%"),
                ("Tamper Probability", f"{data.get('tamper_probability', 'N/A')}%"),
                ("Primary Modality", data.get("primary_modality", "N/A")),
                ("Recommendation", data.get("recommendation", "N/A")),
                ("Interpretation", data.get("interpretation", "N/A")),
            ]
            story.append(self._key_value_table(rows, [4.5 * cm, 11.5 * cm]))
            story.append(Spacer(1, 0.25 * cm))

    def _add_evidence_manifest(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "3. Evidence Manifest")
        if not report.evidence:
            story.append(Paragraph("No evidence files are currently associated with this case.", self.body))
            return
        rows = [["Filename", "Type", "Size", "SHA-256 Hash", "Upload Date"]]
        for item in report.evidence:
            rows.append([
                self._cell(item.original_filename, self.small),
                self._cell(item.mime_type, self.small),
                self._cell(self._format_bytes(item.file_size), self.small),
                self._cell(item.file_hash, self.code),
                self._cell(self._format_date(item.uploaded_at), self.small),
            ])
        story.append(self._styled_table(rows, [2.8 * cm, 2.5 * cm, 1.4 * cm, 6.3 * cm, 3.0 * cm]))

    def _add_metadata_analysis(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "4. EXIF & Structural Metadata Analysis")
        metadata_results = [analysis for analysis in report.analyses if analysis.analysis_type == "EXIF" and isinstance(analysis.result_data, dict)]
        if not metadata_results:
            story.append(Paragraph("No completed metadata analysis is available for this case.", self.body))
            return
        evidence_names = {item.id: item.original_filename for item in report.evidence}
        for analysis in metadata_results:
            story.append(Paragraph(f"Evidence: <b>{evidence_names.get(analysis.evidence_id, analysis.evidence_id)}</b>", self.body))
            rows = [["Metadata field", "Extracted Value"]]
            for key, value in analysis.result_data.items():
                if key in ["dimensions", "camera_make", "camera_model", "software", "creation_timestamp", "modification_timestamp", "iso", "gps_coordinates", "forensic_observations"]:
                    rows.append([self._cell(self._display_value(key), self.small), self._cell(self._display_value(value), self.small)])
            story.append(self._styled_table(rows, [5.0 * cm, 11.0 * cm]))
            story.append(Spacer(1, 0.25 * cm))

    def _add_ela_analysis(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "5. Error Level Analysis (ELA)")
        if not report.ela_findings:
            story.append(Paragraph("No completed Error Level Analysis is available for this case.", self.body))
            return
        for finding in report.ela_findings:
            story.append(Paragraph(f"Evidence: <b>{finding.evidence_filename}</b>", self.body))
            if finding.image_bytes:
                try:
                    image = Image(BytesIO(finding.image_bytes))
                    image._restrictSize(15.0 * cm, 9.5 * cm)
                    story.extend([Spacer(1, 0.15 * cm), image, Spacer(1, 0.2 * cm)])
                except Exception:
                    story.append(Paragraph("The generated ELA heatmap image was unavailable for inline embedding.", self.small))
            if finding.result_data:
                rows = [["Metric", "Value"]]
                for key in ["ela_anomaly_score", "interpretation", "percentage_of_pixels_above_threshold", "number_of_connected_high_difference_regions", "max_difference", "average_difference"]:
                    if key in finding.result_data:
                        rows.append([self._cell(self._display_value(key), self.small), self._cell(self._display_value(finding.result_data[key]), self.small)])
                story.append(self._styled_table(rows, [5.0 * cm, 11.0 * cm]))
            story.append(Spacer(1, 0.25 * cm))

    def _add_copy_move_analysis(self, story: list[Any], report: ReportData) -> None:
        if not report.copy_move_findings:
            return
        self._section(story, "6. Copy-Move Forgery Detection")
        for finding in report.copy_move_findings:
            story.append(Paragraph(f"Evidence: <b>{finding.evidence_filename}</b>", self.body))
            if finding.image_bytes:
                try:
                    image = Image(BytesIO(finding.image_bytes))
                    image._restrictSize(15.0 * cm, 9.5 * cm)
                    story.extend([Spacer(1, 0.15 * cm), image, Spacer(1, 0.2 * cm)])
                except Exception:
                    story.append(Paragraph("The annotated copy-move visualization image was unavailable.", self.small))
            if finding.result_data:
                rows = [["Copy-Move Indicator", "Result"]]
                for key in ["copy_move_detected", "copy_move_score", "match_count", "cluster_count", "interpretation"]:
                    if key in finding.result_data:
                        rows.append([self._cell(self._display_value(key), self.small), self._cell(self._display_value(finding.result_data[key]), self.small)])
                story.append(self._styled_table(rows, [5.0 * cm, 11.0 * cm]))
            story.append(Spacer(1, 0.25 * cm))

    def _add_ai_detection_analysis(self, story: list[Any], report: ReportData) -> None:
        ai_results = [a for a in report.analyses if a.analysis_type == "AI_DETECTION" and isinstance(a.result_data, dict)]
        if not ai_results:
            return
        self._section(story, "7. AI Synthetic Generation Heuristics")
        evidence_names = {item.id: item.original_filename for item in report.evidence}
        for a in ai_results:
            data = a.result_data or {}
            fname = evidence_names.get(a.evidence_id, a.evidence_id)
            story.append(Paragraph(f"Evidence: <b>{fname}</b>", self.body))
            rows = [
                ("AI Detection Verdict", data.get("verdict", "N/A")),
                ("Confidence", f"{data.get('confidence', 0)}%"),
                ("Identified Generator", data.get("generator") or "None / Generic"),
                ("Heuristic Evidence", "; ".join(data.get("evidence", [])) or "None"),
            ]
            story.append(self._key_value_table(rows, [4.5 * cm, 11.5 * cm]))
            story.append(Spacer(1, 0.25 * cm))

    def _add_chain_of_custody(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "8. Immutable Chain of Custody Ledger")
        if not report.coc_records:
            story.append(Paragraph("No chain-of-custody transactions recorded for this investigation.", self.body))
            return
        rows = [["Timestamp (UTC)", "Action", "Notes", "Recorded Hash"]]
        for r in report.coc_records[:20]: # show up to 20 recent events
            rows.append([
                self._cell(self._format_date(r.timestamp), self.small),
                self._cell(r.action, self.small),
                self._cell(r.notes or "N/A", self.small),
                self._cell(r.current_hash or "N/A", self.code),
            ])
        story.append(self._styled_table(rows, [3.2 * cm, 3.2 * cm, 4.6 * cm, 5.0 * cm]))

    def _add_analysis_summary(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "9. Analysis Summary")
        if not report.analyses:
            story.append(Paragraph("No completed analyses are available for this case.", self.body))
            return
        evidence_names = {item.id: item.original_filename for item in report.evidence}
        rows = [["Evidence", "Analysis", "Completed", "Recorded Finding"]]
        for analysis in report.analyses:
            result_data = analysis.result_data if isinstance(analysis.result_data, dict) else {}
            recorded_finding = result_data.get("interpretation") or result_data.get("verdict") or "Completed; see analysis section for available details."
            rows.append([
                self._cell(evidence_names.get(analysis.evidence_id, analysis.evidence_id), self.small),
                self._cell(analysis.analysis_type, self.small),
                self._cell(self._format_date(analysis.updated_at), self.small),
                self._cell(self._display_value(recorded_finding), self.small),
            ])
        story.append(self._styled_table(rows, [3.3 * cm, 2.45 * cm, 3.1 * cm, 7.15 * cm]))

    def _add_analyst_conclusion(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "10. Analyst Conclusion")
        exif_count = sum(analysis.analysis_type == "EXIF" for analysis in report.analyses)
        ela_count = sum(analysis.analysis_type == "ELA" for analysis in report.analyses)
        cm_count = sum(analysis.analysis_type == "COPY_MOVE" for analysis in report.analyses)
        ai_count = sum(analysis.analysis_type == "AI_DETECTION" for analysis in report.analyses)
        fusion_count = sum(analysis.analysis_type == "FUSION" for analysis in report.analyses)

        statements = []
        if exif_count:
            statements.append(f"Completed metadata analysis is available for {exif_count} evidence item(s).")
        if ela_count:
            statements.append(f"Completed Error Level Analysis is available for {ela_count} evidence item(s).")
        if cm_count:
            statements.append(f"Completed Copy-Move detection is available for {cm_count} evidence item(s).")
        if ai_count:
            statements.append(f"Completed AI synthetic generation heuristics available for {ai_count} evidence item(s).")
        if fusion_count:
            statements.append(f"Multi-signal Forensic Fusion evaluation completed for {fusion_count} evidence item(s).")

        if not statements:
            statements.append("No completed forensic analyses were available when this report was generated.")

        statements.append("This report summarizes mathematically verifiable forensic indicators collected under strict chain-of-custody tracking for judicial and investigative consideration.")
        for statement in statements:
            story.append(Paragraph(statement, self.body))
            story.append(Spacer(1, 0.12 * cm))

    def _add_limitations(self, story: list[Any]) -> None:
        self._section(story, "11. Limitations & Evidentiary Standard")
        story.append(Paragraph(
            "Forensic indicators in this report are supportive evidence only. Metadata may be absent, altered, or incomplete, and Error Level Analysis can be affected by recompression, image transformations, and source quality. These findings are not definitive proof of authenticity or manipulation and should be evaluated with the original evidence, investigative context, and additional validated methods.",
            self.body,
        ))

    def _section(self, story: list[Any], title: str) -> None:
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph(title, self.heading))

    def _key_value_table(self, values: Iterable[tuple[str, Any]], widths: list[float]) -> Table:
        rows = [[self._cell(label, self.small), self._cell(self._display_value(value), self.body)] for label, value in values]
        return self._styled_table(rows, widths)

    def _styled_table(self, rows: list[list[Any]], widths: list[float]) -> Table:
        table = Table(rows, colWidths=widths, repeatRows=1 if rows and self._is_header(rows[0]) else 0, hAlign="LEFT")
        style = [
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#CBD5E1")),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ]
        if self._is_header(rows[0]):
            style.extend([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ])
        else:
            style.append(("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")))
        table.setStyle(TableStyle(style))
        return table

    @staticmethod
    def _is_header(row: list[Any]) -> bool:
        return bool(row and isinstance(row[0], str))

    @staticmethod
    def _cell(value: Any, style: ParagraphStyle) -> Paragraph:
        return Paragraph(InvestigationReportGenerator._escape(InvestigationReportGenerator._display_value(value)), style)

    @staticmethod
    def _escape(value: str) -> str:
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\n", "<br/>")

    @staticmethod
    def _display_value(value: Any) -> str:
        if value is None:
            return "Not available"
        if isinstance(value, datetime):
            return InvestigationReportGenerator._format_date(value)
        if isinstance(value, dict):
            return "; ".join(f"{key}: {InvestigationReportGenerator._display_value(item)}" for key, item in value.items()) or "Not available"
        if isinstance(value, (list, tuple)):
            return ", ".join(InvestigationReportGenerator._display_value(item) for item in value) or "Not available"
        return str(getattr(value, "value", value)).replace("_", " ")

    @staticmethod
    def _format_date(value: datetime | None) -> str:
        if value is None:
            return "Not available"
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc).strftime("%d %b %Y, %H:%M UTC")

    @staticmethod
    def _format_bytes(size: int) -> str:
        if size < 1024:
            return f"{size} B"
        if size < 1024 * 1024:
            return f"{size / 1024:.1f} KB"
        return f"{size / (1024 * 1024):.1f} MB"

    @staticmethod
    def _investigator_name(investigator: User | None) -> str:
        if investigator is None:
            return "Not assigned"
        return investigator.full_name or investigator.email

    @staticmethod
    def _draw_footer(canvas: Any, document: SimpleDocTemplate) -> None:
        canvas.saveState()
        canvas.setStrokeColor(colors.HexColor("#CBD5E1"))
        canvas.line(document.leftMargin, 1.25 * cm, A4[0] - document.rightMargin, 1.25 * cm)
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(colors.HexColor("#64748B"))
        canvas.drawString(document.leftMargin, 0.82 * cm, "Aletheia - Digital Forensics Investigation Report")
        canvas.drawRightString(A4[0] - document.rightMargin, 0.82 * cm, f"Page {document.page}")
        canvas.restoreState()


report_generator = InvestigationReportGenerator()
