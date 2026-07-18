from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime, timezone
from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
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
from app.services.supabase_storage import storage_service


@dataclass
class ElaFinding:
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
    generated_at: datetime


class InvestigationReportGenerator:
    """Creates an evidence-backed PDF without persisting a mutable report copy."""

    def __init__(self) -> None:
        styles = getSampleStyleSheet()
        self.title = ParagraphStyle(
            "AletheiaTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=28,
            leading=34,
            textColor=colors.HexColor("#1D4ED8"),
            alignment=TA_CENTER,
            spaceAfter=14,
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
            fontSize=15,
            leading=20,
            textColor=colors.HexColor("#0F172A"),
            spaceBefore=12,
            spaceAfter=7,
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

    async def collect_data(self, db: Session, case: Case) -> ReportData:
        evidence = (
            db.query(EvidenceFile)
            .filter(EvidenceFile.case_id == case.id)
            .order_by(EvidenceFile.uploaded_at.asc())
            .all()
        )
        evidence_ids = [item.id for item in evidence]
        analyses = []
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

        investigator_id = case.assigned_to or case.created_by
        investigator = db.get(User, investigator_id) if investigator_id else None
        evidence_by_id = {item.id: item for item in evidence}
        ela_findings: list[ElaFinding] = []
        for analysis in analyses:
            if analysis.analysis_type != "ELA":
                continue
            image_bytes = None
            if analysis.output_file_path:
                try:
                    image_bytes = await storage_service.download_file(analysis.output_file_path)
                except Exception:
                    # A report remains useful if a stored derivative has expired or is unavailable.
                    image_bytes = None
            evidence_file = evidence_by_id.get(analysis.evidence_id)
            ela_findings.append(
                ElaFinding(
                    evidence_filename=evidence_file.original_filename if evidence_file else analysis.evidence_id,
                    result_data=analysis.result_data if isinstance(analysis.result_data, dict) else {},
                    image_bytes=image_bytes,
                )
            )

        return ReportData(
            case=case,
            investigator=investigator,
            evidence=evidence,
            analyses=analyses,
            ela_findings=ela_findings,
            generated_at=datetime.now(timezone.utc),
        )

    def generate(self, report: ReportData) -> bytes:
        output = BytesIO()
        document = SimpleDocTemplate(
            output,
            pagesize=A4,
            leftMargin=1.7 * cm,
            rightMargin=1.7 * cm,
            topMargin=1.7 * cm,
            bottomMargin=1.7 * cm,
            title=f"Aletheia Investigation Report - {report.case.case_number}",
            author="Aletheia",
        )
        story: list[Any] = []
        self._add_cover_page(story, report)
        story.append(PageBreak())
        self._add_case_summary(story, report)
        self._add_evidence_manifest(story, report)
        self._add_metadata_analysis(story, report)
        self._add_ela_analysis(story, report)
        self._add_analysis_summary(story, report)
        self._add_analyst_conclusion(story, report)
        self._add_limitations(story)
        document.build(story, onFirstPage=self._draw_footer, onLaterPages=self._draw_footer)
        return output.getvalue()

    def _add_cover_page(self, story: list[Any], report: ReportData) -> None:
        investigator = self._investigator_name(report.investigator)
        story.extend([
            Spacer(1, 5.4 * cm),
            Paragraph("Aletheia", self.title),
            Paragraph("DIGITAL FORENSICS INVESTIGATION REPORT", self.subtitle),
            Spacer(1, 1.4 * cm),
            self._key_value_table([
                ("Case number", report.case.case_number),
                ("Case title", report.case.title),
                ("Investigator", investigator),
                ("Report generated", self._format_date(report.generated_at)),
            ], [4.2 * cm, 11.6 * cm]),
            Spacer(1, 1.2 * cm),
            Paragraph(
                "This report records available evidence and completed forensic analyses for the identified investigation.",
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
        ], [4.2 * cm, 11.6 * cm]))

    def _add_evidence_manifest(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "2. Evidence Manifest")
        if not report.evidence:
            story.append(Paragraph("No evidence files are currently associated with this case.", self.body))
            return
        rows = [["Filename", "File type", "Size", "SHA-256 hash", "Upload date"]]
        for item in report.evidence:
            rows.append([
                self._cell(item.original_filename, self.small),
                self._cell(item.mime_type, self.small),
                self._cell(self._format_bytes(item.file_size), self.small),
                self._cell(item.file_hash, self.small),
                self._cell(self._format_date(item.uploaded_at), self.small),
            ])
        story.append(self._styled_table(rows, [2.6 * cm, 2.6 * cm, 1.35 * cm, 6.0 * cm, 3.25 * cm]))

    def _add_metadata_analysis(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "3. Metadata Analysis")
        metadata_results = [analysis for analysis in report.analyses if analysis.analysis_type == "EXIF" and isinstance(analysis.result_data, dict)]
        if not metadata_results:
            story.append(Paragraph("No completed metadata analysis is available for this case.", self.body))
            return
        evidence_names = {item.id: item.original_filename for item in report.evidence}
        for analysis in metadata_results:
            story.append(Paragraph(f"Evidence: {evidence_names.get(analysis.evidence_id, analysis.evidence_id)}", self.body))
            rows = [["Metadata field", "Available value"]]
            for key, value in analysis.result_data.items():
                rows.append([self._cell(self._display_value(key), self.small), self._cell(self._display_value(value), self.small)])
            story.append(self._styled_table(rows, [5.0 * cm, 10.8 * cm]))
            story.append(Spacer(1, 0.25 * cm))

    def _add_ela_analysis(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "4. Error Level Analysis")
        if not report.ela_findings:
            story.append(Paragraph("No completed Error Level Analysis is available for this case.", self.body))
            return
        for finding in report.ela_findings:
            story.append(Paragraph(f"Evidence: {finding.evidence_filename}", self.body))
            if finding.image_bytes:
                try:
                    image = Image(BytesIO(finding.image_bytes))
                    image._restrictSize(15.2 * cm, 10.2 * cm)
                    story.extend([Spacer(1, 0.15 * cm), image, Spacer(1, 0.2 * cm)])
                except Exception:
                    story.append(Paragraph("The generated ELA image was unavailable for inclusion in this report.", self.small))
            else:
                story.append(Paragraph("The generated ELA image was unavailable for inclusion in this report.", self.small))
            if finding.result_data:
                rows = [["ELA finding", "Available value"]]
                for key, value in finding.result_data.items():
                    rows.append([self._cell(self._display_value(key), self.small), self._cell(self._display_value(value), self.small)])
                story.append(self._styled_table(rows, [5.0 * cm, 10.8 * cm]))
            else:
                story.append(Paragraph("No structured ELA findings were available.", self.small))
            story.append(Spacer(1, 0.25 * cm))

    def _add_analysis_summary(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "5. Analysis Summary")
        if not report.analyses:
            story.append(Paragraph("No completed analyses are available for this case.", self.body))
            return
        evidence_names = {item.id: item.original_filename for item in report.evidence}
        rows = [["Evidence", "Analysis", "Completed", "Recorded finding"]]
        for analysis in report.analyses:
            result_data = analysis.result_data if isinstance(analysis.result_data, dict) else {}
            recorded_finding = result_data.get("interpretation") or result_data.get("verdict") or "Completed; see analysis section for available details."
            rows.append([
                self._cell(evidence_names.get(analysis.evidence_id, analysis.evidence_id), self.small),
                self._cell(analysis.analysis_type, self.small),
                self._cell(self._format_date(analysis.updated_at), self.small),
                self._cell(self._display_value(recorded_finding), self.small),
            ])
        story.append(self._styled_table(rows, [3.3 * cm, 2.45 * cm, 3.1 * cm, 6.95 * cm]))

    def _add_analyst_conclusion(self, story: list[Any], report: ReportData) -> None:
        self._section(story, "6. Analyst Conclusion")
        exif_count = sum(analysis.analysis_type == "EXIF" for analysis in report.analyses)
        ela_count = sum(analysis.analysis_type == "ELA" for analysis in report.analyses)
        statements = []
        if exif_count:
            statements.append(f"Completed metadata analysis is available for {exif_count} evidence item(s).")
        if ela_count:
            statements.append(f"Completed Error Level Analysis is available for {ela_count} evidence item(s).")
        if not statements:
            statements.append("No completed forensic analyses were available when this report was generated.")
        statements.append("No final authenticity determination is made by this report; the available findings are recorded for investigator assessment.")
        for statement in statements:
            story.append(Paragraph(statement, self.body))
            story.append(Spacer(1, 0.12 * cm))

    def _add_limitations(self, story: list[Any]) -> None:
        self._section(story, "7. Limitations")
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
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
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
