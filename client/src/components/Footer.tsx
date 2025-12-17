import { Box, IconButton, useTheme, useMediaQuery } from '@mui/material'
import { Brightness4, Brightness7 } from '@mui/icons-material'
import { useTheme as useThemeContext } from '../contexts/ThemeContext'
import { ReactNode, useState, useEffect } from 'react'

interface FooterProps {
  children?: ReactNode
}

function Footer({ children }: FooterProps) {
  const { mode, toggleTheme } = useThemeContext()
  const theme = useTheme()
  useMediaQuery(theme.breakpoints.down('md')) // Used for responsive behavior
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true'
  })
  const drawerWidth = sidebarCollapsed ? 72 : 280

  // Listen for storage changes to update footer position
  useEffect(() => {
    const handleStorageChange = () => {
      setSidebarCollapsed(localStorage.getItem('sidebarCollapsed') === 'true')
    }
    window.addEventListener('storage', handleStorageChange)
    // Also listen for custom event from sidebar
    window.addEventListener('sidebarCollapseChange', handleStorageChange)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('sidebarCollapseChange', handleStorageChange)
    }
  }, [])

  return (
    <Box
      component="footer"
      sx={{
        position: 'fixed',
        bottom: 0,
        left: { xs: 0, md: `${drawerWidth}px` },
        right: 0,
        transition: 'left 0.3s ease',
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
            bgcolor: `${theme.palette.primary.main}1A`,
            color: theme.palette.primary.main,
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

