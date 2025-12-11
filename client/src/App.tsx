import { useState, useEffect } from 'react'
import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material'
import { LockOutlined } from '@mui/icons-material'
import Dashboard from './components/Dashboard'
import SiteManager from './pages/SiteManager'
import UserManagement from './pages/UserManagement'
import Footer from './components/Footer'
import Sidebar from './components/Sidebar'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_id: number
}

function App() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [currentPath, setCurrentPath] = useState('/dashboard')
  const [footerButtons, setFooterButtons] = useState<ReactNode>(null)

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
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    setUser(null)
    setFooterButtons(null) // Clear footer buttons on logout
  }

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
      default:
        return <Dashboard user={user} onLogout={handleLogout} />
    }
  }

  // Show app if user is logged in
  if (user) {

    return (
      <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default', overflow: 'hidden' }}>
        <Sidebar user={user} currentPath={currentPath} onLogout={handleLogout} onNavigate={handleNavigate} />
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: { md: 'calc(100% - 280px)' },
            height: '100vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {renderContent()}
          <Footer>{footerButtons}</Footer>
        </Box>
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
        bgcolor: 'background.default',
        px: 2,
        py: 4,
        overflow: 'auto',
      }}
    >
      <Container maxWidth={false} sx={{ maxWidth: { xs: '100%', sm: 500 }, px: { xs: 2, sm: 3 } }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 4, md: 5 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 3,
          }}
        >
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 2,
              bgcolor: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              mb: 1,
            }}
          >
            <LockOutlined sx={{ fontSize: 32 }} />
          </Box>

          <Typography variant="h4" component="h1" textAlign="center">
            Welcome to Upkeep
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            textAlign="center"
            sx={{ maxWidth: 400 }}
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
              gap: 2.5,
              mt: 1,
            }}
          >
            {error && (
              <Alert severity="error" onClose={() => setError(null)}>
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
                  borderRadius: 2,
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
                  borderRadius: 2,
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
                py: 1.5,
                borderRadius: 2,
                textTransform: 'none',
                fontSize: '1rem',
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
            </Button>
          </Box>
        </Paper>
      </Container>
      <Footer />
    </Box>
  )
}

export default App
