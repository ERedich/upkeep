import { useState, useEffect } from 'react'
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
  Popover,
  Paper,
  Collapse,
} from '@mui/material'
import { keyframes } from '@mui/system'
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
  AccountBalance,
  Storage,
  ExpandMore,
  ExpandLess,
} from '@mui/icons-material'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_id?: number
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

// Animation keyframes for submenu items
const slideDown = keyframes`
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`

interface NavigationItem {
  path?: string
  label: string
  icon: React.ReactNode
  children?: NavigationItem[]
}

const navigationItems: NavigationItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  {
    label: 'Basic Data',
    icon: <Storage />,
    children: [
      { path: '/site-manager', label: 'Site Manager', icon: <LocationOn /> },
      { path: '/user-management', label: 'User Management', icon: <Person /> },
      { path: '/cost-center-manager', label: 'Cost Center Manager', icon: <AccountBalance /> },
    ],
  },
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
  
  // Auto-expand submenu if current path is in a submenu
  const getActiveSubmenu = (): string | null => {
    for (const item of navigationItems) {
      if (item.children) {
        const hasActiveChild = item.children.some(child => child.path === currentPath)
        if (hasActiveChild) {
          return item.label
        }
      }
    }
    return null
  }
  
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(() => {
    const activeSubmenu = getActiveSubmenu()
    return activeSubmenu
  })
  
  // Popover state for collapsed sidebar
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null)
  const [popoverItem, setPopoverItem] = useState<NavigationItem | null>(null)
  
  // Update openSubmenu when currentPath changes
  useEffect(() => {
    const activeSubmenu = getActiveSubmenu()
    if (activeSubmenu) {
      setOpenSubmenu(activeSubmenu)
    }
  }, [currentPath])
  
  const handlePopoverOpen = (event: React.MouseEvent<HTMLElement>, item: NavigationItem) => {
    if (collapsed && item.children) {
      setPopoverAnchor(event.currentTarget)
      setPopoverItem(item)
    }
  }
  
  const handlePopoverClose = () => {
    // Small delay to allow moving mouse to popover
    setTimeout(() => {
      const popoverElement = document.querySelector('.submenu-popover')
      const anchorElement = popoverAnchor
      
      if (!popoverElement?.matches(':hover') && !anchorElement?.matches(':hover')) {
        setPopoverAnchor(null)
        setPopoverItem(null)
      }
    }, 150)
  }
  
  const openPopover = Boolean(popoverAnchor)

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

  const handleSubmenuToggle = (label: string) => {
    setOpenSubmenu(openSubmenu === label ? null : label)
  }

  const isPathInSubmenu = (item: NavigationItem, path: string): boolean => {
    if (item.path === path) return true
    if (item.children) {
      return item.children.some(child => child.path === path)
    }
    return false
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
                bgcolor: 'transparent',
                color: 'rgba(255, 255, 255, 0.95)',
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
        {navigationItems.map((item, index) => {
          const hasChildren = item.children && item.children.length > 0
          const isSubmenuOpen = openSubmenu === item.label
          const isActive = item.path ? currentPath === item.path : (hasChildren && item.children?.some(child => child.path === currentPath))
          const isParentActive = hasChildren && item.children?.some(child => child.path === currentPath)

          if (hasChildren) {
            return (
              <Box key={item.label}>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => {
                      if (collapsed) {
                        // In collapsed mode, show popover on click
                        return
                      }
                      handleSubmenuToggle(item.label)
                    }}
                    onMouseEnter={(e) => collapsed && handlePopoverOpen(e, item)}
                    onMouseLeave={handlePopoverClose}
                    selected={isParentActive}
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
                        bgcolor: isParentActive ? theme.palette.primary.main : 'transparent',
                        color: isParentActive ? '#ffffff' : 'rgba(255, 255, 255, 0.7)',
                        '&:hover': {
                          bgcolor: isParentActive ? (isDark ? '#ffa726' : theme.palette.primary.dark) : `${theme.palette.primary.main}1A`,
                        },
                        '& .MuiListItemIcon-root': {
                          color: isParentActive ? '#ffffff' : 'rgba(255, 255, 255, 0.6)',
                        },
                      },
                    }}
                    title={collapsed ? item.label : undefined}
                  >
                    <ListItemIcon
                      sx={{
                        color: isParentActive 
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
                        fontWeight: isParentActive ? 700 : 400,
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
                    {!collapsed && (
                      <Box
                        sx={{
                          opacity: collapsed ? 0 : 1,
                          transition: 'opacity 0.3s ease, transform 0.3s ease',
                          transform: isSubmenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        }}
                      >
                        {isSubmenuOpen ? <ExpandLess /> : <ExpandMore />}
                      </Box>
                    )}
                  </ListItemButton>
                </ListItem>
                <Collapse
                  in={!collapsed && isSubmenuOpen}
                  timeout={300}
                  sx={{
                    overflow: 'hidden',
                  }}
                >
                  {item.children && (
                    <List
                      sx={{
                        pl: 3,
                        pb: 0.5,
                        animation: `${fadeIn} 0.3s ease-out`,
                      }}
                    >
                      {item.children.map((child, childIndex) => {
                        const isChildActive = currentPath === child.path
                        return (
                          <ListItem
                            key={child.path}
                            disablePadding
                            sx={{
                              animation: `${slideDown} 0.3s ease-out ${childIndex * 0.05}s both`,
                            }}
                          >
                            <ListItemButton
                              onClick={() => handleNavigation(child.path!)}
                              selected={isChildActive}
                              sx={{
                                mx: 0.5,
                                mb: 0.5,
                                borderRadius: 2,
                                pl: 3,
                                color: 'rgba(255, 255, 255, 0.6)',
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                  bgcolor: `${theme.palette.primary.main}1A`,
                                  color: 'rgba(255, 255, 255, 0.9)',
                                  transform: 'translateX(4px)',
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
                            >
                              <ListItemIcon
                                sx={{
                                  color: isChildActive ? '#ffffff' : 'rgba(255, 255, 255, 0.5)',
                                  minWidth: 32,
                                  justifyContent: 'center',
                                  transition: 'color 0.2s ease, transform 0.2s ease',
                                  '&:hover': {
                                    transform: 'scale(1.1)',
                                  },
                                }}
                              >
                                {child.icon}
                              </ListItemIcon>
                              <ListItemText
                                primary={child.label}
                                primaryTypographyProps={{
                                  fontSize: '0.875rem',
                                  fontWeight: isChildActive ? 600 : 400,
                                }}
                              />
                            </ListItemButton>
                          </ListItem>
                        )
                      })}
                    </List>
                  )}
                </Collapse>
              </Box>
            )
          }

          // Regular menu item without children
          return (
            <ListItem key={item.path || index} disablePadding>
              <ListItemButton
                onClick={() => item.path && handleNavigation(item.path)}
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

      {/* Popover for collapsed submenu */}
      <Popover
        open={openPopover && collapsed}
        anchorEl={popoverAnchor}
        onClose={handlePopoverClose}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        disableRestoreFocus
        sx={{
          pointerEvents: 'none',
          '& .MuiPopover-paper': {
            pointerEvents: 'auto',
          },
        }}
        className="submenu-popover"
        onMouseEnter={() => {
          // Keep popover open when hovering over it
        }}
        onMouseLeave={() => {
          setPopoverAnchor(null)
          setPopoverItem(null)
        }}
      >
        <Paper
          sx={{
            bgcolor: 'rgba(5, 8, 16, 0.95)',
            border: '1px solid',
            borderColor: 'rgba(120, 140, 160, 0.2)',
            borderRadius: 2,
            minWidth: 200,
            py: 0.5,
          }}
        >
          {popoverItem?.children?.map((child) => {
            const isChildActive = currentPath === child.path
            return (
              <ListItemButton
                key={child.path}
                onClick={() => {
                  handleNavigation(child.path!)
                  handlePopoverClose()
                }}
                selected={isChildActive}
                sx={{
                  mx: 0.5,
                  mb: 0.5,
                  borderRadius: 2,
                  pl: 2,
                  pr: 2,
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
              >
                <ListItemIcon
                  sx={{
                    color: isChildActive ? '#ffffff' : 'rgba(255, 255, 255, 0.6)',
                    minWidth: 36,
                    justifyContent: 'center',
                  }}
                >
                  {child.icon}
                </ListItemIcon>
                <ListItemText
                  primary={child.label}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: isChildActive ? 600 : 400,
                  }}
                />
              </ListItemButton>
            )
          })}
        </Paper>
      </Popover>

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


