import { Box, Typography, keyframes } from '@mui/material'

const glowAnimation = keyframes`
  0%, 100% {
    text-shadow: 
      0 0 4px rgba(255, 152, 0, 0.6),
      0 0 8px rgba(255, 152, 0, 0.4);
  }
  50% {
    text-shadow: 
      0 0 6px rgba(255, 152, 0, 0.8),
      0 0 12px rgba(255, 152, 0, 0.5);
  }
`

interface UpkeepLogoProps {
  variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  fontSize?: string | number
}

function UpkeepLogo({ variant = 'h3', fontSize }: UpkeepLogoProps) {
  return (
    <Typography
      variant={variant}
      component="div"
      sx={{
        fontFamily: "'Inter', 'Roboto', 'Helvetica', 'Arial', sans-serif",
        fontWeight: 800,
        fontSize: fontSize || { xs: '2.75rem', sm: '3.5rem', md: '4rem' },
        letterSpacing: '0.08em',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0.5,
      }}
    >
      <Box
        component="span"
        sx={{
          color: '#ff9800', // Bright orange
          animation: `${glowAnimation} 3s ease-in-out infinite`,
          display: 'inline-block',
        }}
      >
        U
      </Box>
      <Box
        component="span"
        sx={{
          color: '#ff9800', // Bright orange
          animation: `${glowAnimation} 3s ease-in-out infinite`,
          display: 'inline-block',
        }}
      >
        p
      </Box>
      <Box
        component="span"
        sx={{
          color: 'rgba(255, 255, 255, 0.95)',
          display: 'inline-block',
        }}
      >
        keep
      </Box>
    </Typography>
  )
}

export default UpkeepLogo

