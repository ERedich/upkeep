import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  ButtonGroup,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Checkbox,
  ListItemText,
  Modal,
  TextField,
  Stack,
  IconButton,
  CircularProgress,
  Menu,
  useMediaQuery,
  useTheme,
  InputAdornment,
} from '@mui/material'
import { keyframes } from '@mui/system'
import { Add, Delete, Edit, Close, Person, MoreVert, Search } from '@mui/icons-material'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef, GridRenderEditCellParams, GridRowSelectionModel, GridRowParams } from '@mui/x-data-grid'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_ids?: number[]
  sites?: Site[]
}

interface Site {
  id: number
  key: string
  name: string
  color: string
}

function SiteEditCell({ id, value, field, api, sites }: GridRenderEditCellParams & { sites: Site[] }) {
  const selectedSiteIds = (value as number[]) || []

  const handleChange = (newValue: number[]) => {
    api.setEditCellValue({ id, field, value: newValue })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab') {
      // Let DataGrid handle tab navigation
      // Stop edit mode and the grid will move to next/previous cell
      api.stopCellEditMode({ id, field })
    }
  }

  return (
    <FormControl fullWidth size="small" sx={{ minWidth: 200 }}>
      <Select
        multiple
        value={selectedSiteIds}
        onChange={(e) => handleChange(e.target.value as number[])}
        onKeyDown={handleKeyDown}
        renderValue={(selected) => (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {(selected as number[]).map((siteId) => {
              const site = sites.find((s) => s.id === siteId)
              if (!site) return null
              return (
                <Chip
                  key={siteId}
                  label={site.key}
                  size="small"
                  sx={{
                    bgcolor: site.color,
                    color: '#fff',
                    height: 24,
                    fontSize: '0.75rem',
                    '& .MuiChip-label': {
                      px: 1,
                    },
                  }}
                />
              )
            })}
          </Box>
        )}
        sx={{
          borderRadius: 2,
          '& .MuiOutlinedInput-notchedOutline': {
            border: 'none',
          },
        }}
      >
        {sites.map((site) => (
          <MenuItem key={site.id} value={site.id}>
            <Checkbox checked={selectedSiteIds.indexOf(site.id) > -1} />
            <Box
              sx={{
                width: 16,
                height: 16,
                borderRadius: 1,
                bgcolor: site.color,
                border: '1px solid',
                borderColor: 'divider',
                mr: 1,
              }}
            />
            <ListItemText primary={site.key} secondary={site.name} />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}

interface UserModalProps {
  open: boolean
  user: User | null
  isEdit: boolean
  sites: Site[]
  onClose: () => void
  onSave: (user: Omit<User, 'id' | 'sites'> & { password?: string }) => Promise<void>
}

function UserModal({ open, user, isEdit, sites, onClose, onSave }: UserModalProps) {
  const [formData, setFormData] = useState({
    loginName: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    site_ids: [] as number[],
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user && isEdit) {
      setFormData({
        loginName: user.loginName,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: '',
        site_ids: user.site_ids || [],
      })
    } else {
      setFormData({
        loginName: '',
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        site_ids: sites.length > 0 ? [sites[0].id] : [],
      })
    }
    setError(null)
  }, [user, isEdit, sites, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.loginName || !formData.firstName || !formData.lastName || !formData.email) {
      setError('All fields are required')
      return
    }
    if (!isEdit && !formData.password) {
      setError('Password is required for new users')
      return
    }
    if (formData.site_ids.length === 0) {
      setError('At least one site must be selected')
      return
    }

    try {
      setSaving(true)
      setError(null)
      const userData: any = {
        loginName: formData.loginName,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        site_ids: formData.site_ids,
      }
      if (isEdit && formData.password) {
        userData.password = formData.password
      } else if (!isEdit) {
        userData.password = formData.password
      }
      await onSave(userData)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: { xs: '90%', sm: 600, md: 700 },
          maxHeight: '90vh',
          overflow: 'auto',
          p: 4,
          outline: 'none',
          position: 'relative',
        }}
      >
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
          }}
        >
          <Close />
        </IconButton>

        <Stack spacing={3}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            {isEdit ? 'Edit User' : 'Create User'}
          </Typography>

          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={3}>
              <TextField
                label="Login Name"
                value={formData.loginName}
                onChange={(e) => setFormData({ ...formData, loginName: e.target.value })}
                fullWidth
                required
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <TextField
                label="First Name"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                fullWidth
                required
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <TextField
                label="Last Name"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                fullWidth
                required
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <TextField
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                fullWidth
                required
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <TextField
                label={isEdit ? 'New Password (leave empty to keep current)' : 'Password'}
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                fullWidth
                required={!isEdit}
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600, mb: 1, display: 'block' }}>
                  Sites
                </Typography>
                <FormControl fullWidth>
                  <Select
                    multiple
                    value={formData.site_ids}
                    onChange={(e) => setFormData({ ...formData, site_ids: e.target.value as number[] })}
                    disabled={saving}
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {(selected as number[]).map((siteId) => {
                          const site = sites.find((s) => s.id === siteId)
                          if (!site) return null
                          return (
                            <Chip
                              key={siteId}
                              label={site.key}
                              size="small"
                              sx={{
                                bgcolor: site.color,
                                color: '#fff',
                                height: 24,
                                fontSize: '0.75rem',
                                '& .MuiChip-label': {
                                  px: 1,
                                },
                              }}
                            />
                          )
                        })}
                      </Box>
                    )}
                    sx={{
                      borderRadius: 2,
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderRadius: 2,
                      },
                    }}
                  >
                    {sites.map((site) => (
                      <MenuItem key={site.id} value={site.id}>
                        <Checkbox checked={formData.site_ids.indexOf(site.id) > -1} />
                        <Box
                          sx={{
                            width: 16,
                            height: 16,
                            borderRadius: 1,
                            bgcolor: site.color,
                            border: '1px solid',
                            borderColor: 'divider',
                            mr: 1,
                          }}
                        />
                        <ListItemText primary={site.key} secondary={site.name} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                <Button
                  onClick={onClose}
                  variant="outlined"
                  disabled={saving}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={saving}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                  }}
                >
                  {saving ? <CircularProgress size={20} color="inherit" /> : isEdit ? 'Update' : 'Create'}
                </Button>
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Paper>
    </Modal>
  )
}

interface ResetPasswordModalProps {
  open: boolean
  user: User | null
  onClose: () => void
  onSave: (userId: number, password: string) => Promise<void>
}

function ResetPasswordModal({ open, user, onClose, onSave }: ResetPasswordModalProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setPassword('')
      setConfirmPassword('')
      setError(null)
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password || !confirmPassword) {
      setError('Both password fields are required')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long')
      return
    }

    try {
      setSaving(true)
      setError(null)
      if (user) {
        await onSave(user.id, password)
        onClose()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: { xs: '90%', sm: 400 },
          p: 4,
          outline: 'none',
          position: 'relative',
        }}
      >
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
          }}
        >
          <Close />
        </IconButton>

        <Stack spacing={3}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Reset Password
          </Typography>
          {user && (
            <Typography variant="body2" color="text.secondary">
              Reset password for {user.firstName} {user.lastName} ({user.loginName})
            </Typography>
          )}

          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={3}>
              <TextField
                label="New Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                fullWidth
                required
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <TextField
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                fullWidth
                required
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                <Button
                  onClick={onClose}
                  variant="outlined"
                  disabled={saving}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={saving || !password || !confirmPassword}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                  }}
                >
                  {saving ? <CircularProgress size={20} color="inherit" /> : 'Reset Password'}
                </Button>
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Paper>
    </Modal>
  )
}

interface UserManagementProps {
  onFooterButtons?: (buttons: React.ReactNode) => void
}

function UserManagement({ onFooterButtons }: UserManagementProps = {}) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [users, setUsers] = useState<User[]>([])
  const [sites, setSites] = useState<Site[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRows, setSelectedRows] = useState<GridRowSelectionModel>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [optionsAnchor, setOptionsAnchor] = useState<null | HTMLElement>(null)
  const [resetPasswordModalOpen, setResetPasswordModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const pulseGlow = keyframes`
    0% {
      box-shadow: 0 0 0 0 rgba(25, 118, 210, 0.4);
      border-color: #1976d2;
    }
    50% {
      box-shadow: 0 0 0 8px rgba(25, 118, 210, 0);
      border-color: #1976d2;
    }
    100% {
      box-shadow: 0 0 0 0 rgba(25, 118, 210, 0);
      border-color: rgba(0, 0, 0, 0.23);
    }
  `

  useEffect(() => {
    // Auto-focus searchbar when component mounts
    if (searchInputRef.current) {
      searchInputRef.current.focus()
      setIsSearchFocused(true)
      // Remove animation class after animation completes
      const timer = setTimeout(() => {
        setIsSearchFocused(false)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [])

  const handleCreate = useCallback(() => {
    if (sites.length === 0) {
      setError('No sites available. Please create a site first.')
      return
    }
    setEditingUser(null)
    setIsEditMode(false)
    setModalOpen(true)
  }, [sites.length])

  const handleEdit = useCallback(() => {
    if (selectedRows.length !== 1) return
    const user = users.find((u) => u.id === selectedRows[0])
    if (user && user.loginName === 'admin') {
      setError('Admin user cannot be edited')
      setTimeout(() => setError(null), 5000) // Auto-dismiss after 5 seconds
      return
    }
    if (user) {
      setEditingUser(user)
      setIsEditMode(true)
      setModalOpen(true)
    }
  }, [selectedRows, users])

  const handleDelete = useCallback(async () => {
    if (selectedRows.length === 0) return

    // Check if admin user is in selection
    const adminUser = users.find((u) => u.loginName === 'admin' && selectedRows.includes(u.id))
    if (adminUser) {
      setError('Admin user cannot be deleted')
      setTimeout(() => setError(null), 5000) // Auto-dismiss after 5 seconds
      return
    }

    try {
      setError(null)
      const deletePromises = selectedRows.map((id) =>
        fetch(`http://localhost:4000/users/${id}`, {
          method: 'DELETE',
        })
      )

      const results = await Promise.all(deletePromises)
      const failed = results.some((r) => !r.ok)

      if (failed) {
        throw new Error('Failed to delete some users')
      }

      setUsers((prevUsers) =>
        prevUsers.filter((u) => !selectedRows.includes(u.id))
      )
      setSelectedRows([])
    } catch (error) {
      console.error('Error deleting users:', error)
      setError(error instanceof Error ? error.message : 'Failed to delete users')
    }
  }, [selectedRows, users])

  const handleOptionsClick = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    setOptionsAnchor(event.currentTarget)
  }, [])

  useEffect(() => {
    if (!onFooterButtons) return

    onFooterButtons(
      <ButtonGroup variant="outlined" sx={{ borderRadius: 2 }}>
        <Button
          startIcon={<Add />}
          onClick={handleCreate}
          sx={{
            textTransform: 'none',
            borderRadius: '2px 0 0 2px',
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Create
          </Box>
        </Button>
        <Button
          startIcon={<Edit />}
          onClick={handleEdit}
          disabled={
            selectedRows.length !== 1 ||
            users.some((u) => u.id === selectedRows[0] && u.loginName === 'admin')
          }
          sx={{
            textTransform: 'none',
            borderRadius: 0,
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Edit
          </Box>
        </Button>
        <Button
          startIcon={<Delete />}
          onClick={handleDelete}
          disabled={
            selectedRows.length === 0 ||
            users.some((u) => selectedRows.includes(u.id) && u.loginName === 'admin')
          }
          color="error"
          sx={{
            textTransform: 'none',
            borderRadius: 0,
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Delete {selectedRows.length > 0 && `(${selectedRows.length})`}
          </Box>
        </Button>
        <Button
          startIcon={<MoreVert />}
          onClick={handleOptionsClick}
          disabled={selectedRows.length !== 1}
          sx={{
            textTransform: 'none',
            borderRadius: '0 2px 2px 0',
            borderLeft: '1px solid',
            borderColor: 'divider',
            '&:not(:disabled)': {
              borderColor: 'primary.main',
            },
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Options
          </Box>
        </Button>
      </ButtonGroup>
    )

    return () => {
      if (onFooterButtons) {
        onFooterButtons(null)
      }
    }
  }, [onFooterButtons, selectedRows, users, isMobile, handleCreate, handleEdit, handleDelete, handleOptionsClick])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [usersResponse, sitesResponse] = await Promise.all([
        fetch('http://localhost:4000/users'),
        fetch('http://localhost:4000/sites'),
      ])

      if (!usersResponse.ok) throw new Error('Failed to fetch users')
      if (!sitesResponse.ok) throw new Error('Failed to fetch sites')

      const [usersData, sitesData] = await Promise.all([
        usersResponse.json(),
        sitesResponse.json(),
      ])

      // Ensure users have site_ids array
      const usersWithSites = (usersData || []).map((user: any) => ({
        ...user,
        site_ids: user.site_ids || (user.sites ? user.sites.map((s: Site) => s.id) : []),
      }))

      setUsers(usersWithSites)
      setSites(sitesData || [])
    } catch (error) {
      console.error('Error fetching data:', error)
      setError(error instanceof Error ? error.message : 'Failed to load data')
      setUsers([])
      setSites([])
    } finally {
      setLoading(false)
    }
  }

  const processRowUpdate = async (newRow: User) => {
    // Prevent editing admin user
    if (newRow.loginName === 'admin') {
      throw new Error('Admin user cannot be edited')
    }

    try {
      const response = await fetch(`http://localhost:4000/users/${newRow.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          loginName: newRow.loginName,
          firstName: newRow.firstName,
          lastName: newRow.lastName,
          email: newRow.email,
          site_ids: newRow.site_ids || [],
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to update user')
      }

      const updatedUser = await response.json()
      const userWithSites = {
        ...updatedUser,
        site_ids: updatedUser.site_ids || (updatedUser.sites ? updatedUser.sites.map((s: Site) => s.id) : []),
      }
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userWithSites.id ? userWithSites : u))
      )
      return userWithSites
    } catch (error) {
      console.error('Error updating user:', error)
      throw error
    }
  }

  const handleSaveUser = async (userData: Omit<User, 'id' | 'sites'> & { password?: string }) => {
    if (isEditMode && editingUser) {
      // Update existing user
      const response = await fetch(`http://localhost:4000/users/${editingUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to update user')
      }

      const updatedUser = await response.json()
      const userWithSites = {
        ...updatedUser,
        site_ids: updatedUser.site_ids || (updatedUser.sites ? updatedUser.sites.map((s: Site) => s.id) : []),
      }
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userWithSites.id ? userWithSites : u))
      )
    } else {
      // Create new user
      const response = await fetch('http://localhost:4000/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || `Failed to create user: ${response.status} ${response.statusText}`)
      }

      const createdUser = await response.json()
      const userWithSites = {
        ...createdUser,
        site_ids: createdUser.site_ids || (createdUser.sites ? createdUser.sites.map((s: Site) => s.id) : []),
      }
      setUsers((prevUsers) => [...prevUsers, userWithSites])
    }
  }

  const toggleRowSelection = (id: number) => {
    setSelectedRows((prev) => {
      if (prev.includes(id)) {
        return prev.filter((rowId) => rowId !== id)
      } else {
        return [...prev, id]
      }
    })
  }

  const handleRowClick = (params: GridRowParams) => {
    toggleRowSelection(params.row.id)
  }

  const handleOptionsClose = () => {
    setOptionsAnchor(null)
  }

  const handleResetPassword = () => {
    if (selectedRows.length !== 1) return
    const user = users.find((u) => u.id === selectedRows[0])
    if (user && user.loginName === 'admin') {
      setError('Admin user password cannot be reset')
      setTimeout(() => setError(null), 5000)
      handleOptionsClose()
      return
    }
    if (user) {
      setEditingUser(user)
      setResetPasswordModalOpen(true)
      handleOptionsClose()
    }
  }

  const handleSavePassword = async (userId: number, password: string) => {
    try {
      const response = await fetch(`http://localhost:4000/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          loginName: editingUser?.loginName,
          firstName: editingUser?.firstName,
          lastName: editingUser?.lastName,
          email: editingUser?.email,
          site_ids: editingUser?.site_ids || [],
          password: password,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to reset password')
      }

      // Success - password was reset
    } catch (error) {
      console.error('Error resetting password:', error)
      throw error
    }
  }

  const columns: GridColDef[] = [
    {
      field: 'select',
      headerName: '',
      width: 50,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: (params) => (
        <Box
          onClick={(e) => {
            e.stopPropagation()
            toggleRowSelection(params.row.id)
          }}
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%',
            cursor: 'pointer',
          }}
        >
          <Box
            sx={{
              width: 18,
              height: 18,
              border: '2px solid',
              borderColor: selectedRows.includes(params.row.id) ? 'primary.main' : 'divider',
              borderRadius: 1,
              bgcolor: selectedRows.includes(params.row.id) ? 'primary.main' : 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              '&:hover': {
                borderColor: 'primary.main',
              },
            }}
          >
            {selectedRows.includes(params.row.id) && (
              <Box
                component="svg"
                sx={{
                  width: 12,
                  height: 12,
                  color: 'white',
                }}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </Box>
            )}
          </Box>
        </Box>
      ),
    },
    {
      field: 'loginName',
      headerName: 'Login Name',
      flex: 1,
      minWidth: 150,
      editable: (params) => params.row.loginName !== 'admin',
    },
    {
      field: 'firstName',
      headerName: 'First Name',
      flex: 1,
      minWidth: 120,
      editable: (params) => params.row.loginName !== 'admin',
    },
    {
      field: 'lastName',
      headerName: 'Last Name',
      flex: 1,
      minWidth: 120,
      editable: (params) => params.row.loginName !== 'admin',
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1,
      minWidth: 200,
      editable: (params) => params.row.loginName !== 'admin',
    },
    {
      field: 'site_ids',
      headerName: 'Sites',
      width: 300,
      editable: (params) => params.row.loginName !== 'admin',
      valueGetter: (value, row) => row.site_ids || [],
      renderCell: (params) => {
        const siteIds = params.row.site_ids || []
        const userSites = sites.filter((s) => siteIds.includes(s.id))
        return (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 0.5,
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
              py: 0.5,
            }}
          >
            {userSites.length > 0 ? (
              userSites.map((site) => (
                <Chip
                  key={site.id}
                  label={site.key}
                  size="small"
                  sx={{
                    bgcolor: site.color,
                    color: '#fff',
                    height: 24,
                    fontSize: '0.75rem',
                    '& .MuiChip-label': {
                      px: 1,
                    },
                  }}
                />
              ))
            ) : (
              <Typography variant="body2" color="text.secondary">
                No sites
              </Typography>
            )}
          </Box>
        )
      },
      renderEditCell: (params) => <SiteEditCell {...params} sites={sites} />,
    },
  ]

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
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            User Management
          </Typography>
          <TextField
            inputRef={searchInputRef}
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: 'text.secondary', fontSize: 20 }} />
                </InputAdornment>
              ),
            }}
            sx={{
              width: { xs: '100%', sm: 300 },
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                transition: 'all 0.3s ease-in-out',
                ...(isSearchFocused && {
                  animation: `${pulseGlow} 2s ease-in-out`,
                }),
              },
            }}
          />
        </Paper>

        <Paper elevation={0} sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {error ? (
            <Box sx={{ p: 3, display: 'flex', justifyContent: 'center' }}>
              <Alert severity="error" onClose={() => setError(null)}>
                {error}
              </Alert>
            </Box>
          ) : (
            <DataGrid
              rows={users.filter((user) => {
                if (!searchTerm) return true
                const search = searchTerm.toLowerCase()
                return (
                  user.loginName.toLowerCase().includes(search) ||
                  user.firstName.toLowerCase().includes(search) ||
                  user.lastName.toLowerCase().includes(search) ||
                  user.email.toLowerCase().includes(search)
                )
              })}
              columns={columns}
              loading={loading}
              processRowUpdate={processRowUpdate}
              onProcessRowUpdateError={(error) => {
                console.error('Row update error:', error)
                setError(error instanceof Error ? error.message : 'Failed to update user')
              }}
                getRowId={(row) => row.id}
                onRowClick={handleRowClick}
              slotProps={{
                baseSelect: {
                  autoFocus: false,
                },
              }}
              slots={{
                footer: () => (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      px: 2,
                      py: 1,
                      borderTop: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {users.length} {users.length === 1 ? 'user' : 'users'}
                    </Typography>
                  </Box>
                ),
              }}
              sx={{
                border: 'none',
                '& .MuiDataGrid-cell:focus': {
                  outline: 'none',
                },
                '& .MuiDataGrid-cell:focus-within': {
                  outline: 'none',
                },
                '& .MuiDataGrid-row:hover': {
                  bgcolor: 'action.hover',
                },
              }}
              disableColumnMenu
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 25 },
                },
              }}
            />
          )}
        </Paper>
      </Container>

        <Menu
          anchorEl={optionsAnchor}
          open={Boolean(optionsAnchor)}
          onClose={handleOptionsClose}
          anchorOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
        >
          <MenuItem
            onClick={handleResetPassword}
            disabled={users.some((u) => u.id === selectedRows[0] && u.loginName === 'admin')}
          >
            Reset Password
          </MenuItem>
        </Menu>

        <UserModal
          open={modalOpen}
          user={editingUser}
          isEdit={isEditMode}
          sites={sites}
          onClose={() => {
            setModalOpen(false)
            setEditingUser(null)
            setIsEditMode(false)
          }}
          onSave={handleSaveUser}
        />

        <ResetPasswordModal
          open={resetPasswordModalOpen}
          user={editingUser}
          onClose={() => {
            setResetPasswordModalOpen(false)
            setEditingUser(null)
          }}
          onSave={handleSavePassword}
        />
    </Box>
  )
}

export default UserManagement

