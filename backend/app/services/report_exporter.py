"""
Report exporter service for generating DOCX reports.
"""

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from io import BytesIO
from datetime import datetime, timezone
from typing import Optional


def _set_cell_shading(cell, color: str):
    """Set background shading for a table cell."""
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), color)
    cell._tc.get_or_add_tcPr().append(shading)


def _add_table_borders(table):
    """Add borders to all cells in a table."""
    tbl = table._tbl
    tbl_pr = tbl.tblPr if tbl.tblPr is not None else OxmlElement("w:tblPr")

    tbl_borders = OxmlElement("w:tblBorders")
    for border_name in ["top", "left", "bottom", "right", "insideH", "insideV"]:
        border = OxmlElement(f"w:{border_name}")
        border.set(qn("w:val"), "single")
        border.set(qn("w:sz"), "4")
        border.set(qn("w:color"), "CCCCCC")
        tbl_borders.append(border)

    tbl_pr.append(tbl_borders)
    if tbl.tblPr is None:
        tbl.insert(0, tbl_pr)


def _format_score(score: Optional[float]) -> str:
    """Format a score value for display."""
    if score is None:
        return "N/A"
    if isinstance(score, float):
        return f"{score:.1f}"
    return str(score)


def _format_datetime(dt_value) -> str:
    """Format a datetime value for display."""
    if dt_value is None:
        return "N/A"
    if isinstance(dt_value, datetime):
        return dt_value.strftime("%Y-%m-%d %H:%M UTC")
    return str(dt_value)


_SENTIMENT_ORDER = ["satisfied", "neutral", "frustrated", "escalated", "unknown"]


