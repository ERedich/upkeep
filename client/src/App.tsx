import { useState, useEffect, ReactNode, useRef, useCallback } from 'react'
import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material'
import Dashboard from './components/Dashboard'
import SiteManager from './pages/SiteManager'
import UserManagement from './pages/UserManagement'
import CostCenterManager from './pages/CostCenterManager'
import Footer from './components/Footer'
import Sidebar from './components/Sidebar'
import UpkeepLogo from './components/UpkeepLogo'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_id?: number
  site_ids?: number[]
  sites?: Array<{ id: number; key: string; name: string; color: string }>
}

function App() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [currentPath, setCurrentPath] = useState('/dashboard')
  const [footerButtons, setFooterButtons] = useState<ReactNode>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed')
    return saved === 'true'
  })
  const [sessionWarningOpen, setSessionWarningOpen] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null)
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null)
  const lastActivityRef = useRef<number>(Date.now())

  // Check if user is already logged in
  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (e) {
        localStorage.removeItem('user')
      }
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const response = await fetch('http://localhost:4000/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed')
      }

      // Store user data
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user))
        setUser(data.user)
      }

      // Store token if provided
      if (data.token) {
        localStorage.setItem('token', data.token)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    setLogoutConfirmOpen(true)
  }

  const performLogout = useCallback(() => {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    setUser(null)
    setFooterButtons(null) // Clear footer buttons on logout
    setSessionWarningOpen(false)
    setLogoutConfirmOpen(false)
    // Clear timers
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current)
      inactivityTimerRef.current = null
    }
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current)
      warningTimerRef.current = null
    }
  }, [])

  const resetInactivityTimer = useCallback(() => {
    lastActivityRef.current = Date.now()
    setSessionWarningOpen(false)

    // Clear existing timers
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current)
    }
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current)
    }

      // Set new warning timer (5 minutes)
      inactivityTimerRef.current = setTimeout(() => {
        setSessionWarningOpen(true)
        
        // Set logout timer (60 seconds after warning)
        warningTimerRef.current = setTimeout(() => {
          performLogout()
        }, 60000) // 60 seconds after warning
      }, 300000) // 5 minutes (300 seconds) of inactivity
  }, [performLogout])

  // Set up activity tracking when user is logged in
  useEffect(() => {
    if (!user) {
      // Clear timers if user logs out
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current)
        inactivityTimerRef.current = null
      }
      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current)
        warningTimerRef.current = null
      }
      setSessionWarningOpen(false)
      return
    }

    // Initialize timer
    resetInactivityTimer()

    // Activity event handlers
    const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click']
    
    const handleActivity = () => {
      resetInactivityTimer()
    }

    // Add event listeners
    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true })
    })

    // Cleanup
    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity)
      })
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current)
      }
      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current)
      }
    }
  }, [user, resetInactivityTimer])

  const handleNavigate = (path: string) => {
    setCurrentPath(path)
  }

  const renderContent = () => {
    switch (currentPath) {
      case '/dashboard':
        return <Dashboard user={user} onLogout={handleLogout} />
      case '/site-manager':
        return <SiteManager onFooterButtons={setFooterButtons} />
      case '/user-management':
        return <UserManagement onFooterButtons={setFooterButtons} />
      case '/cost-center-manager':
        return <CostCenterManager onFooterButtons={setFooterButtons} />
      default:
        return <Dashboard user={user} onLogout={handleLogout} />
    }
  }

  // Show app if user is logged in
  if (user) {
    const sidebarWidth = sidebarCollapsed ? 72 : 280
    return (
      <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default', overflow: 'hidden' }}>
        <Sidebar 
          user={user} 
          currentPath={currentPath} 
          onLogout={handleLogout} 
          onNavigate={handleNavigate}
          onCollapseChange={setSidebarCollapsed}
        />
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: { md: `calc(100% - ${sidebarWidth}px)` },
            height: '100vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            transition: 'width 0.3s ease',
          }}
        >
          {renderContent()}
          <Footer>{footerButtons}</Footer>
        </Box>

        {/* Session Timeout Warning Toast */}
        <Snackbar
          open={sessionWarningOpen}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            severity="warning"
            onClose={() => {
              setSessionWarningOpen(false)
              resetInactivityTimer()
            }}
            sx={{
              minWidth: '300px',
              bgcolor: 'rgba(237, 108, 2, 0.12)',
              color: '#ffb74d',
              border: '1px solid rgba(237, 108, 2, 0.25)',
              '& .MuiAlert-icon': {
                color: '#ffb74d',
              },
            }}
          >
            Your session will be stopped in 60 seconds if you stay inactive.
          </Alert>
        </Snackbar>

        {/* Logout Confirmation Dialog */}
        <Dialog
          open={logoutConfirmOpen}
          onClose={() => setLogoutConfirmOpen(false)}
          PaperProps={{
            sx: {
              borderRadius: 2,
              minWidth: 400,
            },
          }}
        >
          <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>
            Confirm Logout
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              Are you sure you want to logout? You will need to sign in again to access the system.
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ p: 2, pt: 1, gap: 1 }}>
            <Button
              onClick={() => setLogoutConfirmOpen(false)}
              variant="outlined"
              sx={{
                borderRadius: 2,
                textTransform: 'none',
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={performLogout}
              variant="contained"
              color="error"
              sx={{
                borderRadius: 2,
                textTransform: 'none',
              }}
            >
              Logout
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    )
  }

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        // Dominant dark theme background - industrial CMMS style
        bgcolor: '#050810',
        // Wire mesh pattern - industrial texture
        backgroundImage: `
          linear-gradient(rgba(255, 152, 0, 0.08) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 152, 0, 0.08) 1px, transparent 1px),
          linear-gradient(rgba(150, 150, 150, 0.06) 1px, transparent 1px),
          linear-gradient(90deg, rgba(150, 150, 150, 0.06) 1px, transparent 1px),
          linear-gradient(rgba(100, 100, 100, 0.04) 0.5px, transparent 0.5px),
          linear-gradient(90deg, rgba(100, 100, 100, 0.04) 0.5px, transparent 0.5px)
        `,
        backgroundSize: '80px 80px, 80px 80px, 40px 40px, 40px 40px, 20px 20px, 20px 20px',
        backgroundPosition: '0 0, 0 0, 0 0, 0 0, 0 0, 0 0',
        px: 2,
        py: 4,
        overflow: 'auto',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
            radial-gradient(circle at 20% 30%, rgba(255, 152, 0, 0.03) 0%, transparent 40%),
            radial-gradient(circle at 80% 70%, rgba(255, 152, 0, 0.02) 0%, transparent 40%),
            radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0.3) 0%, transparent 70%)
          `,
          pointerEvents: 'none',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(180deg, rgba(5, 8, 16, 0.6) 0%, rgba(5, 8, 16, 0.85) 100%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container
        maxWidth={false}
        sx={{
          maxWidth: { xs: '100%', sm: 520 },
          px: { xs: 2, sm: 3 },
          position: 'relative',
          zIndex: 1,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 5, md: 6 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            // Industrial dark glassmorphism effect - CMMS style
            bgcolor: 'rgba(15, 18, 28, 0.92)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(120, 140, 160, 0.2)',
            borderRadius: 2,
            boxShadow: `
              0 12px 40px rgba(0, 0, 0, 0.6),
              0 0 0 1px rgba(120, 140, 160, 0.1),
              inset 0 1px 0 rgba(255, 255, 255, 0.05)
            `,
            position: 'relative',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '2px',
              background: 'linear-gradient(90deg, transparent, rgba(120, 140, 160, 0.3), transparent)',
              borderRadius: '2px 2px 0 0',
            },
          }}
        >
          <Box sx={{ mb: 1, mt: 1 }}>
            <UpkeepLogo variant="h2" />
          </Box>

          <Typography
            variant="body1"
            sx={{
              color: 'rgba(255, 255, 255, 0.65)',
              textAlign: 'center',
              maxWidth: 400,
              fontSize: '0.9rem',
              letterSpacing: '0.03em',
              fontWeight: 400,
              textTransform: 'uppercase',
            }}
          >
            Sign in to access your maintenance dashboard
          </Typography>

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
              mt: 2,
            }}
          >
            {error && (
              <Alert
                severity="error"
                onClose={() => setError(null)}
                sx={{
                  bgcolor: 'rgba(211, 47, 47, 0.12)',
                  color: '#ff6b6b',
                  border: '1px solid rgba(211, 47, 47, 0.25)',
                  borderRadius: 1.5,
                  '& .MuiAlert-icon': {
                    color: '#ff5252',
                  },
                  '& .MuiAlert-message': {
                    fontSize: '0.875rem',
                  },
                }}
              >
                {error}
              </Alert>
            )}

            <TextField
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              fullWidth
              autoComplete="username"
              disabled={loading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 1.5,
                  bgcolor: 'rgba(0, 0, 0, 0.3)',
                  color: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  transition: 'all 0.2s ease',
                  '& fieldset': {
                    border: 'none',
                  },
                  '&:hover': {
                    bgcolor: 'rgba(0, 0, 0, 0.4)',
                    borderColor: 'rgba(120, 140, 160, 0.3)',
                  },
                  '&.Mui-focused': {
                    bgcolor: 'rgba(0, 0, 0, 0.5)',
                    borderColor: '#ff9800',
                    borderWidth: '1.5px',
                    boxShadow: '0 0 0 3px rgba(120, 140, 160, 0.15)',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'rgba(255, 255, 255, 0.55)',
                  fontSize: '0.875rem',
                  '&.Mui-focused': {
                    color: '#ff9800',
                  },
                },
                '& .MuiInputBase-input': {
                  color: 'rgba(255, 255, 255, 0.95)',
                  '&::placeholder': {
                    color: 'rgba(255, 255, 255, 0.4)',
                    opacity: 1,
                  },
                },
              }}
            />

            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              autoComplete="current-password"
              disabled={loading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 1.5,
                  bgcolor: 'rgba(0, 0, 0, 0.3)',
                  color: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  transition: 'all 0.2s ease',
                  '& fieldset': {
                    border: 'none',
                  },
                  '&:hover': {
                    bgcolor: 'rgba(0, 0, 0, 0.4)',
                    borderColor: 'rgba(120, 140, 160, 0.3)',
                  },
                  '&.Mui-focused': {
                    bgcolor: 'rgba(0, 0, 0, 0.5)',
                    borderColor: '#ff9800',
                    borderWidth: '1.5px',
                    boxShadow: '0 0 0 3px rgba(120, 140, 160, 0.15)',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'rgba(255, 255, 255, 0.55)',
                  fontSize: '0.875rem',
                  '&.Mui-focused': {
                    color: '#ff9800',
                  },
                },
                '& .MuiInputBase-input': {
                  color: 'rgba(255, 255, 255, 0.95)',
                  '&::placeholder': {
                    color: 'rgba(255, 255, 255, 0.4)',
                    opacity: 1,
                  },
                },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={loading || !username || !password}
              sx={{
                py: 1.75,
                borderRadius: 1.5,
                textTransform: 'uppercase',
                fontSize: '0.875rem',
                fontWeight: 700,
                letterSpacing: '0.1em',
                bgcolor: '#ff9800',
                color: '#050810',
                boxShadow: '0 4px 16px rgba(255, 152, 0, 0.35), 0 0 0 1px rgba(255, 152, 0, 0.2)',
                border: '1px solid rgba(120, 140, 160, 0.25)',
                '&:hover': {
                  bgcolor: '#ffa726',
                  boxShadow: '0 6px 24px rgba(255, 152, 0, 0.5), 0 0 0 1px rgba(120, 140, 160, 0.25)',
                  transform: 'translateY(-1px)',
                },
                '&:active': {
                  transform: 'translateY(0)',
                  boxShadow: '0 2px 8px rgba(255, 152, 0, 0.4)',
                },
                '&:disabled': {
                  bgcolor: 'rgba(255, 152, 0, 0.2)',
                  color: 'rgba(255, 255, 255, 0.4)',
                  borderColor: 'rgba(120, 140, 160, 0.15)',
                  boxShadow: 'none',
                },
                transition: 'all 0.2s ease-in-out',
              }}
            >
              {loading ? <CircularProgress size={22} sx={{ color: '#050810' }} /> : 'Sign In'}
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  )
}

export default App
