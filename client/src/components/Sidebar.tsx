import { useState } from 'react'
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  IconButton,
  useTheme,
  useMediaQuery,
} from '@mui/material'
import {
  Dashboard as DashboardIcon,
  Assignment,
  Schedule,
  Build,
  Task,
  Settings,
  Logout,
  Menu as MenuIcon,
  Close as CloseIcon,
  LocationOn,
  Person,
  ChevronLeft,
  ChevronRight,
} from '@mui/icons-material'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_id: number
}

interface SidebarProps {
  user: User
  currentPath?: string
  onLogout?: () => void
  onNavigate?: (path: string) => void
  onCollapseChange?: (collapsed: boolean) => void
}

const drawerWidth = 280
const drawerWidthCollapsed = 72

const navigationItems = [
  { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  { path: '/site-manager', label: 'Site Manager', icon: <LocationOn /> },
  { path: '/user-management', label: 'User Management', icon: <Person /> },
  { path: '/work-orders', label: 'Work Orders', icon: <Assignment /> },
  { path: '/schedule', label: 'Maintenance Schedule', icon: <Schedule /> },
  { path: '/equipment', label: 'Equipment', icon: <Build /> },
  { path: '/tasks', label: 'Tasks', icon: <Task /> },
  { path: '/settings', label: 'Settings', icon: <Settings /> },
]

function Sidebar({ user, currentPath = '/dashboard', onLogout, onNavigate, onCollapseChange }: SidebarProps) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const isDark = theme.palette.mode === 'dark'
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed')
    return saved === 'true'
  })

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen)
  }

  const handleCollapseToggle = () => {
    const newCollapsed = !collapsed
    setCollapsed(newCollapsed)
    localStorage.setItem('sidebarCollapsed', String(newCollapsed))
    // Dispatch custom event for Footer to listen to
    window.dispatchEvent(new Event('sidebarCollapseChange'))
    if (onCollapseChange) {
      onCollapseChange(newCollapsed)
    }
  }

  const handleNavigation = (path: string) => {
    if (onNavigate) {
      onNavigate(path)
    }
    if (isMobile) {
      setMobileOpen(false)
    }
  }

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* Header with Logo/App Name - Logo is now the collapse button */}
      <Box
        sx={{
          p: collapsed ? 2 : 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: collapsed ? 0 : 2,
          borderBottom: '1px solid',
          borderColor: 'rgba(120, 140, 160, 0.2)',
          bgcolor: 'rgba(15, 18, 28, 0.95)',
          position: 'relative',
        }}
      >
        {!isMobile && (
          <Box
            onClick={handleCollapseToggle}
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: theme.palette.primary.main,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isDark ? '#050810' : '#ffffff',
              fontWeight: 900,
              fontSize: '1.25rem',
              boxShadow: `0 0 8px ${theme.palette.primary.main}40`,
              flexShrink: 0,
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              position: 'relative',
              margin: collapsed ? '0 auto' : 0,
              '&:hover': {
                boxShadow: `0 0 12px ${theme.palette.primary.main}60`,
                transform: 'scale(1.05)',
              },
              '& .logo-text': {
                position: 'absolute',
                transition: 'opacity 0.3s ease, transform 0.3s ease',
                opacity: 1,
                transform: 'scale(1)',
              },
              '& .logo-arrow': {
                position: 'absolute',
                transition: 'opacity 0.3s ease, transform 0.3s ease',
                opacity: 0,
                transform: 'scale(0.8)',
              },
              '&:hover .logo-text': {
                opacity: 0,
                transform: 'scale(0.8)',
              },
              '&:hover .logo-arrow': {
                opacity: 1,
                transform: 'scale(1)',
              },
            }}
          >
            <Box className="logo-text" sx={{ fontSize: '1.25rem', fontWeight: 900 }}>
              U
            </Box>
            {collapsed ? (
              <ChevronRight className="logo-arrow" sx={{ fontSize: '1.5rem', fontWeight: 900 }} />
            ) : (
              <ChevronLeft className="logo-arrow" sx={{ fontSize: '1.5rem', fontWeight: 900 }} />
            )}
          </Box>
        )}
        {isMobile && (
          <>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: theme.palette.primary.main,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#050810' : '#ffffff',
                fontWeight: 900,
                fontSize: '1.25rem',
                boxShadow: `0 0 8px ${theme.palette.primary.main}40`,
                flexShrink: 0,
              }}
            >
              U
            </Box>
            <IconButton
              onClick={handleDrawerToggle}
              sx={{ 
                ml: 'auto', 
                color: isDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
                '&:hover': {
                  bgcolor: `${theme.palette.primary.main}1A`,
                  color: theme.palette.primary.main,
                },
              }}
            >
              <CloseIcon />
            </IconButton>
          </>
        )}
        {!isMobile && (
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 700, 
              color: 'rgba(255, 255, 255, 0.95)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              opacity: collapsed ? 0 : 1,
              maxWidth: collapsed ? 0 : '100%',
              width: collapsed ? 0 : 'auto',
              transition: 'opacity 0.3s ease, max-width 0.3s ease, width 0.3s ease, margin 0.3s ease',
              marginLeft: collapsed ? 0 : 1,
            }}
          >
            Upkeep
          </Typography>
        )}
      </Box>

      {/* User Info */}
      <Box
        sx={{
          p: collapsed ? 1.5 : 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: collapsed ? 0 : 2,
          borderBottom: '1px solid',
          borderColor: 'rgba(120, 140, 160, 0.15)',
          bgcolor: 'rgba(15, 18, 28, 0.5)',
        }}
      >
        <Avatar
          sx={{
                bgcolor: theme.palette.primary.main,
                color: isDark ? '#050810' : '#ffffff',
                width: collapsed ? 36 : 40,
                height: collapsed ? 36 : 40,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {user.firstName[0]}
              {user.lastName[0]}
            </Avatar>
        <Box 
          sx={{ 
            flex: 1, 
            minWidth: 0,
            opacity: collapsed ? 0 : 1,
            maxWidth: collapsed ? 0 : '100%',
            overflow: 'hidden',
            transition: 'opacity 0.3s ease, max-width 0.3s ease',
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600, color: 'rgba(255, 255, 255, 0.95)' }} noWrap>
            {user.firstName} {user.lastName}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.6)' }} noWrap>
            {user.email}
          </Typography>
        </Box>
      </Box>

      {/* Navigation Items */}
      <List sx={{ flex: 1, pt: 1, bgcolor: 'rgba(5, 8, 16, 0.8)' }}>
        {navigationItems.map((item) => {
          const isActive = currentPath === item.path
          return (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                onClick={() => handleNavigation(item.path)}
                selected={isActive}
                sx={{
                  mx: collapsed ? 0.5 : 1,
                  mb: 0.5,
                  borderRadius: 2,
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  color: 'rgba(255, 255, 255, 0.7)',
                  '&:hover': {
                    bgcolor: `${theme.palette.primary.main}1A`,
                    color: 'rgba(255, 255, 255, 0.9)',
                    '& .MuiListItemIcon-root': {
                      color: 'rgba(255, 255, 255, 0.9)',
                    },
                  },
                  '&.Mui-selected': {
                    bgcolor: theme.palette.primary.main,
                    color: '#ffffff',
                    '&:hover': {
                      bgcolor: isDark ? '#ffa726' : theme.palette.primary.dark,
                    },
                    '& .MuiListItemIcon-root': {
                      color: '#ffffff',
                    },
                  },
                }}
                title={collapsed ? item.label : undefined}
              >
                <ListItemIcon
                  sx={{
                    color: isActive 
                      ? (collapsed 
                          ? 'rgba(255, 255, 255, 0.9)' 
                          : '#ffffff')
                      : 'rgba(255, 255, 255, 0.6)',
                    minWidth: collapsed ? 0 : 40,
                    justifyContent: 'center',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.9375rem',
                    fontWeight: isActive ? 700 : 400,
                  }}
                  sx={{
                    opacity: collapsed ? 0 : 1,
                    maxWidth: collapsed ? 0 : '100%',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                    transition: 'opacity 0.3s ease, max-width 0.3s ease, margin 0.3s ease',
                    marginLeft: collapsed ? 0 : 1,
                    marginRight: collapsed ? 0 : 1,
                  }}
                />
              </ListItemButton>
            </ListItem>
          )
        })}
      </List>

      {/* Logout */}
      <Box sx={{ p: 1, borderTop: '1px solid', borderColor: 'rgba(120, 140, 160, 0.15)', bgcolor: 'rgba(15, 18, 28, 0.5)' }}>
        <ListItemButton
          onClick={onLogout}
          sx={{
            mx: collapsed ? 0.5 : 1,
            borderRadius: 2,
            justifyContent: collapsed ? 'center' : 'flex-start',
            color: 'rgba(255, 255, 255, 0.7)',
            '&:hover': {
              bgcolor: 'rgba(211, 47, 47, 0.2)',
              color: '#ef5350',
              '& .MuiListItemIcon-root': {
                color: '#ef5350',
              },
            },
          }}
          title={collapsed ? 'Logout' : undefined}
        >
          <ListItemIcon sx={{ color: 'rgba(255, 255, 255, 0.6)', minWidth: collapsed ? 0 : 40, justifyContent: 'center' }}>
            <Logout />
          </ListItemIcon>
          <ListItemText
            primary="Logout"
            primaryTypographyProps={{
              fontSize: '0.9375rem',
              fontWeight: 500,
            }}
            sx={{
              opacity: collapsed ? 0 : 1,
              maxWidth: collapsed ? 0 : '100%',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              transition: 'opacity 0.3s ease, max-width 0.3s ease, margin 0.3s ease',
              marginLeft: collapsed ? 0 : 1,
              marginRight: collapsed ? 0 : 1,
            }}
          />
        </ListItemButton>
      </Box>
    </Box>
  )

  if (isMobile) {
    return (
      <>
        <IconButton
          onClick={handleDrawerToggle}
          sx={{
            position: 'fixed',
            top: 16,
            left: 16,
            zIndex: theme.zIndex.drawer + 1,
            bgcolor: isDark ? 'rgba(15, 18, 28, 0.95)' : 'rgba(255, 255, 255, 0.95)',
            color: isDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)',
            border: '1px solid rgba(120, 140, 160, 0.25)',
            '&:hover': {
              bgcolor: `${theme.palette.primary.main}1A`,
              borderColor: 'rgba(120, 140, 160, 0.3)',
              color: theme.palette.primary.main,
            },
          }}
        >
          <MenuIcon />
        </IconButton>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile
          }}
          sx={{
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              bgcolor: 'rgba(5, 8, 16, 0.95)',
              borderRight: '1px solid',
              borderColor: 'rgba(120, 140, 160, 0.2)',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </>
    )
  }

  const currentDrawerWidth = collapsed ? drawerWidthCollapsed : drawerWidth

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: currentDrawerWidth,
        flexShrink: 0,
        transition: 'width 0.3s ease',
        '& .MuiDrawer-paper': {
          width: currentDrawerWidth,
          boxSizing: 'border-box',
          borderRight: '1px solid',
          borderColor: 'rgba(120, 140, 160, 0.2)',
          bgcolor: 'rgba(5, 8, 16, 0.95)',
          transition: 'width 0.3s ease',
          overflowX: 'hidden',
        },
      }}
    >
      {drawerContent}
    </Drawer>
  )
}

export default Sidebar


