import { useState } from 'react'
import { Box, Typography, IconButton, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { ChevronLeft, ChevronRight } from '@mui/icons-material'

function Calendar() {
  const [currentDate, setCurrentDate] = useState(new Date())

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1)
  const lastDayOfMonth = new Date(year, month + 1, 0)
  const daysInMonth = lastDayOfMonth.getDate()
  const startingDayOfWeek = firstDayOfMonth.getDay()

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  const isToday = (day: number) => {
    const today = new Date()
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    )
  }

  const isWeekend = (dayIndex: number) => {
    return dayIndex === 0 || dayIndex === 6 // Sunday or Saturday
  }

  const renderCalendarWeeks = () => {
    const weeks: (number | null)[][] = []
    let currentWeek: (number | null)[] = []

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      currentWeek.push(null)
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      currentWeek.push(day)
      
      // If we've filled a week (7 days), start a new week
      if (currentWeek.length === 7) {
        weeks.push(currentWeek)
        currentWeek = []
      }
    }

    // Fill the last week with nulls if needed
    while (currentWeek.length > 0 && currentWeek.length < 7) {
      currentWeek.push(null)
    }
    if (currentWeek.length > 0) {
      weeks.push(currentWeek)
    }

    return weeks
  }

  return (
    <Box sx={{ mt: 2 }}>
      {/* Calendar Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 3,
          px: 1,
        }}
      >
        <IconButton
          onClick={goToPreviousMonth}
          size="small"
          sx={{
            color: 'text.secondary',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <ChevronLeft />
        </IconButton>
        <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
          {monthNames[month]} {year}
        </Typography>
        <IconButton
          onClick={goToNextMonth}
          size="small"
          sx={{
            color: 'text.secondary',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <ChevronRight />
        </IconButton>
      </Box>

      {/* Calendar Table */}
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <Table
          sx={{
            '& .MuiTableCell-root': {
              borderRight: '1px solid',
              borderColor: 'divider',
              p: { xs: 0.75, sm: 1 },
              textAlign: 'center',
              verticalAlign: 'middle',
              position: 'relative',
            },
            '& .MuiTableCell-root:last-child': {
              borderRight: 'none',
            },
          }}
        >
          {/* Day Names Header */}
          <TableHead>
            <TableRow>
              {dayNames.map((day) => (
                <TableCell
                  key={day}
                  sx={{
                    bgcolor: 'action.hover',
                    fontWeight: 600,
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    color: 'text.secondary',
                    py: 1.5,
                    borderBottom: '2px solid',
                    borderColor: 'divider',
                  }}
                >
                  {day}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>

          {/* Calendar Days */}
          <TableBody>
            {renderCalendarWeeks().map((week, weekIndex) => (
              <TableRow key={weekIndex}>
                {week.map((day, dayIndex) => (
                  <TableCell
                    key={`${weekIndex}-${dayIndex}`}
                    sx={{
                      height: { xs: 48, sm: 64, md: 72 },
                      bgcolor: day === null ? 'action.hover' : 'background.paper',
                      color: day === null ? 'text.disabled' : 'text.primary',
                      ...(day !== null && {
                        '&:hover': {
                          bgcolor: 'action.hover',
                          cursor: 'pointer',
                        },
                      }),
                    }}
                  >
                    {day !== null && (
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '100%',
                          height: '100%',
                          position: 'relative',
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: isToday(day) ? 700 : isWeekend(dayIndex) ? 500 : 400,
                            fontSize: { xs: '0.875rem', sm: '1rem' },
                            color: isToday(day)
                              ? 'primary.main'
                              : isWeekend(dayIndex)
                              ? 'text.secondary'
                              : 'text.primary',
                          }}
                        >
                          {day}
                        </Typography>
                        {isToday(day) && (
                          <Box
                            sx={{
                              position: 'absolute',
                              bottom: 4,
                              left: '50%',
                              transform: 'translateX(-50%)',
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              bgcolor: 'primary.main',
                            }}
                          />
                        )}
                      </Box>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

export default Calendar
