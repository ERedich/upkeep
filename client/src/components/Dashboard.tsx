import { useState } from 'react'
import { Box, Container, Paper, Typography, Divider, IconButton, useTheme, useMediaQuery } from '@mui/material'
import { DragIndicator, Settings } from '@mui/icons-material'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_id?: number
}

interface DashboardProps {
  user: User
  onLogout?: () => void
}

interface KPI {
  id: string
  label: string
  value: string | number
  width: number  // Width in grid units (1 = 1 card width)
  height: number // Height in grid units (1 = 1 card height)
  gridColumnStart?: number // Optional: specific grid column start position
  gridRowStart?: number // Optional: specific grid row start position
}

function Dashboard({ user: _user, onLogout: _onLogout }: DashboardProps) {
  const theme = useTheme()
  const isLg = useMediaQuery(theme.breakpoints.up('lg'))
  
  // Grid dimensions: md (4 cols x 8 rows), lg (8 cols x 4 rows)
  const colsPerRow = isLg ? 8 : 4
  const rowsPerGrid = isLg ? 4 : 8
  
  // Define KPIs with their dimensions
  const [kpis, setKpis] = useState<KPI[]>([
    {
      id: 'dummy-kpi-1',
      label: 'Dummy KPI',
      value: '123',
      width: 1,  // 1 unit width
      height: 1, // 1 unit height
      gridColumnStart: 1, // Start at column 1
      gridRowStart: 1, // Start at row 1
    },
    {
      id: 'kpi-1x2',
      label: '1x2 KPI',
      value: '456',
      width: 1,  // 1 unit width
      height: 2, // 2 units height
      gridColumnStart: 2, // Start at column 2
      gridRowStart: 1, // Start at row 1
    },
    {
      id: 'kpi-2x2',
      label: '2x2 KPI',
      value: '789',
      width: 2,  // 2 units width
      height: 2, // 2 units height
      gridColumnStart: 3, // Start at column 3
      gridRowStart: 1, // Start at row 1
    },
    {
      id: 'kpi-2x1',
      label: '2x1 KPI',
      value: '101',
      width: 2,  // 2 units width
      height: 1, // 1 unit height
      gridColumnStart: 5, // Start at column 5
      gridRowStart: 1, // Start at row 1
    },
    {
      id: 'dummy-kpi-2',
      label: 'Dummy KPI 2',
      value: '202',
      width: 1,  // 1 unit width
      height: 1, // 1 unit height
      gridColumnStart: 7, // Start at column 7
      gridRowStart: 1, // Start at row 1
    },
  ])

  const [draggedKpiId, setDraggedKpiId] = useState<string | null>(null)
  const [dragOverCellIndex, setDragOverCellIndex] = useState<number | null>(null)
  const [previewCells, setPreviewCells] = useState<Set<number>>(new Set())

  // Calculate occupied cells by KPIs (recalculated when kpis change)
  const occupiedCells = new Set<number>()
  kpis.forEach((kpi) => {
    const startCol = (kpi.gridColumnStart || 1) - 1
    const startRow = (kpi.gridRowStart || 1) - 1
    
    for (let h = 0; h < kpi.height; h++) {
      for (let w = 0; w < kpi.width; w++) {
        const cellIndex = (startRow + h) * colsPerRow + (startCol + w)
        occupiedCells.add(cellIndex)
      }
    }
  })

  // Create 32 placeholder cards (8 columns × 4 rows)
  const totalCards = 32
  // Get cells occupied by other KPIs (excluding the dragged one)
  const otherKpiCells = new Set<number>()
  if (draggedKpiId) {
    kpis.forEach((kpi) => {
      if (kpi.id !== draggedKpiId) {
        const startCol = (kpi.gridColumnStart || 1) - 1
        const startRow = (kpi.gridRowStart || 1) - 1
        
        for (let h = 0; h < kpi.height; h++) {
          for (let w = 0; w < kpi.width; w++) {
            const cellIndex = (startRow + h) * colsPerRow + (startCol + w)
            otherKpiCells.add(cellIndex)
          }
        }
      }
    })
  } else {
    // If not dragging, use all occupied cells
    occupiedCells.forEach((cell) => otherKpiCells.add(cell))
  }
  
  const placeholderCards = Array.from({ length: totalCards }, (_, index) => index)
    .filter((index) => !otherKpiCells.has(index))

  // Calculate cells that would be occupied by a KPI at a given position
  const calculatePreviewCells = (kpi: KPI, startCellIndex: number): Set<number> => {
    const startCol = startCellIndex % colsPerRow
    const startRow = Math.floor(startCellIndex / colsPerRow)
    const cells = new Set<number>()

    // Check if KPI would fit within grid boundaries
    if (startCol + kpi.width > colsPerRow || startRow + kpi.height > rowsPerGrid) {
      return cells // Return empty set if it doesn't fit
    }

    for (let h = 0; h < kpi.height; h++) {
      for (let w = 0; w < kpi.width; w++) {
        const cellIndex = (startRow + h) * colsPerRow + (startCol + w)
        cells.add(cellIndex)
      }
    }
    return cells
  }

  // Check if all preview cells are available (not occupied by other KPIs)
  const arePreviewCellsAvailable = (previewCells: Set<number>, draggedKpiId: string): boolean => {
    // Get cells occupied by other KPIs (excluding the dragged one)
    const otherKpiCells = new Set<number>()
    kpis.forEach((kpi) => {
      if (kpi.id !== draggedKpiId) {
        const startCol = (kpi.gridColumnStart || 1) - 1
        const startRow = (kpi.gridRowStart || 1) - 1
        
        for (let h = 0; h < kpi.height; h++) {
          for (let w = 0; w < kpi.width; w++) {
            const cellIndex = (startRow + h) * colsPerRow + (startCol + w)
            otherKpiCells.add(cellIndex)
          }
        }
      }
    })

    // Check if any preview cell is occupied by another KPI
    for (const cell of previewCells) {
      if (otherKpiCells.has(cell)) {
        return false
      }
    }
    return true
  }

  // Drag and drop handlers
  const handleDragStart = (kpiId: string) => {
    setDraggedKpiId(kpiId)
  }

  const handleDragOver = (e: React.DragEvent, cellIndex: number) => {
    e.preventDefault()
    setDragOverCellIndex(cellIndex)

    if (!draggedKpiId) return

    // Find the dragged KPI
    const draggedKpi = kpis.find((kpi) => kpi.id === draggedKpiId)
    if (!draggedKpi) return

    // Calculate preview cells
    const preview = calculatePreviewCells(draggedKpi, cellIndex)
    setPreviewCells(preview)
  }

  const handleDragLeave = () => {
    setDragOverCellIndex(null)
    setPreviewCells(new Set())
  }

  const handleDrop = (e: React.DragEvent, cellIndex: number) => {
    e.preventDefault()
    setDragOverCellIndex(null)
    setPreviewCells(new Set())

    if (!draggedKpiId) return

    // Find the dragged KPI
    const draggedKpi = kpis.find((kpi) => kpi.id === draggedKpiId)
    if (!draggedKpi) return

    // Calculate preview cells and check if they're available
    const preview = calculatePreviewCells(draggedKpi, cellIndex)
    if (preview.size === 0 || !arePreviewCellsAvailable(preview, draggedKpiId)) {
      // Invalid drop position - don't update
      setDraggedKpiId(null)
      return
    }

    // Calculate new position from cell index
    const newRow = Math.floor(cellIndex / colsPerRow) + 1
    const newCol = (cellIndex % colsPerRow) + 1

    // Update KPI position
    setKpis((prevKpis) =>
      prevKpis.map((kpi) =>
        kpi.id === draggedKpiId
          ? { ...kpi, gridColumnStart: newCol, gridRowStart: newRow }
          : kpi
      )
    )

    setDraggedKpiId(null)
  }

  const handleDragEnd = () => {
    setDraggedKpiId(null)
    setDragOverCellIndex(null)
    setPreviewCells(new Set())
  }

  return (
    <Box
      sx={{
        flex: 1,
        height: '100%',
        bgcolor: 'background.default',
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <Container 
        maxWidth={false} 
        sx={{ 
          pt: { xs: 2, sm: 3, md: 4 }, 
          px: { xs: 2, sm: 3, md: 4 }, 
          pb: 10, 
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',           // 1 column on mobile
              sm: 'repeat(2, 1fr)', // 2 columns on small screens
              md: 'repeat(4, 1fr)', // 4 columns on medium screens
              lg: 'repeat(8, 1fr)', // 8 columns on large screens
            },
            gap: 2,
            width: '100%',
            gridAutoRows: 'minmax(200px, auto)', // Minimum row height
            gridTemplateRows: isLg 
              ? `repeat(4, minmax(200px, auto))` // 4 rows on large screens (8 cols x 4 rows)
              : `repeat(8, minmax(200px, auto))`, // 8 rows on medium screens (4 cols x 8 rows)
          }}
        >
          {/* Render KPIs */}
          {kpis.map((kpi) => (
            <Paper
              key={kpi.id}
              elevation={0}
              sx={{
                p: 0,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                opacity: draggedKpiId === kpi.id ? 0.5 : 1,
                transition: 'opacity 0.2s ease',
                position: 'relative',
                gridColumn: {
                  xs: 'span 1',
                  sm: `span ${Math.min(kpi.width, 2)}`, // Max 2 on small screens
                  md: `span ${Math.min(kpi.width, 4)}`, // Max 4 on medium screens
                  lg: kpi.gridColumnStart 
                    ? `${kpi.gridColumnStart} / span ${kpi.width}`
                    : `span ${kpi.width}`,
                },
                gridRow: {
                  xs: `span ${kpi.height}`,
                  sm: `span ${kpi.height}`,
                  md: kpi.gridRowStart
                    ? `${kpi.gridRowStart} / span ${kpi.height}`
                    : `span ${kpi.height}`,
                },
              }}
            >
              {/* Settings Icon - Top Right */}
              <IconButton
                onClick={() => {
                  // TODO: Open KPI settings modal
                  console.log('Open settings for KPI:', kpi.id)
                }}
                size="small"
                sx={{
                  position: 'absolute',
                  top: 16, // Align with title area padding (p: 2 = 16px)
                  right: 8,
                  zIndex: 2,
                  color: 'text.secondary',
                  '&:hover': {
                    color: 'primary.main',
                    bgcolor: 'transparent',
                  },
                }}
              >
                <Settings sx={{ fontSize: 18 }} />
              </IconButton>

              {/* Title Area */}
              <Box
                sx={{
                  p: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: 1,
                }}
              >
                <IconButton
                  draggable
                  onDragStart={() => handleDragStart(kpi.id)}
                  onDragEnd={handleDragEnd}
                  size="small"
                  sx={{
                    cursor: 'grab',
                    color: 'text.secondary',
                    p: 0.5,
                    '&:hover': {
                      color: 'primary.main',
                      bgcolor: 'transparent',
                    },
                    '&:active': {
                      cursor: 'grabbing',
                    },
                  }}
                >
                  <DragIndicator sx={{ fontSize: 18 }} />
                </IconButton>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  {kpi.label}
                </Typography>
              </Box>

              {/* Divider */}
              <Divider sx={{ borderColor: 'divider' }} />

              {/* Value Area */}
              <Box
                sx={{
                  p: 2,
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {kpi.value}
                </Typography>
              </Box>
            </Paper>
          ))}

          {/* Render all cells (placeholders + preview) */}
          {Array.from({ length: totalCards }, (_, index) => index).map((cardIndex) => {
            const isOccupied = otherKpiCells.has(cardIndex)
            const isInPreview = previewCells.has(cardIndex)
            const isValidDrop = isInPreview && previewCells.size > 0 && draggedKpiId
              ? arePreviewCellsAvailable(previewCells, draggedKpiId)
              : false

            // Calculate grid position
            const col = (cardIndex % colsPerRow) + 1
            const row = Math.floor(cardIndex / colsPerRow) + 1

            // Don't render if occupied and not in preview
            if (isOccupied && !isInPreview) {
              return null
            }

            return (
              <Paper
                key={`cell-${cardIndex}`}
                elevation={0}
                onDragOver={(e) => handleDragOver(e, cardIndex)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, cardIndex)}
                sx={{
                  p: 2.5,
                  minHeight: '200px',
                  border: isInPreview ? '2px dashed' : '1px solid',
                  borderColor: isInPreview
                    ? isValidDrop
                      ? 'primary.main'
                      : 'error.main'
                    : 'divider',
                  bgcolor: isInPreview
                    ? isValidDrop
                      ? 'action.hover'
                      : 'error.light'
                    : 'background.paper',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'text.secondary',
                  opacity: isInPreview ? (isValidDrop ? 0.5 : 0.3) : 0.3,
                  transition: 'all 0.2s ease',
                  gridColumn: {
                    xs: 'span 1',
                    sm: 'span 1',
                    md: `${col} / span 1`,
                  },
                  gridRow: {
                    xs: `span 1`,
                    sm: `span 1`,
                    md: `${row} / span 1`,
                  },
                }}
              >
                {/* Cell content */}
              </Paper>
            )
          })}
        </Box>
      </Container>
    </Box>
  )
}

export default Dashboard
