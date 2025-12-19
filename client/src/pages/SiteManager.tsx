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
  Modal,
  TextField,
  Stack,
  IconButton,
  CircularProgress,
  useTheme,
  useMediaQuery,
  InputAdornment,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Snackbar,
  Slide,
} from '@mui/material'
import { keyframes } from '@mui/system'
import { Add, Delete, Edit, Close, Search, MoreVert, Save } from '@mui/icons-material'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef, GridRenderEditCellParams, GridRowSelectionModel, GridRowParams, GridPaginationModel } from '@mui/x-data-grid'
import { useDataGridContextMenu } from '../hooks/useDataGridContextMenu'

interface Site {
  id: number
  key: string
  name: string
  color: string
  createdBy?: number | null
  createdOn?: string | null
  updatedBy?: number | null
  updatedOn?: string | null
}

function ColorEditCell({ id, value, field, api }: GridRenderEditCellParams) {
  const colorInputRef = useRef<HTMLInputElement>(null)
  const textInputRef = useRef<HTMLInputElement>(null)

  const handleChange = (newValue: string) => {
    api.setEditCellValue({ id, field, value: newValue })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab') {
      // Let DataGrid handle tab navigation
      // Just stop edit mode and the grid will move to next/previous cell
      if (textInputRef.current === document.activeElement) {
        api.stopCellEditMode({ id, field })
      }
    }
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        gap: 1,
        px: 1,
      }}
    >
      <Box
        component="input"
        type="color"
        ref={colorInputRef}
        value={value || '#000000'}
        onChange={(e) => handleChange(e.target.value)}
        sx={{
          width: 40,
          height: 40,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
          cursor: 'pointer',
          padding: 0,
          '&::-webkit-color-swatch-wrapper': {
            padding: 0,
          },
          '&::-webkit-color-swatch': {
            border: 'none',
            borderRadius: 1,
          },
        }}
      />
      <Box
        component="input"
        type="text"
        ref={textInputRef}
        value={value || ''}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onClick={() => colorInputRef.current?.click()}
        placeholder="#000000"
        style={{
          flex: 1,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          fontSize: '0.875rem',
          cursor: 'pointer',
          width: '100%',
        }}
      />
    </Box>
  )
}

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
}

interface SiteModalProps {
  open: boolean
  site: Site | null
  isEdit: boolean
  users: User[]
  onClose: () => void
  onSave: (site: Omit<Site, 'id'>) => Promise<void>
}

