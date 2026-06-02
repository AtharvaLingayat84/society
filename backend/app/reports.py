"""PDF report generation for simulation results."""

from __future__ import annotations

from fpdf import FPDF

from backend.app.schemas import ResultsSummary


def generate_pdf_report(results: ResultsSummary) -> bytes:
    """Generate a PDF report summarizing simulation outcomes."""
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "Philosophy Sandbox Report", ln=True)

    pdf.set_font("Helvetica", "", 12)
    pdf.cell(0, 8, f"Winner Philosophy: {results.winnerPhilosophy.value}", ln=True)
    pdf.cell(0, 8, f"Average Wealth: {results.averageWealth:.2f}", ln=True)
    pdf.cell(0, 8, f"Average Happiness: {results.averageHappiness:.2f}", ln=True)
    pdf.cell(0, 8, f"Average Trust: {results.averageTrust:.2f}", ln=True)
    pdf.cell(0, 8, f"Conflict Rate: {results.conflictRate:.3f}", ln=True)
    pdf.cell(0, 8, f"Cooperation Rate: {results.cooperationRate:.3f}", ln=True)

    pdf.ln(4)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "Survival Percentages", ln=True)
    pdf.set_font("Helvetica", "", 12)
    for philosophy, percentage in results.survivalPercentages.items():
        pdf.cell(0, 7, f"{philosophy.value}: {percentage:.2f}%", ln=True)

    return pdf.output(dest="S").encode("latin1")
