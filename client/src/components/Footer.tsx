import { Box, IconButton, useTheme, useMediaQuery } from '@mui/material'
import { Brightness4, Brightness7 } from '@mui/icons-material'
import { useTheme as useThemeContext } from '../contexts/ThemeContext'
import { ReactNode } from 'react'

interface FooterProps {
  children?: ReactNode
}

function Footer({ children }: FooterProps) {
  const { mode, toggleTheme } = useThemeContext()
  const theme = useTheme()
  useMediaQuery(theme.breakpoints.down('md')) // Used for responsive behavior
  const drawerWidth = 280

  return (
    <Box
      component="footer"
      sx={{
        position: 'fixed',
        bottom: 0,
        left: { xs: 0, md: `${drawerWidth}px` },
        right: 0,
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
        py: 1.5,
        px: 2,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 1000,
        gap: 2,
      }}
    >
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {children}
      </Box>
      <IconButton
        onClick={toggleTheme}
        sx={{
          color: 'text.secondary',
          '&:hover': {
            bgcolor: 'action.hover',
          },
        }}
        aria-label="Toggle theme"
      >
        {mode === 'light' ? <Brightness4 /> : <Brightness7 />}
      </IconButton>
    </Box>
  )
}

export default Footer

