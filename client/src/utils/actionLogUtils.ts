// Action Log utilities - saved for future use

export interface ActionLogEntry {
  id: string
  timestamp: Date
  user: string
  action: string
  workOrderNumber: string
}

export const generateActionLogEntries = (): ActionLogEntry[] => {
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
  
  // Generate 20 random entries (max limit)
  for (let i = 0; i < 20; i++) {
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