def build_evaluation_report(evaluation_data: dict) -> BytesIO:
    """
    Generate a DOCX report for a single evaluation.

    Args:
        evaluation_data: Dictionary with keys: agent_id, evaluated_at, overall_score,
            compliance_status, guardrails (list), suggestions (list), metrics (list)

    Returns:
        BytesIO buffer containing the DOCX file.
    """
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    # Title
    title = doc.add_heading("Evaluation Report", level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Agent ID subtitle
    agent_id = evaluation_data.get("agent_id", "Unknown")
    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = subtitle.add_run(f"Agent: {agent_id}")
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)

    doc.add_paragraph()

    # Summary section
    doc.add_heading("Summary", level=1)

    summary_table = doc.add_table(rows=3, cols=2)
    summary_table.alignment = WD_TABLE_ALIGNMENT.LEFT
    _add_table_borders(summary_table)

    summary_data = [
        ("Evaluation Date", _format_datetime(evaluation_data.get("evaluated_at"))),
        ("Overall Score", _format_score(evaluation_data.get("overall_score"))),
        ("Compliance Status", evaluation_data.get("compliance_status", "Unknown")),
    ]

    for i, (label, value) in enumerate(summary_data):
        row = summary_table.rows[i]
        row.cells[0].text = label
        row.cells[0].paragraphs[0].runs[0].font.bold = True
        _set_cell_shading(row.cells[0], "F5F5F5")
        row.cells[1].text = str(value)

        if label == "Compliance Status":
            color = (
                RGBColor(0x22, 0x8B, 0x22)
                if value == "PASSED"
                else RGBColor(0xDC, 0x14, 0x3C)
            )
            row.cells[1].paragraphs[0].runs[0].font.color.rgb = color

    doc.add_paragraph()

    # Guardrail Results
    guardrails = evaluation_data.get("guardrails", [])
    if guardrails:
        doc.add_heading("Guardrail Results", level=1)

        table = doc.add_table(rows=1, cols=3)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        _add_table_borders(table)

        for i, header in enumerate(["Guardrail", "Passed", "Score"]):
            cell = table.rows[0].cells[i]
            cell.text = header
            cell.paragraphs[0].runs[0].font.bold = True
            _set_cell_shading(cell, "E8E8E8")

        for gr in guardrails:
            row = table.add_row()
            row.cells[0].text = gr.get("guardrail_name", "").replace("_", " ").title()

            passed = gr.get("passed", False)
            row.cells[1].text = "✓ Yes" if passed else "✗ No"
            row.cells[1].paragraphs[0].runs[0].font.color.rgb = (
                RGBColor(0x22, 0x8B, 0x22) if passed else RGBColor(0xDC, 0x14, 0x3C)
            )
            row.cells[2].text = _format_score(gr.get("score"))

        doc.add_paragraph()

    # Metrics
    metrics = evaluation_data.get("metrics", [])
    if metrics:
        doc.add_heading("Metrics", level=1)

        table = doc.add_table(rows=1, cols=2)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        _add_table_borders(table)

        for i, header in enumerate(["Metric", "Score"]):
            cell = table.rows[0].cells[i]
            cell.text = header
            cell.paragraphs[0].runs[0].font.bold = True
            _set_cell_shading(cell, "E8E8E8")

        for m in metrics:
            row = table.add_row()
            row.cells[0].text = m.get("metric_name", "").replace("_", " ").title()
            row.cells[1].text = _format_score(m.get("score"))

        doc.add_paragraph()

    # Suggestions
    GUARDRAIL_DISPLAY = {
        "pii_detection":     "PII Detection",
        "tone_analysis":     "Tone Analysis",
        "completeness_check": "Completeness",
        "completeness":      "Completeness",
        "accuracy_check":    "Accuracy",
        "accuracy":          "Accuracy",
        "profanity_check":   "Profanity & Offensive Content",
        "brand_voice_check": "Brand Voice & Compliance",
        "brand_voice":       "Brand Voice & Compliance",
    }

    PRIORITY_LABELS = {
        "high":   ("HIGH PRIORITY",   RGBColor(0xB0, 0x1C, 0x1C)),
        "medium": ("MEDIUM PRIORITY", RGBColor(0xB0, 0x6A, 0x00)),
        "low":    ("LOW PRIORITY",    RGBColor(0x1A, 0x6B, 0x3A)),
    }

    suggestions = evaluation_data.get("suggestions", [])
    if suggestions:
        doc.add_heading("Suggested Improvements", level=1)
        intro = doc.add_paragraph()
        intro_run = intro.add_run(
            "The following coaching points were identified for guardrails that did not pass."
        )
        intro_run.font.size = Pt(10)
        intro_run.font.italic = True
        intro_run.font.color.rgb = RGBColor(0x55, 0x55, 0x55)
        doc.add_paragraph()

        for i, suggestion in enumerate(suggestions):
            if not isinstance(suggestion, dict):
                continue

            guardrail_key = suggestion.get("guardrail", "")
            guardrail_label = GUARDRAIL_DISPLAY.get(guardrail_key, guardrail_key.replace("_", " ").title())
            issue      = suggestion.get("issue", "")
            suggestion_text = suggestion.get("suggestion", "")
            priority   = suggestion.get("priority", "low").lower()
            priority_label, priority_colour = PRIORITY_LABELS.get(priority, ("PRIORITY", RGBColor(0x33, 0x33, 0x33)))

            # ── Guardrail name as sub-heading ──────────────────────────────
            heading_para = doc.add_paragraph()
            heading_run = heading_para.add_run(f"{i + 1}.  {guardrail_label}")
            heading_run.font.bold = True
            heading_run.font.size = Pt(12)
            heading_run.font.color.rgb = RGBColor(0x00, 0x3B, 0x70)

            # ── Priority badge inline ──────────────────────────────────────
            badge_para = doc.add_paragraph()
            badge_run = badge_para.add_run(f"  {priority_label}")
            badge_run.font.bold = True
            badge_run.font.size = Pt(9)
            badge_run.font.color.rgb = priority_colour

            # ── Issue ──────────────────────────────────────────────────────
            if issue:
                issue_label_para = doc.add_paragraph()
                label_run = issue_label_para.add_run("Issue identified:  ")
                label_run.font.bold = True
                label_run.font.size = Pt(10)
                label_run.font.color.rgb = RGBColor(0x33, 0x33, 0x33)
                issue_run = issue_label_para.add_run(issue)
                issue_run.font.size = Pt(10)
                issue_run.font.color.rgb = RGBColor(0x33, 0x33, 0x33)

            # ── Recommendation ─────────────────────────────────────────────
            if suggestion_text:
                rec_label_para = doc.add_paragraph()
                rec_label_run = rec_label_para.add_run("Recommendation:  ")
                rec_label_run.font.bold = True
                rec_label_run.font.size = Pt(10)
                rec_label_run.font.color.rgb = RGBColor(0x00, 0x3B, 0x70)
                rec_run = rec_label_para.add_run(suggestion_text)
                rec_run.font.size = Pt(10)
                rec_run.font.color.rgb = RGBColor(0x1A, 0x1A, 0x1A)

            # ── Divider between suggestions ────────────────────────────────
            if i < len(suggestions) - 1:
                divider = doc.add_paragraph()
                divider_run = divider.add_run("─" * 80)
                divider_run.font.size = Pt(7)
                divider_run.font.color.rgb = RGBColor(0xCC, 0xCC, 0xCC)
            else:
                doc.add_paragraph()

    # Footer
    doc.add_paragraph()
    footer = doc.add_paragraph()
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = footer.add_run(
        f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"
    )
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(0x99, 0x99, 0x99)
    run.font.italic = True

    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer


