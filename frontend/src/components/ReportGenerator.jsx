import { useState } from 'react'
import { FileText, Download, Loader2, CheckCircle } from 'lucide-react'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

export default function ReportGenerator({ projectData, weatherData, analysisData, geocodeData }) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  const generatePDF = async () => {
    if (!analysisData || !weatherData) return

    setIsGenerating(true)
    setIsComplete(false)

    try {
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 20
      let yPos = margin

      // Helper functions
      const addHeader = () => {
        pdf.setFillColor(34, 197, 94) // Green
        pdf.rect(0, 0, pageWidth, 35, 'F')
        
        pdf.setTextColor(255, 255, 255)
        pdf.setFontSize(24)
        pdf.setFont('helvetica', 'bold')
        pdf.text('WAWA Bio-Climatic Report', margin, 22)
        
        pdf.setFontSize(10)
        pdf.setFont('helvetica', 'normal')
        pdf.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - margin - 40, 22)
        
        yPos = 50
      }

      const addSection = (title) => {
        if (yPos > pageHeight - 60) {
          pdf.addPage()
          yPos = margin
        }
        
        pdf.setTextColor(30, 41, 59) // Slate-800
        pdf.setFontSize(14)
        pdf.setFont('helvetica', 'bold')
        pdf.text(title, margin, yPos)
        yPos += 8
        
        // Underline
        pdf.setDrawColor(34, 197, 94)
        pdf.setLineWidth(0.5)
        pdf.line(margin, yPos, margin + 50, yPos)
        yPos += 8
      }

      const addText = (text, indent = 0) => {
        pdf.setTextColor(71, 85, 105) // Slate-600
        pdf.setFontSize(10)
        pdf.setFont('helvetica', 'normal')
        
        const maxWidth = pageWidth - (margin * 2) - indent
        const lines = pdf.splitTextToSize(text, maxWidth)
        
        lines.forEach(line => {
          if (yPos > pageHeight - 20) {
            pdf.addPage()
            yPos = margin
          }
          pdf.text(line, margin + indent, yPos)
          yPos += 5
        })
        yPos += 3
      }

      // === PAGE 1: Cover & Project Info ===
      addHeader()

      // Project Details Box
      pdf.setFillColor(248, 250, 252) // Slate-50
      pdf.roundedRect(margin, yPos, pageWidth - (margin * 2), 45, 3, 3, 'F')
      
      pdf.setTextColor(30, 41, 59)
      pdf.setFontSize(16)
      pdf.setFont('helvetica', 'bold')
      pdf.text(projectData.projectName || 'Untitled Project', margin + 8, yPos + 12)
      
      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(100, 116, 139)
      pdf.text(`Location: ${geocodeData?.display_name || projectData.location}`, margin + 8, yPos + 22)
      pdf.text(`Building Type: ${projectData.buildingType}`, margin + 8, yPos + 30)
      pdf.text(`Coordinates: ${geocodeData?.lat?.toFixed(4)}, ${geocodeData?.lon?.toFixed(4)}`, margin + 8, yPos + 38)
      
      yPos += 55

      // Executive Summary
      addSection('Executive Summary')
      addText(analysisData.site_analysis)

      // Climate Statistics
      addSection('Climate Overview')
      
      const climateStats = [
        ['Parameter', 'Value', 'Implications'],
        ['Annual Avg. Temperature', `${weatherData.annual_avg_temp}C`, getTemperatureImplication(weatherData.annual_avg_temp)],
        ['Annual Solar Radiation', `${weatherData.annual_avg_solar} MJ/m2/day`, getSolarImplication(weatherData.annual_avg_solar)],
        ['Dominant Wind Direction', weatherData.dominant_wind_direction, `Orient openings for ${weatherData.dominant_wind_direction} wind capture`],
        ['Temperature Range', `${Math.min(...weatherData.monthly_temperatures).toFixed(1)}C - ${Math.max(...weatherData.monthly_temperatures).toFixed(1)}C`, 'Consider thermal mass for temperature stabilization']
      ]

      pdf.autoTable({
        startY: yPos,
        head: [climateStats[0]],
        body: climateStats.slice(1),
        margin: { left: margin, right: margin },
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [34, 197, 94], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] }
      })

      yPos = pdf.lastAutoTable.finalY + 15

      // Monthly Data Table
      addSection('Monthly Climate Data')
      
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      const monthlyData = months.map((month, i) => [
        month,
        `${weatherData.monthly_temperatures[i]?.toFixed(1) || '-'}C`,
        `${weatherData.monthly_wind_speeds[i]?.toFixed(1) || '-'} km/h`,
        `${weatherData.monthly_solar_radiation[i]?.toFixed(1) || '-'} MJ/m2`
      ])

      pdf.autoTable({
        startY: yPos,
        head: [['Month', 'Avg. Temp', 'Wind Speed', 'Solar Radiation']],
        body: monthlyData,
        margin: { left: margin, right: margin },
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [34, 197, 94], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] }
      })

      // === PAGE 2: Recommendations ===
      pdf.addPage()
      yPos = margin

      pdf.setFillColor(34, 197, 94)
      pdf.rect(0, 0, pageWidth, 20, 'F')
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(14)
      pdf.setFont('helvetica', 'bold')
      pdf.text('Design Recommendations', margin, 14)
      yPos = 30

      analysisData.recommendations?.forEach((rec, index) => {
        if (yPos > pageHeight - 50) {
          pdf.addPage()
          yPos = margin
        }

        // Recommendation card
        pdf.setFillColor(248, 250, 252)
        pdf.roundedRect(margin, yPos, pageWidth - (margin * 2), 35, 2, 2, 'F')
        
        // Impact badge
        const impactColors = {
          high: [220, 38, 38],
          medium: [245, 158, 11],
          low: [14, 165, 233]
        }
        const impactColor = impactColors[rec.impact] || impactColors.medium
        pdf.setFillColor(...impactColor)
        pdf.roundedRect(pageWidth - margin - 25, yPos + 3, 22, 8, 2, 2, 'F')
        pdf.setTextColor(255)
        pdf.setFontSize(7)
        pdf.text(rec.impact?.toUpperCase() || 'MED', pageWidth - margin - 22, yPos + 8)

        // Title
        pdf.setTextColor(30, 41, 59)
        pdf.setFontSize(11)
        pdf.setFont('helvetica', 'bold')
        pdf.text(`${index + 1}. ${rec.title}`, margin + 5, yPos + 10)
        
        // Description
        pdf.setTextColor(71, 85, 105)
        pdf.setFontSize(9)
        pdf.setFont('helvetica', 'normal')
        const descLines = pdf.splitTextToSize(rec.description, pageWidth - (margin * 2) - 15)
        descLines.slice(0, 3).forEach((line, i) => {
          pdf.text(line, margin + 5, yPos + 18 + (i * 4))
        })

        // Category tag
        pdf.setFillColor(226, 232, 240)
        pdf.roundedRect(margin + 5, yPos + 28, 20, 5, 1, 1, 'F')
        pdf.setTextColor(100, 116, 139)
        pdf.setFontSize(6)
        pdf.text(rec.category?.toUpperCase() || 'DESIGN', margin + 8, yPos + 32)

        yPos += 42
      })

      // === PAGE 3: Action Items ===
      pdf.addPage()
      yPos = margin

      pdf.setFillColor(34, 197, 94)
      pdf.rect(0, 0, pageWidth, 20, 'F')
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(14)
      pdf.setFont('helvetica', 'bold')
      pdf.text('Project Action Items', margin, 14)
      yPos = 30

      addText('The following tasks have been identified for implementation:', 0)
      yPos += 5

      const taskData = analysisData.monday_tasks?.map((task, i) => [
        (i + 1).toString(),
        task.name,
        task.priority?.charAt(0).toUpperCase() + task.priority?.slice(1) || 'Medium',
        task.category || 'General'
      ]) || []

      pdf.autoTable({
        startY: yPos,
        head: [['#', 'Task', 'Priority', 'Category']],
        body: taskData,
        margin: { left: margin, right: margin },
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [34, 197, 94], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          0: { cellWidth: 10 },
          1: { cellWidth: 90 },
          2: { cellWidth: 25 },
          3: { cellWidth: 30 }
        }
      })

      yPos = pdf.lastAutoTable.finalY + 20

      // Footer note
      pdf.setFillColor(254, 249, 195) // Yellow-100
      pdf.roundedRect(margin, yPos, pageWidth - (margin * 2), 25, 2, 2, 'F')
      pdf.setTextColor(113, 63, 18) // Yellow-800
      pdf.setFontSize(9)
      pdf.setFont('helvetica', 'bold')
      pdf.text('Next Steps', margin + 5, yPos + 8)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8)
      pdf.text('1. Review recommendations with design team', margin + 5, yPos + 14)
      pdf.text('2. Integrate strategies into schematic design', margin + 5, yPos + 19)

      // Page numbers
      const totalPages = pdf.internal.getNumberOfPages()
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i)
        pdf.setTextColor(148, 163, 184)
        pdf.setFontSize(8)
        pdf.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 20, pageHeight - 10)
        pdf.text('WAWA Bio-Climatic Planner', margin, pageHeight - 10)
      }

      // Save
      const filename = `${projectData.projectName?.replace(/\s+/g, '_') || 'WBCP'}_Report_${new Date().toISOString().split('T')[0]}.pdf`
      pdf.save(filename)

      setIsComplete(true)
      setTimeout(() => setIsComplete(false), 3000)

    } catch (error) {
      console.error('PDF generation error:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  // Helper functions for implications
  function getTemperatureImplication(temp) {
    if (temp < 10) return 'Cold climate - prioritize heating and insulation'
    if (temp < 18) return 'Moderate climate - balance heating/cooling'
    if (temp < 25) return 'Mild climate - good passive design potential'
    return 'Hot climate - prioritize cooling and shading'
  }

  function getSolarImplication(solar) {
    if (solar < 10) return 'Low solar - maximize glazing for daylight'
    if (solar < 18) return 'Moderate solar - balance views and shading'
    return 'High solar - implement robust shading strategies'
  }

  if (!analysisData) return null

  return (
    <div className="p-6 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shadow-red-500/30">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Generate Report</h3>
            <p className="text-sm text-slate-500">Export a professional PDF report</p>
          </div>
        </div>

        <button
          onClick={generatePDF}
          disabled={isGenerating}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
            isComplete 
              ? 'bg-green-500 text-white' 
              : 'bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 shadow-lg shadow-red-500/30'
          }`}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Generating...
            </>
          ) : isComplete ? (
            <>
              <CheckCircle className="w-5 h-5" />
              Downloaded!
            </>
          ) : (
            <>
              <Download className="w-5 h-5" />
              Download PDF
            </>
          )}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="p-3 bg-white rounded-lg">
          <p className="text-xs text-slate-500">Climate Data</p>
          <p className="text-sm font-semibold text-slate-800">12 months</p>
        </div>
        <div className="p-3 bg-white rounded-lg">
          <p className="text-xs text-slate-500">Recommendations</p>
          <p className="text-sm font-semibold text-slate-800">{analysisData.recommendations?.length || 0} strategies</p>
        </div>
        <div className="p-3 bg-white rounded-lg">
          <p className="text-xs text-slate-500">Action Items</p>
          <p className="text-sm font-semibold text-slate-800">{analysisData.monday_tasks?.length || 0} tasks</p>
        </div>
      </div>
    </div>
  )
}
