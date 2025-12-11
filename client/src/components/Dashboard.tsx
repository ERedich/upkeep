import { useState, useEffect } from 'react'
import {
  Box,
  Container,
  Paper,
  Typography,
  Stack,
  Chip,
} from '@mui/material'
import {
  Assignment,
  Schedule,
  Warning,
  Build,
  TrendingUp,
  CheckCircle,
} from '@mui/icons-material'
import Clock from './Clock'
import Calendar from './Calendar'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_id: number
}

interface DashboardProps {
  user: User
  onLogout?: () => void
}

interface KPI {
  label: string
  value: string | number
  trend?: string
  icon: React.ReactNode
  color: 'primary' | 'secondary' | 'error' | 'warning' | 'success'
}

function Dashboard({ user: _user, onLogout: _onLogout }: DashboardProps) {

  const [kpis, setKpis] = useState<KPI[]>([
    {
      label: 'Open Work Orders',
      value: '12',
      trend: '+3 this week',
      icon: <Assignment />,
      color: 'primary',
    },
    {
      label: 'Scheduled Maintenance',
      value: '8',
      trend: '2 due today',
      icon: <Schedule />,
      color: 'secondary',
    },
    {
      label: 'Overdue Tasks',
      value: '3',
      trend: 'Needs attention',
      icon: <Warning />,
      color: 'error',
    },
    {
      label: 'Active Equipment',
      value: '24',
      trend: 'All operational',
      icon: <Build />,
      color: 'success',
    },
    {
      label: 'MTTR (Hours)',
      value: '2.4',
      trend: 'Below target',
      icon: <TrendingUp />,
      color: 'success',
    },
    {
      label: 'Completion Rate',
      value: '94%',
      trend: '+2% this month',
      icon: <CheckCircle />,
      color: 'primary',
    },
  ])

  useEffect(() => {
    // Fetch tasks for KPI calculations
    fetch('http://localhost:4000/tasks')
      .then((res) => res.json())
      .then((data) => {
        // Update KPIs based on actual data
        const openTasks = data.filter((t: any) => t.status === 'open').length
        const overdueTasks = data.filter((t: any) => {
          if (!t.created_at) return false
          const created = new Date(t.created_at)
          const daysDiff = Math.floor(
            (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)
          )
          return daysDiff > 7 && t.status === 'open'
        }).length

        setKpis((prev) => [
          {
            ...prev[0],
            value: openTasks || prev[0].value,
          },
          {
            ...prev[1],
            value: prev[1].value, // Keep scheduled as static for now
          },
          {
            ...prev[2],
            value: overdueTasks || prev[2].value,
          },
          {
            ...prev[3],
            value: prev[3].value, // Keep equipment as static for now
          },
          {
            ...prev[4],
            value: prev[4].value, // Keep MTTR as static for now
          },
          {
            ...prev[5],
            value: prev[5].value, // Keep completion rate as static for now
          },
        ])
      })
      .catch((err) => console.error('Failed to fetch tasks:', err))
  }, [])

  return (
    <Box
      sx={{
        flex: 1,
        height: '100%',
        bgcolor: 'background.default',
        overflow: 'hidden',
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
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
          }}
        >
          <Stack spacing={3} sx={{ height: '100%', overflow: 'hidden' }}>
            {/* Header with Clock */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2, sm: 3 },
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'flex-end',
                gap: 2,
              }}
            >
              <Clock />
            </Paper>

          {/* KPI Cards */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(6, 1fr)',
              },
              gap: 2,
              width: '100%',
            }}
          >
            {kpis.map((kpi) => (
              <Paper
                key={kpi.label}
                elevation={0}
                sx={{
                  p: 2.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.5,
                  height: '100%',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 2,
                  },
                }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    bgcolor: `${kpi.color}.light`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: `${kpi.color}.main`,
                    mb: 1.5,
                  }}
                >
                  {kpi.icon}
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {kpi.value}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {kpi.label}
                </Typography>
              </Paper>
            ))}
          </Box>

          {/* Calendar and Additional Info */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: 'repeat(2, 1fr)',
              },
              gap: 2,
              width: '100%',
            }}
          >
            <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, height: '100%' }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                Maintenance Calendar
              </Typography>
              <Calendar />
            </Paper>
            <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, height: '100%' }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                Quick Actions
              </Typography>
              <Stack spacing={2} sx={{ mt: 2 }}>
                <Chip
                  icon={<Assignment />}
                  label="Create Work Order"
                  clickable
                  sx={{ justifyContent: 'flex-start', py: 2.5 }}
                />
                <Chip
                  icon={<Schedule />}
                  label="Schedule Maintenance"
                  clickable
                  sx={{ justifyContent: 'flex-start', py: 2.5 }}
                />
                <Chip
                  icon={<Build />}
                  label="Equipment Status"
                  clickable
                  sx={{ justifyContent: 'flex-start', py: 2.5 }}
                />
              </Stack>
            </Paper>
          </Box>
        </Stack>
      </Container>
    </Box>
  )
}

export default Dashboard