function SiteModal({ open, site, isEdit, users, onClose, onSave }: SiteModalProps) {
  const [formData, setFormData] = useState({ key: '', name: '', color: '#1f6feb' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const colorInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (site && isEdit) {
      setFormData({ key: site.key, name: site.name, color: site.color })
    } else {
      setFormData({ key: '', name: '', color: '#1f6feb' })
    }
    setError(null)
  }, [site, isEdit, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.key || !formData.name || !formData.color) {
      setError('All fields are required')
      return
    }

    try {
      setSaving(true)
      setError(null)
      await onSave(formData)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save site')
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
          width: { xs: '90%', sm: 500 },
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
            {isEdit ? 'Edit Site' : 'Create Site'}
          </Typography>

          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={3}>
              <TextField
                label="Key"
                value={formData.key}
                onChange={(e) => setFormData({ ...formData, key: e.target.value })}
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
                label="Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                fullWidth
                required
                disabled={saving}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600, mb: 1, display: 'block' }}>
                  Color
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    component="input"
                    type="color"
                    ref={colorInputRef}
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    disabled={saving}
                    sx={{
                      width: 60,
                      height: 60,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 2,
                      cursor: 'pointer',
                      padding: 0,
                      '&::-webkit-color-swatch-wrapper': {
                        padding: 0,
                      },
                      '&::-webkit-color-swatch': {
                        border: 'none',
                        borderRadius: 2,
                      },
                    }}
                  />
                  <TextField
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    onClick={() => colorInputRef.current?.click()}
                    placeholder="#000000"
                    disabled={saving}
                    fullWidth
                    sx={{
                      cursor: 'pointer',
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                      },
                    }}
                  />
                </Box>
              </Box>

              {/* Audit fields - read-only, only shown when editing */}
              {isEdit && site && (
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
                          site.createdBy
                            ? (() => {
                                const creator = users.find((u) => u.id === site.createdBy)
                                return creator ? `${creator.firstName} ${creator.lastName} (${creator.loginName})` : `User ${site.createdBy}`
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
                        value={site.createdOn ? new Date(site.createdOn).toLocaleString() : 'N/A'}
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
                          site.updatedBy
                            ? (() => {
                                const updater = users.find((u) => u.id === site.updatedBy)
                                return updater ? `${updater.firstName} ${updater.lastName} (${updater.loginName})` : `User ${site.updatedBy}`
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
                        value={site.updatedOn ? new Date(site.updatedOn).toLocaleString() : 'N/A'}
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
                  disabled={saving || !formData.key || !formData.name || !formData.color}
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

interface SiteManagerProps {
  onFooterButtons?: (buttons: React.ReactNode) => void
}

function SiteManager({ onFooterButtons }: SiteManagerProps = {}) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [sites, setSites] = useState<Site[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRows, setSelectedRows] = useState<GridRowSelectionModel>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSite, setEditingSite] = useState<Site | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const dataGridContainerRef = useRef<HTMLDivElement>(null)
  const [columnOrder, setColumnOrder] = useState<string[]>(['select', 'name', 'key', 'color', 'createdBy', 'createdOn', 'updatedBy', 'updatedOn'])
  const [optionsAnchor, setOptionsAnchor] = useState<null | HTMLElement>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteSecondConfirmOpen, setDeleteSecondConfirmOpen] = useState(false)
  const [pendingDeleteRows, setPendingDeleteRows] = useState<GridRowSelectionModel>([])
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 25 })
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastSeverity, setToastSeverity] = useState<'success' | 'error'>('success')

  useEffect(() => {
    fetchSites()
  }, [])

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

  const fetchSites = async () => {
    try {
      setLoading(true)
      setError(null)
      const [sitesResponse, usersResponse] = await Promise.all([
        apiFetch('http://localhost:4000/sites'),
        apiFetch('http://localhost:4000/users'),
      ])
      if (!sitesResponse.ok) throw new Error('Failed to fetch sites')
      if (!usersResponse.ok) throw new Error('Failed to fetch users')
      const [sitesData, usersData] = await Promise.all([
        sitesResponse.json(),
        usersResponse.json(),
      ])
      setSites(sitesData || [])
      setUsers(usersData || [])
    } catch (error) {
      console.error('Error fetching data:', error)
      setError(error instanceof Error ? error.message : 'Failed to load data')
      setSites([])
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  const processRowUpdate = async (newRow: Site) => {
    try {
      const response = await apiFetch(`http://localhost:4000/sites/${newRow.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          key: newRow.key,
          name: newRow.name,
          color: newRow.color,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to update site')
      }

      const updatedSite = await response.json()
      setSites((prevSites) =>
        prevSites.map((s) => (s.id === updatedSite.id ? updatedSite : s))
      )
      setToastMessage('Data saved successfully')
      setToastSeverity('success')
      setToastOpen(true)
      return updatedSite
    } catch (error) {
      console.error('Error updating site:', error)
      throw error
    }
  }

  const handleCreate = useCallback(() => {
    setEditingSite(null)
    setIsEditMode(false)
    setModalOpen(true)
  }, [])

  const handleEdit = useCallback(() => {
    if (selectedRows.length !== 1) return
    const site = sites.find((s) => s.id === selectedRows[0])
    if (site) {
      setEditingSite(site)
      setIsEditMode(true)
      setModalOpen(true)
    }
  }, [selectedRows, sites])

  const handleSaveSite = async (siteData: Omit<Site, 'id'>) => {
    if (isEditMode && editingSite) {
      // Update existing site
      const response = await apiFetch(`http://localhost:4000/sites/${editingSite.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(siteData),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to update site')
      }

      const updatedSite = await response.json()
      setSites((prevSites) =>
        prevSites.map((s) => (s.id === updatedSite.id ? updatedSite : s))
      )
      setToastMessage('Site updated successfully')
      setToastSeverity('success')
      setToastOpen(true)
    } else {
      // Create new site
      const response = await apiFetch('http://localhost:4000/sites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(siteData),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to create site')
      }

      const createdSite = await response.json()
      setSites((prevSites) => [...prevSites, createdSite])
      setToastMessage('Site created successfully')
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
      const site = sites.find((s) => s.id === rowId)
      if (site) {
        setEditingSite(site)
        setIsEditMode(true)
        setModalOpen(true)
      }
    },
    onDelete: (rowId) => {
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
              // This is a fallback - we'll use the filtered sites array
              const filteredSites = sites.filter((site) => {
                if (!searchTerm) return true
                const search = searchTerm.toLowerCase()
                return (
                  site.name.toLowerCase().includes(search) ||
                  site.key.toLowerCase().includes(search)
                )
              })
              // aria-rowindex is 1-based, but we need to account for header row
              if (rowIndex > 1 && rowIndex - 2 < filteredSites.length) {
                rowId = filteredSites[rowIndex - 2].id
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
  }, [handleTouchStart, handleTouchEnd, handleTouchMove, handleContextMenu, sites, searchTerm])

  const handleDeleteClick = useCallback(() => {
    if (selectedRows.length === 0) return

    setPendingDeleteRows(selectedRows)
    setDeleteConfirmOpen(true)
  }, [selectedRows])

  const performDelete = useCallback(async () => {
    if (pendingDeleteRows.length === 0) return

    try {
      setError(null)
      const deletePromises = pendingDeleteRows.map((id) =>
        apiFetch(`http://localhost:4000/sites/${id}`, {
          method: 'DELETE',
        })
      )

      const results = await Promise.all(deletePromises)
      const failed = results.some((r) => !r.ok)

      if (failed) {
        throw new Error('Failed to delete some sites')
      }

      setSites((prevSites) =>
        prevSites.filter((s) => !pendingDeleteRows.includes(s.id))
      )
      setSelectedRows([])
      const deleteCount = pendingDeleteRows.length
      setPendingDeleteRows([])
      setToastMessage(`${deleteCount === 1 ? 'Site' : `${deleteCount} sites`} deleted successfully`)
      setToastSeverity('success')
      setToastOpen(true)
    } catch (error) {
      console.error('Error deleting sites:', error)
      setError(error instanceof Error ? error.message : 'Failed to delete sites')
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

  const handleOptionsClose = () => {
    setOptionsAnchor(null)
  }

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
          disabled={selectedRows.length !== 1}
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
          disabled={selectedRows.length === 0}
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
  }, [onFooterButtons, selectedRows, isMobile, handleCreate, handleEdit, handleDeleteClick, handleOptionsClick])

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
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 200,
      editable: true,
    },
    {
      field: 'key',
      headerName: 'Key',
      flex: 1,
      minWidth: 150,
      editable: true,
    },
    {
      field: 'color',
      headerName: 'Color',
      width: 200,
      align: 'center',
      headerAlign: 'center',
      editable: true,
      renderCell: (params) => (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%',
          }}
        >
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: 1,
              bgcolor: params.value,
              border: '1px solid',
              borderColor: 'divider',
            }}
          />
        </Box>
      ),
      renderEditCell: (params) => <ColorEditCell {...params} />,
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
    }
  }, [])

  // Handle column reordering
  const handleColumnOrderChange = useCallback((newOrder: string[]) => {
    setColumnOrder(newOrder)
    // Persist to localStorage
    localStorage.setItem('siteManagerColumnOrder', JSON.stringify(newOrder))
  }, [])

  // Load column order from localStorage on mount
  useEffect(() => {
    const savedOrder = localStorage.getItem('siteManagerColumnOrder')
    if (savedOrder) {
      try {
        const parsed = JSON.parse(savedOrder) as string[]
        // Validate that all columns exist
        const validOrder = parsed.filter((field) => 
          defaultColumns.some((col) => col.field === field)
        )
        // Add any missing columns
        const missingColumns = defaultColumns
          .map((col) => col.field)
          .filter((field) => !validOrder.includes(field))
        if (validOrder.length > 0 || missingColumns.length > 0) {
          setColumnOrder([...validOrder, ...missingColumns])
        }
      } catch (e) {
        // Invalid JSON, use default
        setColumnOrder(defaultColumns.map((col) => col.field))
      }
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
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Site Manager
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
                rows={sites.filter((site) => {
                  if (!searchTerm) return true
                  const search = searchTerm.toLowerCase()
                  return (
                    site.name.toLowerCase().includes(search) ||
                    site.key.toLowerCase().includes(search)
                  )
                })}
                columns={columns}
                loading={loading}
                processRowUpdate={processRowUpdate}
                onProcessRowUpdateError={(error) => {
                  console.error('Row update error:', error)
                  setError(error instanceof Error ? error.message : 'Failed to update site')
                }}
                getRowId={(row) => row.id}
                onRowClick={handleRowClick}
                slotProps={{
                  row: {
                    className: (params: any) => `data-grid-row-${params.id}`,
                  },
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
                slotProps={{
                  baseSelect: {
                    autoFocus: false,
                  },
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
                      const nextRowId = sites.findIndex((s) => s.id === currentRowId) + 1
                      if (nextRowId < sites.length) {
                        const nextRow = sites[nextRowId]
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
                      const prevRowId = sites.findIndex((s) => s.id === currentRowId) - 1
                      if (prevRowId >= 0) {
                        const prevRow = sites[prevRowId]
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

        <SiteModal
          open={modalOpen}
          site={editingSite}
          isEdit={isEditMode}
          users={users}
          onClose={() => {
            setModalOpen(false)
            setEditingSite(null)
            setIsEditMode(false)
          }}
          onSave={handleSaveSite}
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
            {pendingDeleteRows.length > 1 ? 'Confirm Deletion' : 'Confirm Delete Site'}
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              {pendingDeleteRows.length > 1
                ? `Are you sure you want to delete ${pendingDeleteRows.length} sites? This action cannot be undone.`
                : 'Are you sure you want to delete this site? This action cannot be undone.'}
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
              You are about to delete {pendingDeleteRows.length} sites. This action is permanent and cannot be undone. Are you absolutely sure?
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
          <MenuItem onClick={handleOptionsClose}>
            <Typography variant="body2">Option 1</Typography>
          </MenuItem>
          <MenuItem onClick={handleOptionsClose}>
            <Typography variant="body2">Option 2</Typography>
          </MenuItem>
        </Menu>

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
          <MenuItem onClick={handleOptionsClose}>
            <Typography variant="body2">Option 1</Typography>
          </MenuItem>
          <MenuItem onClick={handleOptionsClose}>
            <Typography variant="body2">Option 2</Typography>
          </MenuItem>
        </Menu>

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

export default SiteManager

