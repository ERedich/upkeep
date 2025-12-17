import { useState, useEffect, useRef } from 'react'
import {
  Box,
  Container,
  Paper,
  Typography,
  Stack,
  Link,
  Divider,
} from '@mui/material'
import { keyframes } from '@mui/system'
import {
  Assignment,
  Schedule,
  Warning,
  Build,
  TrendingUp,
  CheckCircle,
  Settings,
  DragIndicator,
  History,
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

interface ActionLogEntry {
  id: string
  timestamp: Date
  user: string
  action: string
  workOrderNumber: string
}

interface KPI {
  id: string
  label: string
  value: string | number
  trend?: string
  icon: React.ReactNode
  color: 'primary' | 'secondary' | 'error' | 'warning' | 'success'
  actionLog?: ActionLogEntry[]
}

function Dashboard({ user: _user, onLogout: _onLogout }: DashboardProps) {
  // Generate random action log entries
  const generateActionLogEntries = (): ActionLogEntry[] => {
    const users = ['John Smith', 'Sarah Johnson', 'Mike Davis', 'Emily Brown', 'David Wilson', 'Lisa Anderson', 'Tom Miller', 'Amy Taylor']
    const actions = [
      'created a work order',
      'updated a work order',
      'completed a work order',
      'assigned a work order',
      'cancelled a work order',
      'reopened a work order',
      'added a comment to work order',
      'changed priority of work order',
    ]
    
    const entries: ActionLogEntry[] = []
    const now = Date.now()
    
    // Generate 7 random entries
    for (let i = 0; i < 7; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)]
      const randomAction = actions[Math.floor(Math.random() * actions.length)]
      const randomWorkOrder = String(Math.floor(100000 + Math.random() * 900000)) // 6-digit number
      const randomMinutesAgo = Math.floor(Math.random() * 120) // Random time within last 2 hours
      const timestamp = new Date(now - randomMinutesAgo * 60 * 1000)
      
      entries.push({
        id: `log-${i}`,
        timestamp,
        user: randomUser,
        action: randomAction,
        workOrderNumber: randomWorkOrder,
      })
    }
    
    // Sort by timestamp (newest first)
    return entries.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }

  // Separate state for action log entries to enable animations
  const [actionLogEntries, setActionLogEntries] = useState<ActionLogEntry[]>(() => {
    return generateActionLogEntries()
  })
  const [newEntryId, setNewEntryId] = useState<string | null>(null)
  const entryRefs = useRef<Map<string, { element: HTMLElement; position: number }>>(new Map())
  const containerRef = useRef<HTMLDivElement>(null)

  const [kpis, setKpis] = useState<KPI[]>(() => {
    const savedOrder = localStorage.getItem('dashboardKpiOrder')
    const defaultKpis: KPI[] = [
      {
        id: 'open-work-orders',
        label: 'Open Work Orders',
        value: '12',
        trend: '+3 this week',
        icon: <Assignment />,
        color: 'primary',
      },
      {
        id: 'scheduled-maintenance',
        label: 'Scheduled Maintenance',
        value: '8',
        trend: '2 due today',
        icon: <Schedule />,
        color: 'secondary',
      },
      {
        id: 'overdue-tasks',
        label: 'Overdue Tasks',
        value: '3',
        trend: 'Needs attention',
        icon: <Warning />,
        color: 'error',
      },
      {
        id: 'active-equipment',
        label: 'Active Equipment',
        value: '24',
        trend: 'All operational',
        icon: <Build />,
        color: 'success',
      },
      {
        id: 'mttr',
        label: 'MTTR (Hours)',
        value: '2.4',
        trend: 'Below target',
        icon: <TrendingUp />,
        color: 'success',
      },
      {
        id: 'completion-rate',
        label: 'Completion Rate',
        value: '94%',
        trend: '+2% this month',
        icon: <CheckCircle />,
        color: 'primary',
      },
      {
        id: 'action-log',
        label: 'Action Log',
        value: actionLogEntries.length,
        icon: <History />,
        color: 'secondary',
        actionLog: actionLogEntries,
      },
    ]

    if (savedOrder) {
      try {
        const order = JSON.parse(savedOrder)
        const orderedKpis = order.map((id: string) => defaultKpis.find((kpi) => kpi.id === id)).filter(Boolean) as KPI[]
        // Add any new KPIs that weren't in the saved order (e.g., action-log)
        const savedIds = new Set(order)
        const newKpis = defaultKpis.filter((kpi) => !savedIds.has(kpi.id))
        // Ensure action-log is always included and visible
        const result = [...orderedKpis, ...newKpis]
        const hasActionLog = result.some((kpi) => kpi.id === 'action-log')
        if (!hasActionLog) {
          const actionLogKpi = defaultKpis.find((kpi) => kpi.id === 'action-log')
          if (actionLogKpi) {
            result.push(actionLogKpi)
          }
        }
        return result
      } catch {
        return defaultKpis
      }
    }
    return defaultKpis
  })

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [isAnimating, setIsAnimating] = useState(false)

  // Simulate new entries appearing periodically (every 10 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      const users = ['John Smith', 'Sarah Johnson', 'Mike Davis', 'Emily Brown', 'David Wilson', 'Lisa Anderson', 'Tom Miller', 'Amy Taylor']
      const actions = [
        'created a work order',
        'updated a work order',
        'completed a work order',
        'assigned a work order',
        'cancelled a work order',
        'reopened a work order',
        'added a comment to work order',
        'changed priority of work order',
      ]
      
      const randomUser = users[Math.floor(Math.random() * users.length)]
      const randomAction = actions[Math.floor(Math.random() * actions.length)]
      const randomWorkOrder = String(Math.floor(100000 + Math.random() * 900000))
      const newEntry: ActionLogEntry = {
        id: `log-${Date.now()}-${Math.random()}`,
        timestamp: new Date(),
        user: randomUser,
        action: randomAction,
        workOrderNumber: randomWorkOrder,
      }
      
      setNewEntryId(newEntry.id)
      
      // Store current positions before update
      const currentPositions = new Map<string, number>()
      entryRefs.current.forEach((ref, id) => {
        if (ref.element && containerRef.current) {
          const rect = ref.element.getBoundingClientRect()
          const containerRect = containerRef.current.getBoundingClientRect()
          currentPositions.set(id, rect.top - containerRect.top)
        }
      })
      
      // Update state
      setActionLogEntries((prev) => {
        const updated = [newEntry, ...prev]
        // Update the KPI value
        setKpis((prevKpis) => 
          prevKpis.map((kpi) => 
            kpi.id === 'action-log' 
              ? { ...kpi, value: updated.length, actionLog: updated }
              : kpi
          )
        )
        return updated
      })
      
      // After DOM updates, calculate new positions and animate
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          entryRefs.current.forEach((ref, id) => {
            if (ref.element && containerRef.current && currentPositions.has(id)) {
              const rect = ref.element.getBoundingClientRect()
              const containerRect = containerRef.current.getBoundingClientRect()
              const newPosition = rect.top - containerRect.top
              const oldPosition = currentPositions.get(id)!
              const delta = oldPosition - newPosition
              
              if (Math.abs(delta) > 1) {
                // Apply transform to animate from old position
                ref.element.style.transform = `translateY(${delta}px)`
                ref.element.style.transition = 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                
                // Animate to new position
                requestAnimationFrame(() => {
                  ref.element.style.transform = 'translateY(0)'
                })
                
                // Clear transform after animation
                setTimeout(() => {
                  ref.element.style.transform = ''
                  ref.element.style.transition = ''
                }, 400)
              }
            }
          })
        })
      })
      
      // Clear the new entry ID after animation completes
      setTimeout(() => {
        setNewEntryId(null)
      }, 500)
    }, 10000) // Add a new entry every 10 seconds
    
    return () => clearInterval(interval)
  }, []) // Empty deps - interval is self-contained

  useEffect(() => {
    // Fetch tasks for KPI calculations
    fetch('http://localhost:4000/tasks')
      .then((res) => {
        if (!res.ok) {
          // If tasks endpoint doesn't exist or fails, use default values
          console.warn('Tasks endpoint not available or failed, using default KPI values')
          return null
        }
        return res.json()
      })
      .then((data) => {
        // If fetch failed, data will be null - skip processing
        if (!data) {
          return
        }

        // Ensure data is an array before processing
        if (!Array.isArray(data)) {
          console.warn('Tasks API did not return an array:', data)
          return
        }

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

        setKpis((prev) => {
          const openWorkOrdersKpi = prev.find((kpi) => kpi.id === 'open-work-orders')
          const overdueTasksKpi = prev.find((kpi) => kpi.id === 'overdue-tasks')
          
          return prev.map((kpi) => {
            if (kpi.id === 'open-work-orders' && openWorkOrdersKpi) {
              return { ...kpi, value: openTasks || kpi.value }
            }
            if (kpi.id === 'overdue-tasks' && overdueTasksKpi) {
              return { ...kpi, value: overdueTasks || kpi.value }
            }
            if (kpi.id === 'action-log') {
              // Keep action log entries in sync
              return { ...kpi, value: actionLogEntries.length, actionLog: actionLogEntries }
            }
            return kpi
          })
        })
      })
      .catch((err) => {
        // Silently handle errors - Dashboard will use default KPI values
        console.warn('Failed to fetch tasks, using default values:', err.message)
      })
  }, [])

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    setDragOverIndex(index)
  }

  const handleDragLeave = () => {
    setDragOverIndex(null)
  }

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    setDragOverIndex(null)

    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null)
      return
    }

    setIsAnimating(true)
    
    // Small delay to ensure the drag end animation completes
    setTimeout(() => {
      const newKpis = [...kpis]
      const draggedItem = newKpis[draggedIndex]
      newKpis.splice(draggedIndex, 1)
      newKpis.splice(dropIndex, 0, draggedItem)

      setKpis(newKpis)
      setDraggedIndex(null)

      // Save order to localStorage
      const order = newKpis.map((kpi) => kpi.id)
      localStorage.setItem('dashboardKpiOrder', JSON.stringify(order))

      // Reset animation flag after transition completes
      setTimeout(() => {
        setIsAnimating(false)
      }, 300)
    }, 50)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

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
              position: 'relative',
            }}
          >
            {kpis.map((kpi, index) => {
              const isDragged = draggedIndex === index
              const isDragOver = dragOverIndex === index
              
              // Special rendering for Action Log KPI
              if (kpi.id === 'action-log' && kpi.actionLog) {
                return (
                  <Paper
                    key={kpi.id}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, index)}
                    elevation={0}
                    sx={{
                      p: 2.5,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1.5,
                      height: '100%',
                      gridColumn: { xs: '1', sm: 'span 2', md: 'span 2' },
                      transition: isAnimating 
                        ? 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                        : 'transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, border-color 0.2s ease',
                      opacity: isDragged ? 0.5 : 1,
                      transform: isDragged 
                        ? 'scale(0.95)' 
                        : isDragOver 
                          ? 'scale(1.05)' 
                          : isAnimating 
                            ? 'scale(1)' 
                            : 'none',
                      boxShadow: isDragOver ? 4 : isAnimating ? 2 : 0,
                      border: isDragOver ? '2px dashed' : '1px solid',
                      borderColor: isDragOver ? 'primary.main' : 'divider',
                      position: 'relative',
                      zIndex: isDragged ? 1000 : isDragOver ? 999 : isAnimating ? 10 : 1,
                      '&:hover': {
                        transform: draggedIndex === null && !isAnimating ? 'translateY(-2px)' : undefined,
                        boxShadow: draggedIndex === null && !isAnimating ? 2 : undefined,
                      },
                    }}
                  >
                    {/* Settings Icon - Top Right */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        zIndex: 2,
                      }}
                    >
                      <Settings
                        sx={{
                          fontSize: 18,
                          color: 'text.secondary',
                          cursor: 'pointer',
                          transition: 'color 0.2s ease, transform 0.2s ease',
                          '&:hover': {
                            color: 'primary.main',
                            transform: 'rotate(90deg)',
                          },
                        }}
                      />
                    </Box>

                    {/* Drag Handle - Bottom Right */}
                    <Box
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragEnd={handleDragEnd}
                      sx={{
                        position: 'absolute',
                        bottom: 8,
                        right: 8,
                        zIndex: 2,
                        cursor: 'grab',
                        color: 'text.secondary',
                        transition: 'color 0.2s ease',
                        '&:hover': {
                          color: 'primary.main',
                        },
                        '&:active': {
                          cursor: 'grabbing',
                        },
                      }}
                    >
                      <DragIndicator sx={{ fontSize: 20 }} />
                    </Box>

                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        mb: 1,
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
                        }}
                      >
                        {kpi.icon}
                      </Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {kpi.label}
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        flex: 1,
                        overflowY: 'auto',
                        maxHeight: '400px',
                        pr: 1,
                        '&::-webkit-scrollbar': {
                          width: '6px',
                        },
                        '&::-webkit-scrollbar-track': {
                          background: 'transparent',
                        },
                        '&::-webkit-scrollbar-thumb': {
                          background: 'rgba(0, 0, 0, 0.2)',
                          borderRadius: '3px',
                          '&:hover': {
                            background: 'rgba(0, 0, 0, 0.3)',
                          },
                        },
                      }}
                    >
                      <Box
                        ref={containerRef}
                        sx={{
                          position: 'relative',
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        {kpi.actionLog.map((entry, entryIndex) => {
                          const formatTime = (date: Date) => {
                            const day = date.getDate().toString().padStart(2, '0')
                            const month = (date.getMonth() + 1).toString().padStart(2, '0')
                            const year = date.getFullYear()
                            const hours = date.getHours().toString().padStart(2, '0')
                            const minutes = date.getMinutes().toString().padStart(2, '0')
                            return `${day}.${month}.${year} ${hours}:${minutes}`
                          }
                          
                          const isNewEntry = newEntryId === entry.id
                          
                          const slideDown = keyframes`
                            0% {
                              transform: translateY(-100%);
                              opacity: 0;
                            }
                            100% {
                              transform: translateY(0);
                              opacity: 1;
                            }
                          `
                          
                          return (
                            <Box
                              key={entry.id}
                              ref={(el: HTMLDivElement | null) => {
                                if (el) {
                                  entryRefs.current.set(entry.id, {
                                    element: el,
                                    position: entryIndex,
                                  })
                                } else {
                                  entryRefs.current.delete(entry.id)
                                }
                              }}
                              sx={{
                                animation: isNewEntry ? `${slideDown} 0.4s ease-out` : 'none',
                                transition: isNewEntry 
                                  ? 'none' 
                                  : 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                                mb: entryIndex < kpi.actionLog!.length - 1 ? 1.5 : 0,
                                position: 'relative',
                                willChange: 'transform',
                              }}
                            >
                              <Typography
                                variant="body2"
                                sx={{
                                  fontSize: '0.75rem',
                                  color: 'text.secondary',
                                  lineHeight: 1.6,
                                }}
                              >
                                <Box component="span" sx={{ fontWeight: 500, color: 'text.primary' }}>
                                  {formatTime(entry.timestamp)}
                                </Box>
                                {' - '}
                                <Link
                                  href="#"
                                  onClick={(e) => {
                                    e.preventDefault()
                                    // Future: Navigate to user profile
                                    console.log('User clicked:', entry.user)
                                  }}
                                  sx={{
                                    color: 'primary.main',
                                    textDecoration: 'none',
                                    fontWeight: 500,
                                    '&:hover': {
                                      textDecoration: 'underline',
                                    },
                                  }}
                                >
                                  {entry.user}
                                </Link>
                                {' '}
                                {entry.action}
                                {' '}
                                <Link
                                  href="#"
                                  onClick={(e) => {
                                    e.preventDefault()
                                    // Future: Navigate to work order
                                    console.log('Work order clicked:', entry.workOrderNumber)
                                  }}
                                  sx={{
                                    color: 'primary.main',
                                    textDecoration: 'none',
                                    fontWeight: 500,
                                    '&:hover': {
                                      textDecoration: 'underline',
                                    },
                                  }}
                                >
                                  #{entry.workOrderNumber}
                                </Link>
                              </Typography>
                              {entryIndex < kpi.actionLog!.length - 1 && (
                                <Divider sx={{ mt: 1.5, opacity: 0.3 }} />
                              )}
                            </Box>
                          )
                        })}
                      </Box>
                    </Box>
                  </Paper>
                )
              }
              
              // Standard KPI rendering
              return (
                <Paper
                  key={kpi.id}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                  elevation={0}
                  sx={{
                    p: 2.5,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                    height: '100%',
                    transition: isAnimating 
                      ? 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                      : 'transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, border-color 0.2s ease',
                    opacity: isDragged ? 0.5 : 1,
                    transform: isDragged 
                      ? 'scale(0.95)' 
                      : isDragOver 
                        ? 'scale(1.05)' 
                        : isAnimating 
                          ? 'scale(1)' 
                          : 'none',
                    boxShadow: isDragOver ? 4 : isAnimating ? 2 : 0,
                    border: isDragOver ? '2px dashed' : '1px solid',
                    borderColor: isDragOver ? 'primary.main' : 'divider',
                    position: 'relative',
                    zIndex: isDragged ? 1000 : isDragOver ? 999 : isAnimating ? 10 : 1,
                    '&:hover': {
                      transform: draggedIndex === null && !isAnimating ? 'translateY(-2px)' : undefined,
                      boxShadow: draggedIndex === null && !isAnimating ? 2 : undefined,
                    },
                  }}
                >
                  {/* Settings Icon - Top Right */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      zIndex: 2,
                    }}
                  >
                    <Settings
                      sx={{
                        fontSize: 18,
                        color: 'text.secondary',
                        cursor: 'pointer',
                        transition: 'color 0.2s ease, transform 0.2s ease',
                        '&:hover': {
                          color: 'primary.main',
                          transform: 'rotate(90deg)',
                        },
                      }}
                    />
                  </Box>

                  {/* Drag Handle - Bottom Right */}
                  <Box
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragEnd={handleDragEnd}
                    sx={{
                      position: 'absolute',
                      bottom: 8,
                      right: 8,
                      zIndex: 2,
                      cursor: 'grab',
                      color: 'text.secondary',
                      transition: 'color 0.2s ease',
                      '&:hover': {
                        color: 'primary.main',
                      },
                      '&:active': {
                        cursor: 'grabbing',
                      },
                    }}
                  >
                    <DragIndicator sx={{ fontSize: 20 }} />
                  </Box>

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
              )
            })}
          </Box>

          {/* Calendar */}
          <Box
            sx={{
              width: '100%',
            }}
          >
            <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, height: '100%' }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                Maintenance Calendar
              </Typography>
              <Calendar />
            </Paper>
          </Box>
        </Stack>
      </Container>
    </Box>
  )
}

export default Dashboard

