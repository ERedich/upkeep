import { useState, useEffect } from 'react'
import { Box, Typography } from '@mui/material'
import { AccessTime } from '@mui/icons-material'
import dayjs from 'dayjs'
import { formatTime24h, formatFullDate } from '../utils/dateUtils'

function Clock() {
  const [time, setTime] = useState(dayjs())

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(dayjs())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: { xs: 'flex-start', sm: 'flex-end' },
        gap: 0.5,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <AccessTime sx={{ fontSize: 20, color: 'text.secondary' }} />
        <Typography
          variant="h5"
          sx={{
            fontWeight: 600,
            fontFamily: 'monospace',
            fontSize: { xs: '1.25rem', sm: '1.5rem' },
          }}
        >
          {formatTime24h(time)}
        </Typography>
      </Box>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
      >
        {formatFullDate(time)}
      </Typography>
    </Box>
  )
}

export default Clock