def build_agent_summary_report(
    agent_id: str,
    analytics_data: dict,
    sentiment_summary: Optional[dict] = None,
    aggregated_suggestions: Optional[list] = None,
) -> BytesIO:
    """
    Generate a DOCX summary report for an agent.

    Args:
        agent_id: The agent identifier.
        analytics_data: Dictionary with keys: total_evaluations, average_score,
            compliance_rate, guardrail_stats (dict), evaluations (list)

    Returns:
        BytesIO buffer containing the DOCX file.
    """
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    # Title
    title = doc.add_heading("Agent Performance Report", level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = subtitle.add_run(f"Agent: {agent_id}")
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)

    doc.add_paragraph()

    # Summary Statistics
    doc.add_heading("Summary Statistics", level=1)

    compliance_rate = analytics_data.get("compliance_rate")
    rate_str = f"{compliance_rate:.1%}" if compliance_rate is not None else "N/A"

    stats_table = doc.add_table(rows=3, cols=2)
    stats_table.alignment = WD_TABLE_ALIGNMENT.LEFT
    _add_table_borders(stats_table)

    stats = [
        ("Total Evaluations", str(analytics_data.get("total_evaluations", 0))),
        ("Average Score", _format_score(analytics_data.get("average_score"))),
        ("Compliance Rate", rate_str),
    ]

    for i, (label, value) in enumerate(stats):
        row = stats_table.rows[i]
        row.cells[0].text = label
        row.cells[0].paragraphs[0].runs[0].font.bold = True
        _set_cell_shading(row.cells[0], "F5F5F5")
        row.cells[1].text = value

    doc.add_paragraph()

    # Guardrail Pass Rates
    guardrail_stats = analytics_data.get("guardrail_stats", {})
    if guardrail_stats:
        doc.add_heading("Guardrail Pass Rates", level=1)

        table = doc.add_table(rows=1, cols=2)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        _add_table_borders(table)

        for i, header in enumerate(["Guardrail", "Pass Rate"]):
            cell = table.rows[0].cells[i]
            cell.text = header
            cell.paragraphs[0].runs[0].font.bold = True
            _set_cell_shading(cell, "E8E8E8")

        for name, rate in guardrail_stats.items():
            row = table.add_row()
            row.cells[0].text = name.replace("_", " ").title()
            row.cells[1].text = (
                f"{rate:.1%}" if isinstance(rate, float) and rate <= 1 else str(rate)
            )

        doc.add_paragraph()

    evaluations = analytics_data.get("evaluations", [])
    if evaluations:
        doc.add_heading("Evaluations Breakdown", level=1)

        table = doc.add_table(rows=1, cols=3)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        _add_table_borders(table)

        for i, header in enumerate(["Date", "Score", "Status"]):
            cell = table.rows[0].cells[i]
            cell.text = header
            cell.paragraphs[0].runs[0].font.bold = True
            _set_cell_shading(cell, "E8E8E8")

        for ev in evaluations[:50]:
            row = table.add_row()
            row.cells[0].text = _format_datetime(ev.get("evaluated_at"))
            row.cells[1].text = _format_score(ev.get("overall_score"))

            status = ev.get("compliance_status", "Unknown")
            row.cells[2].text = status
            color = (
                RGBColor(0x22, 0x8B, 0x22)
                if status == "PASSED"
                else RGBColor(0xDC, 0x14, 0x3C)
            )
            row.cells[2].paragraphs[0].runs[0].font.color.rgb = color

        if len(evaluations) > 50:
            note = doc.add_paragraph()
            run = note.add_run(f"Showing 50 of {len(evaluations)} evaluations.")
            run.font.size = Pt(9)
            run.font.italic = True

        doc.add_paragraph()
    if sentiment_summary:
        doc.add_heading("Customer Sentiment Trend", level=1)

        table = doc.add_table(rows=1, cols=2)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        _add_table_borders(table)

        for i, header in enumerate(["Sentiment", "Count"]):
            cell = table.rows[0].cells[i]
            cell.text = header
            cell.paragraphs[0].runs[0].font.bold = True
            _set_cell_shading(cell, "E8E8E8")

        ordered_keys = [k for k in _SENTIMENT_ORDER if k in sentiment_summary]
        ordered_keys += sorted(
            k for k in sentiment_summary if k not in _SENTIMENT_ORDER
        )

        for sentiment in ordered_keys:
            count = sentiment_summary[sentiment]
            row = table.add_row()
            row.cells[0].text = sentiment.capitalize()
            row.cells[1].text = str(count)

        doc.add_paragraph()

    if aggregated_suggestions:
        doc.add_heading("Recurring Improvement Areas", level=1)

        note = doc.add_paragraph()
        run = note.add_run(
            "Issues grouped by guardrail across all evaluations, sorted by frequency."
        )
        run.font.size = Pt(10)
        run.font.italic = True
        run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)

        table = doc.add_table(rows=1, cols=4)
        table.alignment = WD_TABLE_ALIGNMENT.LEFT
        _add_table_borders(table)

        for i, header in enumerate(["Guardrail", "Flagged in", "Priority", "Suggestion"]):
            cell = table.rows[0].cells[i]
            cell.text = header
            cell.paragraphs[0].runs[0].font.bold = True
            _set_cell_shading(cell, "E8E8E8")

        PRIORITY_COLORS = {
            "high":   RGBColor(0xDC, 0x14, 0x3C),
            "medium": RGBColor(0xD9, 0x7B, 0x06),
            "low":    RGBColor(0x22, 0x8B, 0x22),
        }

        for s in aggregated_suggestions:
            row = table.add_row()
            guardrail_display = s.get("guardrail", "").replace("_", " ").title()
            total = s.get("total_evaluations", 0)
            count = s.get("count", 0)

            row.cells[0].text = guardrail_display
            row.cells[1].text = f"{count} of {total} calls"
            priority = s.get("priority", "low")
            row.cells[2].text = priority.capitalize()
            row.cells[2].paragraphs[0].runs[0].font.color.rgb = PRIORITY_COLORS.get(
                priority, RGBColor(0x33, 0x33, 0x33)
            )
            row.cells[3].text = s.get("top_suggestion", "")

        doc.add_paragraph()

    # Footer
    footer = doc.add_paragraph()
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = footer.add_run(
        f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"
    )
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(0x99, 0x99, 0x99)
    run.font.italic = True

    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer