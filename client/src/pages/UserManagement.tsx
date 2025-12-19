import { useState, useEffect, useRef, useCallback } from 'react'
import { apiFetch } from '../utils/api'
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Snackbar,
  Slide,
} from '@mui/material'
import { keyframes } from '@mui/system'
import { Add, Delete, Edit, Close, Person, MoreVert, Search, Save } from '@mui/icons-material'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef, GridRenderEditCellParams, GridRowSelectionModel, GridRowParams, GridPaginationModel } from '@mui/x-data-grid'
import { useDataGridContextMenu } from '../hooks/useDataGridContextMenu'

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
  email: string
  site_id?: number
  site_ids?: number[]
  sites?: Site[]
  createdBy?: number | null
  createdOn?: string | null
  updatedBy?: number | null
  updatedOn?: string | null
}

interface Site {
  id: number
  key: string
  name: string
  color: string
}

function SiteAccessEditCell({ id, value, field, api, sites }: GridRenderEditCellParams & { sites: Site[] }) {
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

function SingleSiteEditCell({ id, value, field, api, sites }: GridRenderEditCellParams & { sites: Site[] }) {
  const selectedSiteId = (value as number) || (sites.length > 0 ? sites[0].id : 0)

  const handleChange = (newValue: number) => {
    api.setEditCellValue({ id, field, value: newValue })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab') {
      api.stopCellEditMode({ id, field })
    }
  }

  return (
    <FormControl fullWidth size="small" sx={{ minWidth: 200 }}>
      <Select
        value={selectedSiteId}
        onChange={(e) => handleChange(e.target.value as number)}
        onKeyDown={handleKeyDown}
        autoFocus
        renderValue={(selected) => {
          const site = sites.find((s) => s.id === selected)
          if (!site) return null
          return (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              <Chip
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
            </Box>
          )
        }}
        sx={{
          borderRadius: 2,
          '& .MuiOutlinedInput-notchedOutline': {
            border: 'none',
          },
        }}
      >
        {sites.map((site) => (
          <MenuItem key={site.id} value={site.id}>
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
  users: User[]
  onClose: () => void
  onSave: (user: Omit<User, 'id' | 'sites'> & { password?: string }) => Promise<void>
}

function UserModal({ open, user, isEdit, sites, users, onClose, onSave }: UserModalProps) {
  const [formData, setFormData] = useState({
    loginName: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    site_id: null as number | null,
    site_ids: [] as number[],
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Get default site ID: logged-in user's site_id or site_id 1
  // Note: This is just for display in the form. The backend will set the actual default
  // based on the creating user's site_id when creating a new user.
  const getDefaultSiteId = (): number | null => {
    try {
      const storedUser = localStorage.getItem('user')
      if (storedUser) {
        const userData = JSON.parse(storedUser)
        if (userData.site_id) {
          // Return the logged-in user's site_id if it exists in available sites
          // If not in available sites, still return it (backend will handle validation)
          return userData.site_id
        }
      }
    } catch (e) {
      // Ignore parse errors
    }
    // Default to site_id 1 if available, otherwise first site
    const siteId1 = sites.find((s) => s.id === 1)
    return siteId1 ? 1 : (sites.length > 0 ? sites[0].id : null)
  }

  useEffect(() => {
    if (user && isEdit) {
      setFormData({
        loginName: user.loginName,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: '',
        site_id: user.site_id || null,
        site_ids: user.site_ids || [],
      })
    } else {
      // When creating a new user, set default site_id
      const defaultSiteId = sites.length > 0 ? getDefaultSiteId() : null
      setFormData({
        loginName: '',
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        site_id: defaultSiteId,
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
    if (!isEdit && !formData.site_id) {
      setError('Default Site is required for new users')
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
        // When creating, don't send site_id - let backend set it from creating user's site_id
        // When editing, send the site_id from form
        site_id: isEdit ? (formData.site_id || null) : undefined,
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
                  Default Site {!isEdit && <span style={{ color: 'red' }}>*</span>}
                </Typography>
                <FormControl fullWidth required={!isEdit}>
                  <Select
                    value={formData.site_id || ''}
                    onChange={(e) => setFormData({ ...formData, site_id: e.target.value ? (e.target.value as number) : null })}
                    disabled={saving}
                    displayEmpty={isEdit}
                    required={!isEdit}
                    renderValue={(selected) => {
                      if (!selected) {
                        if (isEdit) {
                          return <Typography variant="body2" color="text.secondary">No site selected</Typography>
                        }
                        return <Typography variant="body2" color="text.secondary">Select a site</Typography>
                      }
                      const site = sites.find((s) => s.id === selected)
                      if (!site) return null
                      return (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Box
                            sx={{
                              width: 16,
                              height: 16,
                              borderRadius: 1,
                              bgcolor: site.color,
                              border: '1px solid',
                              borderColor: 'divider',
                            }}
                          />
                          <Typography variant="body2">{site.key}</Typography>
                        </Box>
                      )
                    }}
                    sx={{
                      borderRadius: 2,
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderRadius: 2,
                      },
                    }}
                  >
                    {isEdit && (
                      <MenuItem value="">
                        <em>None</em>
                      </MenuItem>
                    )}
                    {sites.map((site) => (
                      <MenuItem key={site.id} value={site.id}>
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

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600, mb: 1, display: 'block' }}>
                  Site Access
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

              {/* Audit fields - read-only, only shown when editing */}
              {isEdit && user && (
                <Box sx={{ pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600, mb: 2, display: 'block' }}>
                    Audit Information
                  </Typography>
                  <Stack spacing={2}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', mb: 0.5, display: 'block' }}>
                        Created By
                      </Typography>
                      <TextField
                        value={
                          user.createdBy
                            ? (() => {
                                const creator = users.find((u) => u.id === user.createdBy)
                                return creator ? `${creator.firstName} ${creator.lastName} (${creator.loginName})` : `User ${user.createdBy}`
                              })()
                            : 'N/A'
                        }
                        fullWidth
                        disabled
                        size="small"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                          },
                        }}
                      />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', mb: 0.5, display: 'block' }}>
                        Created On
                      </Typography>
                      <TextField
                        value={user.createdOn ? new Date(user.createdOn).toLocaleString() : 'N/A'}
                        fullWidth
                        disabled
                        size="small"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                          },
                        }}
                      />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', mb: 0.5, display: 'block' }}>
                        Updated By
                      </Typography>
                      <TextField
                        value={
                          user.updatedBy
                            ? (() => {
                                const updater = users.find((u) => u.id === user.updatedBy)
                                return updater ? `${updater.firstName} ${updater.lastName} (${updater.loginName})` : `User ${user.updatedBy}`
                              })()
                            : 'N/A'
                        }
                        fullWidth
                        disabled
                        size="small"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                          },
                        }}
                      />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', mb: 0.5, display: 'block' }}>
                        Updated On
                      </Typography>
                      <TextField
                        value={user.updatedOn ? new Date(user.updatedOn).toLocaleString() : 'N/A'}
                        fullWidth
                        disabled
                        size="small"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                          },
                        }}
                      />
                    </Box>
                  </Stack>
                </Box>
              )}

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
                  startIcon={saving ? undefined : <Save />}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                  }}
                >
                  {saving ? <CircularProgress size={20} color="inherit" /> : 'Save'}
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
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteSecondConfirmOpen, setDeleteSecondConfirmOpen] = useState(false)
  const [pendingDeleteRows, setPendingDeleteRows] = useState<GridRowSelectionModel>([])
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 25 })
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastSeverity, setToastSeverity] = useState<'success' | 'error'>('success')
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const dataGridContainerRef = useRef<HTMLDivElement>(null)
  const [columnOrder, setColumnOrder] = useState<string[]>([])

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

  const handleDeleteClick = useCallback(() => {
    if (selectedRows.length === 0) return

    // Check if admin user is in selection
    const adminUser = users.find((u) => u.loginName === 'admin' && selectedRows.includes(u.id))
    if (adminUser) {
      setError('Admin user cannot be deleted')
      setTimeout(() => setError(null), 5000)
      return
    }

    setPendingDeleteRows(selectedRows)
    if (selectedRows.length > 1) {
      // Multiple items: show first confirmation
      setDeleteConfirmOpen(true)
    } else {
      // Single item: show single confirmation
      setDeleteConfirmOpen(true)
    }
  }, [selectedRows, users])

  const performDelete = useCallback(async () => {
    if (pendingDeleteRows.length === 0) return

    try {
      setError(null)
      const deletePromises = pendingDeleteRows.map((id) =>
        apiFetch(`http://localhost:4000/users/${id}`, {
          method: 'DELETE',
        })
      )

      const results = await Promise.all(deletePromises)
      const failed = results.some((r) => !r.ok)

      if (failed) {
        throw new Error('Failed to delete some users')
      }

      setUsers((prevUsers) =>
        prevUsers.filter((u) => !pendingDeleteRows.includes(u.id))
      )
      setSelectedRows([])
      const deleteCount = pendingDeleteRows.length
      setPendingDeleteRows([])
      setToastMessage(`${deleteCount === 1 ? 'User' : `${deleteCount} users`} deleted successfully`)
      setToastSeverity('success')
      setToastOpen(true)
    } catch (error) {
      console.error('Error deleting users:', error)
      setError(error instanceof Error ? error.message : 'Failed to delete users')
    } finally {
      setDeleteConfirmOpen(false)
      setDeleteSecondConfirmOpen(false)
    }
  }, [pendingDeleteRows])

  const handleDeleteConfirm = useCallback(() => {
    if (pendingDeleteRows.length > 1) {
      // Multiple items: close first dialog, open second
      setDeleteConfirmOpen(false)
      setDeleteSecondConfirmOpen(true)
    } else {
      // Single item: proceed with delete
      performDelete()
    }
  }, [pendingDeleteRows, performDelete])

  const handleDeleteSecondConfirm = useCallback(() => {
    setDeleteSecondConfirmOpen(false)
    performDelete()
  }, [performDelete])

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false)
    setDeleteSecondConfirmOpen(false)
    setPendingDeleteRows([])
  }, [])

  const handleOptionsClick = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    setOptionsAnchor(event.currentTarget)
  }, [])

  useEffect(() => {
    if (!onFooterButtons) return

    onFooterButtons(
      <ButtonGroup 
        variant="outlined" 
        sx={{ 
          borderRadius: 2,
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          transition: 'all 0.3s ease',
        }}
      >
        <Button
          startIcon={<Add />}
          onClick={handleCreate}
          sx={{
            textTransform: 'none',
            borderRadius: '2px 0 0 2px',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            transition: 'all 0.3s ease',
            transform: 'scale(1)',
            '&:hover': {
              bgcolor: 'primary.dark',
              transform: 'scale(1.02)',
            },
            '&:disabled': {
              bgcolor: 'action.disabledBackground',
              color: 'action.disabled',
              transform: 'scale(1)',
            },
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
              transition: 'transform 0.3s ease',
            },
            '&:hover .MuiButton-startIcon': {
              transform: 'scale(1.1)',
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
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            transition: 'all 0.3s ease',
            transform: 'scale(1)',
            '&:hover:not(:disabled)': {
              bgcolor: 'primary.dark',
              transform: 'scale(1.02)',
            },
            '&:disabled': {
              bgcolor: 'action.disabledBackground',
              color: 'action.disabled',
              transform: 'scale(1)',
            },
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
              transition: 'transform 0.3s ease',
            },
            '&:hover:not(:disabled) .MuiButton-startIcon': {
              transform: 'scale(1.1)',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Edit
          </Box>
        </Button>
        <Button
          startIcon={<Delete />}
          onClick={handleDeleteClick}
          disabled={
            selectedRows.length === 0 ||
            users.some((u) => selectedRows.includes(u.id) && u.loginName === 'admin')
          }
          color="error"
          sx={{
            textTransform: 'none',
            borderRadius: 0,
            bgcolor: 'error.main',
            color: 'error.contrastText',
            transition: 'all 0.3s ease',
            transform: 'scale(1)',
            '&:hover:not(:disabled)': {
              bgcolor: 'error.dark',
              transform: 'scale(1.02)',
            },
            '&:disabled': {
              bgcolor: 'action.disabledBackground',
              color: 'action.disabled',
              transform: 'scale(1)',
            },
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
              transition: 'transform 0.3s ease',
            },
            '&:hover:not(:disabled) .MuiButton-startIcon': {
              transform: 'scale(1.1)',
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
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            transition: 'all 0.3s ease',
            transform: 'scale(1)',
            '&:not(:disabled)': {
              borderColor: 'primary.main',
            },
            '&:hover:not(:disabled)': {
              bgcolor: 'primary.dark',
              transform: 'scale(1.02)',
            },
            '&:disabled': {
              bgcolor: 'action.disabledBackground',
              color: 'action.disabled',
              transform: 'scale(1)',
            },
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
              transition: 'transform 0.3s ease',
            },
            '&:hover:not(:disabled) .MuiButton-startIcon': {
              transform: 'scale(1.1)',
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
  }, [onFooterButtons, selectedRows, users, isMobile, handleCreate, handleEdit, handleDeleteClick, handleOptionsClick])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [usersResponse, sitesResponse] = await Promise.all([
        apiFetch('http://localhost:4000/users'),
        apiFetch('http://localhost:4000/sites?all=true'),
      ])

      if (!usersResponse.ok) {
        const errorData = await usersResponse.json().catch(() => ({ message: 'Unknown error' }))
        throw new Error(errorData.message || `Failed to fetch users: ${usersResponse.status}`)
      }
      if (!sitesResponse.ok) {
        const errorData = await sitesResponse.json().catch(() => ({ message: 'Unknown error' }))
        throw new Error(errorData.message || `Failed to fetch sites: ${sitesResponse.status}`)
      }

      const [usersData, sitesData] = await Promise.all([
        usersResponse.json(),
        sitesResponse.json(),
      ])

      // Ensure users have site_ids array and site_id
      const usersWithSites = (usersData || []).map((user: any) => ({
        ...user,
        site_id: user.site_id || null,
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
      const response = await apiFetch(`http://localhost:4000/users/${newRow.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          loginName: newRow.loginName,
          firstName: newRow.firstName,
          lastName: newRow.lastName,
          email: newRow.email,
          site_id: newRow.site_id || null,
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
        site_id: updatedUser.site_id || null,
        site_ids: updatedUser.site_ids || (updatedUser.sites ? updatedUser.sites.map((s: Site) => s.id) : []),
      }
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userWithSites.id ? userWithSites : u))
      )
      setToastMessage('Data saved successfully')
      setToastSeverity('success')
      setToastOpen(true)
      return userWithSites
    } catch (error) {
      console.error('Error updating user:', error)
      throw error
    }
  }

  const handleSaveUser = async (userData: Omit<User, 'id' | 'sites'> & { password?: string }) => {
    if (isEditMode && editingUser) {
      // Update existing user
      const response = await apiFetch(`http://localhost:4000/users/${editingUser.id}`, {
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
        site_id: updatedUser.site_id || null,
        site_ids: updatedUser.site_ids || (updatedUser.sites ? updatedUser.sites.map((s: Site) => s.id) : []),
      }
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userWithSites.id ? userWithSites : u))
      )
      setToastMessage('User updated successfully')
      setToastSeverity('success')
      setToastOpen(true)
    } else {
      // Create new user
      const response = await apiFetch('http://localhost:4000/users', {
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
        site_id: createdUser.site_id || null,
        site_ids: createdUser.site_ids || (createdUser.sites ? createdUser.sites.map((s: Site) => s.id) : []),
      }
      setUsers((prevUsers) => [...prevUsers, userWithSites])
      setToastMessage('User created successfully')
      setToastSeverity('success')
      setToastOpen(true)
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

  // Context menu
  const {
    handleTouchStart,
    handleTouchEnd,
    handleTouchMove,
    handleContextMenu,
    ContextMenuComponent,
  } = useDataGridContextMenu({
    onCreate: handleCreate,
    onEdit: (rowId) => {
      const user = users.find((u) => u.id === rowId)
      if (user && user.loginName !== 'admin') {
        setEditingUser(user)
        setIsEditMode(true)
        setModalOpen(true)
      }
    },
    onDelete: (rowId) => {
      const user = users.find((u) => u.id === rowId)
      if (!user || user.loginName === 'admin') {
        setError('Admin user cannot be deleted')
        setTimeout(() => setError(null), 5000)
        return
      }
      setPendingDeleteRows([rowId] as GridRowSelectionModel)
      setDeleteConfirmOpen(true)
    },
  })

  // Add event listeners for context menu
  useEffect(() => {
    const container = dataGridContainerRef.current
    if (!container) return

    const handleContextMenuEvent = (e: MouseEvent) => {
      // Prevent default browser context menu
      e.preventDefault()
      e.stopPropagation()
      
      const target = e.target as HTMLElement
      const cell = target.closest('.MuiDataGrid-cell')
      if (cell) {
        const row = cell.closest('.MuiDataGrid-row')
        if (row) {
          // Try multiple methods to get row ID
          let rowId: number | null = null
          
          // Method 1: Check data-id attribute
          const dataId = row.getAttribute('data-id')
          if (dataId) {
            rowId = parseInt(dataId)
          }
          
          // Method 2: Extract from className (format: data-grid-row-{id})
          if (!rowId || isNaN(rowId)) {
            const classList = Array.from(row.classList)
            const rowClass = classList.find((cls) => cls.startsWith('data-grid-row-'))
            if (rowClass) {
              rowId = parseInt(rowClass.replace('data-grid-row-', ''))
            }
          }
          
          // Method 3: Get from aria-rowindex and find in DataGrid
          if ((!rowId || isNaN(rowId)) && row.hasAttribute('aria-rowindex')) {
            const rowIndex = parseInt(row.getAttribute('aria-rowindex') || '0')
            // Find the DataGrid and get row by index
            const dataGrid = container.querySelector('.MuiDataGrid-root')
            if (dataGrid) {
              // This is a fallback - we'll use the filtered users array
              const filteredUsers = users.filter((user) => {
                if (!searchTerm) return true
                const search = searchTerm.toLowerCase()
                return (
                  user.loginName.toLowerCase().includes(search) ||
                  user.firstName.toLowerCase().includes(search) ||
                  user.lastName.toLowerCase().includes(search) ||
                  user.email.toLowerCase().includes(search)
                )
              })
              // aria-rowindex is 1-based, but we need to account for header row
              if (rowIndex > 1 && rowIndex - 2 < filteredUsers.length) {
                rowId = filteredUsers[rowIndex - 2].id
              }
            }
          }
          
          if (rowId && !isNaN(rowId)) {
            handleContextMenu(e as any, rowId)
          } else {
            // If no row ID found, still show menu but without row-specific actions
            handleContextMenu(e as any, null)
          }
        } else {
          // Right-click outside a row - show menu without row-specific actions
          handleContextMenu(e as any, null)
        }
      } else {
        // Right-click outside a cell - show menu without row-specific actions
        handleContextMenu(e as any, null)
      }
    }


    const handleTouchStartEvent = (e: TouchEvent) => {
      const target = e.target as HTMLElement
      const cell = target.closest('.MuiDataGrid-cell')
      if (cell) {
        const row = cell.closest('.MuiDataGrid-row')
        if (row) {
          // Extract row ID from className (format: data-grid-row-{id})
          const classList = Array.from(row.classList)
          const rowClass = classList.find((cls) => cls.startsWith('data-grid-row-'))
          if (rowClass) {
            const rowId = parseInt(rowClass.replace('data-grid-row-', ''))
            if (!isNaN(rowId)) {
              // Prevent default to avoid interfering with DataGrid
              e.preventDefault()
              e.stopPropagation()
              handleTouchStart(e as any, rowId)
            }
          }
        }
      }
    }

    const handleTouchEndEvent = () => {
      handleTouchEnd()
    }

    const handleTouchMoveEvent = (e: TouchEvent) => {
      handleTouchMove(e as any)
    }

    // Use capture phase to catch events before DataGrid handles them
    container.addEventListener('contextmenu', handleContextMenuEvent, true)
    container.addEventListener('touchstart', handleTouchStartEvent, true)
    container.addEventListener('touchend', handleTouchEndEvent, true)
    container.addEventListener('touchmove', handleTouchMoveEvent, true)

    return () => {
      container.removeEventListener('contextmenu', handleContextMenuEvent, true)
      container.removeEventListener('touchstart', handleTouchStartEvent, true)
      container.removeEventListener('touchend', handleTouchEndEvent, true)
      container.removeEventListener('touchmove', handleTouchMoveEvent, true)
    }
  }, [handleTouchStart, handleTouchEnd, handleTouchMove, handleContextMenu, users, searchTerm])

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
      const response = await apiFetch(`http://localhost:4000/users/${userId}`, {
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

  const defaultColumns: GridColDef[] = [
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
      field: 'site_id',
      headerName: 'Default Site',
      width: 200,
      editable: (params) => params.row.loginName !== 'admin',
      valueGetter: (value, row) => row.site_id || null,
      renderCell: (params) => {
        // Don't show default site for admin users
        if (params.row.loginName === 'admin') {
          return null
        }
        
        const siteId = params.row.site_id
        if (!siteId) {
          return (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
              }}
            >
              <Typography variant="body2" color="text.secondary">
                No site
              </Typography>
            </Box>
          )
        }
        const site = sites.find((s) => s.id === siteId)
        if (!site) return null
        return (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
              py: 0.5,
            }}
          >
            <Chip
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
          </Box>
        )
      },
      renderEditCell: (params) => <SingleSiteEditCell {...params} sites={sites} />,
    },
    {
      field: 'site_ids',
      headerName: 'Site Access',
      width: 300,
      editable: (params) => params.row.loginName !== 'admin',
      valueGetter: (value, row) => row.site_ids || [],
      renderCell: (params) => {
        // Don't show site access for admin users
        if (params.row.loginName === 'admin') {
          return null
        }
        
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
      renderEditCell: (params) => <SiteAccessEditCell {...params} sites={sites} />,
    },
    {
      field: 'createdBy',
      headerName: 'Created By',
      width: 120,
      editable: false,
      valueGetter: (value, row) => {
        if (!row.createdBy) return null
        const creator = users.find((u) => u.id === row.createdBy)
        return creator ? `${creator.firstName} ${creator.lastName}` : `User ${row.createdBy}`
      },
    },
    {
      field: 'createdOn',
      headerName: 'Created On',
      width: 180,
      editable: false,
      valueGetter: (value, row) => {
        if (!row.createdOn) return null
        return new Date(row.createdOn).toLocaleString()
      },
    },
    {
      field: 'updatedBy',
      headerName: 'Updated By',
      width: 120,
      editable: false,
      valueGetter: (value, row) => {
        if (!row.updatedBy) return null
        const updater = users.find((u) => u.id === row.updatedBy)
        return updater ? `${updater.firstName} ${updater.lastName}` : `User ${row.updatedBy}`
      },
    },
    {
      field: 'updatedOn',
      headerName: 'Updated On',
      width: 180,
      editable: false,
      valueGetter: (value, row) => {
        if (!row.updatedOn) return null
        return new Date(row.updatedOn).toLocaleString()
      },
    },
  ]

  // Reorder columns based on columnOrder state
  const columns = columnOrder.length > 0
    ? columnOrder
        .map((field) => defaultColumns.find((col) => col.field === field))
        .filter((col): col is GridColDef => col !== undefined)
    : defaultColumns

  // Initialize column order on mount
  useEffect(() => {
    if (columnOrder.length === 0) {
      setColumnOrder(defaultColumns.map((col) => col.field))
    } else {
      // Ensure site_id is in the column order if it's missing
      if (!columnOrder.includes('site_id') && defaultColumns.some((col) => col.field === 'site_id')) {
        // Insert site_id before site_ids if site_ids exists, otherwise append
        const siteIdsIndex = columnOrder.indexOf('site_ids')
        if (siteIdsIndex >= 0) {
          const newOrder = [...columnOrder]
          newOrder.splice(siteIdsIndex, 0, 'site_id')
          setColumnOrder(newOrder)
        } else {
          setColumnOrder([...columnOrder, 'site_id'])
        }
      }
    }
  }, [])

  // Handle column reordering
  const handleColumnOrderChange = useCallback((newOrder: string[]) => {
    setColumnOrder(newOrder)
    // Persist to localStorage
    localStorage.setItem('userManagementColumnOrder', JSON.stringify(newOrder))
  }, [])

  // Load column order from localStorage on mount
  useEffect(() => {
    const savedOrder = localStorage.getItem('userManagementColumnOrder')
    if (savedOrder) {
      try {
        const parsed = JSON.parse(savedOrder) as string[]
        // Validate that all columns exist
        const validOrder = parsed.filter((field) => 
          defaultColumns.some((col) => col.field === field)
        )
        // Add any missing columns (including site_id if it's new)
        const missingColumns = defaultColumns
          .map((col) => col.field)
          .filter((field) => !validOrder.includes(field))
        if (validOrder.length > 0 || missingColumns.length > 0) {
          // Insert site_id before site_ids if both exist
          const siteIdsIndex = validOrder.indexOf('site_ids')
          const siteIdIndex = validOrder.indexOf('site_id')
          let finalOrder = [...validOrder, ...missingColumns]
          
          // If site_id is missing and site_ids exists, insert site_id before site_ids
          if (siteIdIndex === -1 && siteIdsIndex >= 0 && missingColumns.includes('site_id')) {
            finalOrder = [...validOrder]
            finalOrder.splice(siteIdsIndex, 0, 'site_id')
            // Add other missing columns
            missingColumns.filter(f => f !== 'site_id').forEach(f => finalOrder.push(f))
          }
          
          setColumnOrder(finalOrder)
        }
      } catch (e) {
        // Invalid JSON, use default
        setColumnOrder(defaultColumns.map((col) => col.field))
      }
    } else {
      // No saved order, use default
      setColumnOrder(defaultColumns.map((col) => col.field))
    }
  }, [])

  // Implement custom column drag and drop
  useEffect(() => {
    const container = dataGridContainerRef.current
    if (!container) return

    let draggedColumn: HTMLElement | null = null
    let draggedIndex = -1

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement
      const headerCell = target.closest('.MuiDataGrid-columnHeader')
      if (!headerCell) return

      draggedColumn = headerCell
      const field = headerCell.getAttribute('data-field')
      if (field) {
        draggedIndex = columnOrder.indexOf(field)
        if (draggedIndex === -1) return

        e.dataTransfer!.effectAllowed = 'move'
        e.dataTransfer!.setData('text/plain', field)
        headerCell.style.opacity = '0.5'
      }
    }

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault()
      e.dataTransfer!.dropEffect = 'move'

      const target = e.target as HTMLElement
      const headerCell = target.closest('.MuiDataGrid-columnHeader')
      if (!headerCell || headerCell === draggedColumn) return

      const field = headerCell.getAttribute('data-field')
      if (field) {
        const dropIndex = columnOrder.indexOf(field)
        if (dropIndex === -1 || dropIndex === draggedIndex) return

        // Visual feedback
        headerCell.style.borderLeft = '2px solid'
        headerCell.style.borderLeftColor = theme.palette.primary.main
      }
    }

    const handleDragLeave = (e: DragEvent) => {
      const target = e.target as HTMLElement
      const headerCell = target.closest('.MuiDataGrid-columnHeader')
      if (headerCell) {
        headerCell.style.borderLeft = ''
      }
    }

    const handleDrop = (e: DragEvent) => {
      e.preventDefault()

      const target = e.target as HTMLElement
      const headerCell = target.closest('.MuiDataGrid-columnHeader')
      if (!headerCell || !draggedColumn) return

      const dropField = headerCell.getAttribute('data-field')
      const dragField = draggedColumn.getAttribute('data-field')
      
      if (!dropField || !dragField || dropField === dragField) {
        draggedColumn.style.opacity = ''
        headerCell.style.borderLeft = ''
        draggedColumn = null
        return
      }

      const dropIndex = columnOrder.indexOf(dropField)
      const dragIndex = columnOrder.indexOf(dragField)

      if (dropIndex !== -1 && dragIndex !== -1) {
        const newOrder = [...columnOrder]
        newOrder.splice(dragIndex, 1)
        newOrder.splice(dropIndex, 0, dragField)
        handleColumnOrderChange(newOrder)
      }

      draggedColumn.style.opacity = ''
      headerCell.style.borderLeft = ''
      draggedColumn = null
    }

    const handleDragEnd = () => {
      if (draggedColumn) {
        draggedColumn.style.opacity = ''
      }
      draggedColumn = null
    }

    // Attach event listeners to column headers
    const setupHeaders = () => {
      const headers = container.querySelectorAll('.MuiDataGrid-columnHeader')
      headers.forEach((header) => {
        const field = header.getAttribute('data-field')
        if (field && field !== 'select') {
          const headerElement = header as HTMLElement
          headerElement.draggable = true
          headerElement.addEventListener('dragstart', handleDragStart as EventListener)
          headerElement.addEventListener('dragover', handleDragOver as EventListener)
          headerElement.addEventListener('dragleave', handleDragLeave as EventListener)
          headerElement.addEventListener('drop', handleDrop as EventListener)
          headerElement.addEventListener('dragend', handleDragEnd as EventListener)
          headerElement.style.cursor = 'grab'
        }
      })
    }

    // Setup headers after a short delay to ensure DataGrid has rendered
    const timeoutId = setTimeout(setupHeaders, 100)

    // Re-setup headers when columnOrder changes
    const observer = new MutationObserver(setupHeaders)
    observer.observe(container, { childList: true, subtree: true })

    return () => {
      clearTimeout(timeoutId)
      observer.disconnect()
      const headers = container.querySelectorAll('.MuiDataGrid-columnHeader')
      headers.forEach((header) => {
        header.removeEventListener('dragstart', handleDragStart as EventListener)
        header.removeEventListener('dragover', handleDragOver as EventListener)
        header.removeEventListener('dragleave', handleDragLeave as EventListener)
        header.removeEventListener('drop', handleDrop as EventListener)
        header.removeEventListener('dragend', handleDragEnd as EventListener)
      })
    }
  }, [columnOrder, handleColumnOrderChange, theme.palette.primary.main])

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

        <Paper 
          elevation={0} 
          ref={dataGridContainerRef}
          sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        >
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
                  row: {
                    className: (params: any) => `data-grid-row-${params.id}`,
                  },
                  baseSelect: {},
                }}
              onCellDoubleClick={(params) => {
                // Enable editing on double-click
                if (params.field === 'select') return
                
                const column = columns.find((col) => col.field === params.field)
                if (!column || !column.editable) return
                
                const isEditable = typeof column.editable === 'function' 
                  ? (column.editable as (params: any) => boolean)(params) 
                  : column.editable === true
                
                if (isEditable) {
                  params.api.startCellEditMode({ id: params.id, field: params.field })
                }
              }}
              onCellKeyDown={(params, event) => {
                // Handle TAB to move to next editable field
                if (event.key === 'Tab' && !event.shiftKey) {
                  event.preventDefault()
                  const currentField = params.field
                  const currentRowId = params.id
                  const editableColumns = columns.filter((col) => col.field !== 'select' && col.editable)
                  const currentIndex = editableColumns.findIndex((col) => col.field === currentField)
                  
                  if (currentIndex >= 0 && currentIndex < editableColumns.length - 1) {
                    // Move to next column in same row
                    const nextField = editableColumns[currentIndex + 1].field
                    params.api.stopCellEditMode({ id: currentRowId, field: currentField })
                    setTimeout(() => {
                      params.api.startCellEditMode({ id: currentRowId, field: nextField })
                    }, 0)
                  } else {
                    // Move to first column of next row
                    const nextRowId = users.findIndex((u) => u.id === currentRowId) + 1
                    if (nextRowId < users.length) {
                      const nextRow = users[nextRowId]
                      params.api.stopCellEditMode({ id: currentRowId, field: currentField })
                      setTimeout(() => {
                        params.api.startCellEditMode({ id: nextRow.id, field: editableColumns[0].field })
                      }, 0)
                    }
                  }
                } else if (event.key === 'Tab' && event.shiftKey) {
                  // Handle Shift+TAB to move to previous field
                  event.preventDefault()
                  const currentField = params.field
                  const currentRowId = params.id
                  const editableColumns = columns.filter((col) => col.field !== 'select' && col.editable)
                  const currentIndex = editableColumns.findIndex((col) => col.field === currentField)
                  
                  if (currentIndex > 0) {
                    // Move to previous column in same row
                    const prevField = editableColumns[currentIndex - 1].field
                    params.api.stopCellEditMode({ id: currentRowId, field: currentField })
                    setTimeout(() => {
                      params.api.startCellEditMode({ id: currentRowId, field: prevField })
                    }, 0)
                  } else {
                    // Move to last column of previous row
                    const prevRowId = users.findIndex((u) => u.id === currentRowId) - 1
                    if (prevRowId >= 0) {
                      const prevRow = users[prevRowId]
                      params.api.stopCellEditMode({ id: currentRowId, field: currentField })
                      setTimeout(() => {
                        params.api.startCellEditMode({ id: prevRow.id, field: editableColumns[editableColumns.length - 1].field })
                      }, 0)
                    }
                  }
                }
              }}
              sx={{
                border: 'none',
                '& .MuiDataGrid-cell:focus': {
                  outline: 'none',
                },
                '& .MuiDataGrid-cell:focus-within': {
                  outline: 'none',
                },
                '& .MuiDataGrid-columnHeaders': {
                  bgcolor: 'background.paper',
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                },
                '& .MuiDataGrid-row:hover': {
                  bgcolor: 'action.hover',
                },
              }}
              disableColumnMenu
              pagination
              pageSizeOptions={[10, 25, 50, 100]}
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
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
          users={users}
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
        {ContextMenuComponent}

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            {pendingDeleteRows.length > 1 ? 'Confirm Deletion' : 'Confirm Delete User'}
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              {pendingDeleteRows.length > 1
                ? `Are you sure you want to delete ${pendingDeleteRows.length} users? This action cannot be undone.`
                : 'Are you sure you want to delete this user? This action cannot be undone.'}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteCancel} color="inherit">
              Cancel
            </Button>
            <Button onClick={handleDeleteConfirm} color="error" variant="contained">
              {pendingDeleteRows.length > 1 ? 'Continue' : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Second Confirmation Dialog for Multiple Deletions */}
        <Dialog
          open={deleteSecondConfirmOpen}
          onClose={handleDeleteCancel}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Final Confirmation</DialogTitle>
          <DialogContent>
            <DialogContentText>
              You are about to delete {pendingDeleteRows.length} users. This action is permanent and cannot be undone. Are you absolutely sure?
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteCancel} color="inherit">
              Cancel
            </Button>
            <Button onClick={handleDeleteSecondConfirm} color="error" variant="contained">
              Yes, Delete All
            </Button>
          </DialogActions>
        </Dialog>

        {/* Toast Notification */}
        <Snackbar
          open={toastOpen}
          autoHideDuration={3000}
          onClose={() => setToastOpen(false)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          TransitionComponent={(props) => <Slide {...props} direction="left" />}
          sx={{
            '& .MuiSnackbar-root': {
              animation: 'slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            },
            '@keyframes slideInRight': {
              '0%': {
                transform: 'translateX(100%)',
                opacity: 0,
              },
              '100%': {
                transform: 'translateX(0)',
                opacity: 1,
              },
            },
          }}
        >
          <Alert
            onClose={() => setToastOpen(false)}
            severity={toastSeverity}
            sx={{
              width: '100%',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            }}
          >
            {toastMessage}
          </Alert>
        </Snackbar>
    </Box>
  )
}

export default UserManagement

