import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  ListItemText,
  Menu,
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
import type { GridColDef, GridRowSelectionModel, GridRowParams, GridRenderEditCellParams, GridPaginationModel } from '@mui/x-data-grid'
import { useDataGridContextMenu } from '../hooks/useDataGridContextMenu'

interface Site {
  id: number
  key: string
  name: string
  color: string
}

interface CostCenter {
  id: number
  key: string
  name: string
  remark: string | null
  site_id: number
  site_name?: string
  site_key?: string
  createdBy?: number | null
  createdOn?: string | null
  updatedBy?: number | null
  updatedOn?: string | null
}

interface User {
  id: number
  loginName: string
  firstName: string
  lastName: string
}

interface CostCenterManagerProps {
  onFooterButtons?: (buttons: React.ReactNode) => void
}

function SiteEditCell({ id, value, field, api, sites }: GridRenderEditCellParams & { sites: Site[] }) {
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

function CostCenterManager({ onFooterButtons }: CostCenterManagerProps = {}) {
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
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [costCenters, setCostCenters] = useState<CostCenter[]>([])
  const [sites, setSites] = useState<Site[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRows, setSelectedRows] = useState<GridRowSelectionModel>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCostCenter, setEditingCostCenter] = useState<CostCenter | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const dataGridContainerRef = useRef<HTMLDivElement>(null)
  const [columnOrder, setColumnOrder] = useState<string[]>(['select', 'key', 'name', 'remark', 'site_id', 'createdBy', 'createdOn', 'updatedBy', 'updatedOn'])
  const [optionsAnchor, setOptionsAnchor] = useState<null | HTMLElement>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteSecondConfirmOpen, setDeleteSecondConfirmOpen] = useState(false)
  const [pendingDeleteRows, setPendingDeleteRows] = useState<GridRowSelectionModel>([])
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastSeverity, setToastSeverity] = useState<'success' | 'error'>('success')
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 25 })

  useEffect(() => {
    fetchCostCenters()
    fetchSites()
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await apiFetch('http://localhost:4000/users')
      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }
      const data = await response.json()
      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching users:', err)
      setUsers([])
    }
  }

  const fetchCostCenters = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await apiFetch('http://localhost:4000/costcenters')
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }))
        const errorMessage = errorData.message || errorData.error || `Failed to fetch costcenters: ${response.status}`
        throw new Error(errorMessage)
      }
      const data = await response.json()
      setCostCenters(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching costcenters:', err)
      if (err instanceof TypeError && err.message.includes('fetch')) {
        setError('Unable to connect to server. Please ensure the server is running.')
      } else {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch costcenters'
        setError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchSites = async () => {
    try {
      const response = await apiFetch('http://localhost:4000/sites')
      if (!response.ok) {
        throw new Error('Failed to fetch sites')
      }
      const data = await response.json()
      setSites(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching sites:', err)
      setSites([])
    }
  }

  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus()
      setIsSearchFocused(true)
      const timer = setTimeout(() => setIsSearchFocused(false), 2000)
      return () => clearTimeout(timer)
    }
  }, [])

  const toggleRowSelection = useCallback((id: number) => {
    setSelectedRows((prev) => {
      if (Array.isArray(prev)) {
        if (prev.includes(id)) {
          return prev.filter((rowId) => rowId !== id)
        } else {
          return [...prev, id]
        }
      }
      return [id]
    })
  }, [])

  const handleRowClick = (params: GridRowParams) => {
    toggleRowSelection(params.row.id as number)
  }

  const handleCreate = useCallback(() => {
    setEditingCostCenter(null)
    setIsEditMode(false)
    setModalOpen(true)
  }, [])

  const handleEdit = useCallback(() => {
    if (selectedRows.length !== 1) return
    const costCenter = costCenters.find((cc) => cc.id === selectedRows[0])
    if (costCenter) {
      setEditingCostCenter(costCenter)
      setIsEditMode(true)
      setModalOpen(true)
    }
  }, [selectedRows, costCenters])

  const handleDeleteClick = useCallback(() => {
    if (selectedRows.length === 0) return

    setPendingDeleteRows(selectedRows)
    setDeleteConfirmOpen(true)
  }, [selectedRows])

  const performDelete = useCallback(async () => {
    if (pendingDeleteRows.length === 0) return

    try {
      setError(null)
      const deletePromises = (pendingDeleteRows as number[]).map((id) =>
        apiFetch(`http://localhost:4000/costcenters/${id}`, {
          method: 'DELETE',
        })
      )

      const results = await Promise.all(deletePromises)
      const failed = results.some((r) => !r.ok)

      if (failed) {
        throw new Error('Failed to delete some costcenters')
      }

      setCostCenters((prev) =>
        prev.filter((cc) => !pendingDeleteRows.includes(cc.id))
      )
      setSelectedRows([])
      const deleteCount = pendingDeleteRows.length
      setPendingDeleteRows([])
      setToastMessage(`${deleteCount === 1 ? 'Cost center' : `${deleteCount} cost centers`} deleted successfully`)
      setToastSeverity('success')
      setToastOpen(true)
    } catch (error) {
      console.error('Error deleting costcenters:', error)
      setError(error instanceof Error ? error.message : 'Failed to delete costcenters')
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

  const handleSave = async (formData: { key: string; name: string; remark: string; site_id: number }) => {
    try {
      setError(null)
      const url = isEditMode
        ? `http://localhost:4000/costcenters/${editingCostCenter?.id}`
        : 'http://localhost:4000/costcenters'
      const method = isEditMode ? 'PUT' : 'POST'

      const response = await apiFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to save costcenter')
      }

      const saved = await response.json()
      const site = sites.find(s => s.id === saved.site_id)
      
      if (isEditMode) {
        setCostCenters((prev) =>
          prev.map((cc) => (cc.id === saved.id ? { ...saved, site_name: site?.name, site_key: site?.key } : cc))
        )
      } else {
        setCostCenters((prev) => [...prev, { ...saved, site_name: site?.name, site_key: site?.key }])
      }

      // Set toast message before closing modal
      setToastMessage(isEditMode ? 'Cost center updated successfully' : 'Cost center created successfully')
      setToastSeverity('success')
      setToastOpen(true)

      // Close modal after a small delay to ensure toast state is set
      setTimeout(() => {
        setModalOpen(false)
        setEditingCostCenter(null)
        setIsEditMode(false)
      }, 100)
    } catch (error) {
      console.error('Error saving costcenter:', error)
      throw error
    }
  }

  const {
    ContextMenuComponent,
    handleContextMenu,
    handleClose,
    handleTouchStart,
    handleTouchEnd,
    handleTouchMove,
  } = useDataGridContextMenu({
    onCreate: handleCreate,
    onEdit: handleEdit,
    onDelete: (rowId) => {
      setPendingDeleteRows([rowId] as GridRowSelectionModel)
      setDeleteConfirmOpen(true)
    },
  })

  useEffect(() => {
    const container = dataGridContainerRef.current
    if (!container) return

    const handleContextMenuEvent = (e: MouseEvent) => {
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
              // This is a fallback - we'll use the filtered costcenters array
              const filteredCostCenters = costCenters.filter((cc) => {
                if (!searchTerm) return true
                const search = searchTerm.toLowerCase()
                return (
                  cc.key.toLowerCase().includes(search) ||
                  cc.name.toLowerCase().includes(search) ||
                  (cc.remark && cc.remark.toLowerCase().includes(search)) ||
                  (cc.site_name && cc.site_name.toLowerCase().includes(search))
                )
              })
              // aria-rowindex is 1-based, but we need to account for header row
              if (rowIndex > 1 && rowIndex - 2 < filteredCostCenters.length) {
                rowId = filteredCostCenters[rowIndex - 2].id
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
  }, [handleTouchStart, handleTouchEnd, handleTouchMove, handleContextMenu, costCenters, searchTerm])

  const selectedRowsRef = useRef<GridRowSelectionModel>(selectedRows)
  useEffect(() => {
    selectedRowsRef.current = selectedRows
  }, [selectedRows])

  const defaultColumns: GridColDef[] = useMemo(() => {
    return [
    {
      field: 'select',
      headerName: '',
      width: 50,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      disableReorder: false,
      renderCell: (params) => {
        const isSelected = Array.isArray(selectedRowsRef.current) && selectedRowsRef.current.includes(params.row.id)
        return (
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
                borderColor: isSelected ? 'primary.main' : 'divider',
                borderRadius: 1,
                bgcolor: isSelected ? 'primary.main' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                '&:hover': {
                  borderColor: 'primary.main',
                },
              }}
            >
              {isSelected && (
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
        )
      },
    },
    {
      field: 'key',
      headerName: 'Key',
      flex: 1,
      minWidth: 150,
      editable: true,
      disableReorder: false,
    },
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 200,
      editable: true,
      disableReorder: false,
    },
    {
      field: 'remark',
      headerName: 'Remark',
      flex: 1,
      minWidth: 200,
      editable: true,
      disableReorder: false,
    },
    {
      field: 'site_id',
      headerName: 'Site',
      width: 300,
      editable: true,
      disableReorder: false,
      valueGetter: (value, row) => row.site_id || null,
      renderCell: (params) => {
        if (!sites || sites.length === 0) {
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
                Loading...
              </Typography>
            </Box>
          )
        }
        const siteId = params.row?.site_id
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
            {site ? (
              <Chip
                key={site.id}
                label={site.key || 'Unknown'}
                size="small"
                sx={{
                  bgcolor: site.color || '#ccc',
                  color: '#fff',
                  height: 24,
                  fontSize: '0.75rem',
                  '& .MuiChip-label': {
                    px: 1,
                  },
                }}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                No site
              </Typography>
            )}
          </Box>
        )
      },
      renderEditCell: (params) => <SiteEditCell {...params} sites={sites} />,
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
  }, [toggleRowSelection, sites, users])

  const handleColumnOrderChange = useCallback((newOrder: string[]) => {
    setColumnOrder(newOrder)
    localStorage.setItem('costCenterManagerColumnOrder', JSON.stringify(newOrder))
  }, [])

  useEffect(() => {
    const savedOrder = localStorage.getItem('costCenterManagerColumnOrder')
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
    } else {
      // No saved order, use all default columns
      setColumnOrder(defaultColumns.map((col) => col.field))
    }
  }, [defaultColumns])

  const columns = useMemo(() => {
    if (columnOrder.length === 0) {
      return defaultColumns
    }
    return columnOrder
      .map((field) => defaultColumns.find((col) => col.field === field))
      .filter((col): col is GridColDef => col !== undefined)
  }, [columnOrder, defaultColumns])

  useEffect(() => {
    const container = dataGridContainerRef.current
    if (!container) return

    let draggedColumn: HTMLElement | null = null

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement
      const headerCell = target.closest('.MuiDataGrid-columnHeader')
      if (!headerCell) return

      draggedColumn = headerCell
      const field = headerCell.getAttribute('data-field')
      if (field) {
        const draggedIndex = columnOrder.indexOf(field)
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
        const draggedIndex = draggedColumn ? columnOrder.indexOf(draggedColumn.getAttribute('data-field') || '') : -1
        if (dropIndex === -1 || dropIndex === draggedIndex) return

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

    const timeoutId = setTimeout(setupHeaders, 100)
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

  const processRowUpdate = async (newRow: CostCenter) => {
    try {
      const response = await apiFetch(`http://localhost:4000/costcenters/${newRow.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          key: newRow.key,
          name: newRow.name,
          remark: newRow.remark || null,
          site_id: newRow.site_id,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to update costcenter')
      }

      const updated = await response.json()
      const site = sites.find(s => s.id === updated.site_id)
      setToastMessage('Data saved successfully')
      setToastSeverity('success')
      setToastOpen(true)
      return { ...updated, site_name: site?.name, site_key: site?.key }
    } catch (error) {
      console.error('Error updating costcenter:', error)
      throw error
    }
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
            Cost Center Manager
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
              rows={costCenters.filter((cc) => {
                if (!searchTerm) return true
                const search = searchTerm.toLowerCase()
                return (
                  cc.key.toLowerCase().includes(search) ||
                  cc.name.toLowerCase().includes(search) ||
                  (cc.remark && cc.remark.toLowerCase().includes(search)) ||
                  (cc.site_name && cc.site_name.toLowerCase().includes(search))
                )
              })}
              columns={columns}
              loading={loading}
              processRowUpdate={processRowUpdate}
              onProcessRowUpdateError={(error) => {
                console.error('Row update error:', error)
                setError(error instanceof Error ? error.message : 'Failed to update costcenter')
              }}
              getRowId={(row) => row.id}
              onRowClick={handleRowClick}
              slotProps={{
                row: {
                  className: (params: any) => `data-grid-row-${params.id}`,
                },
              }}
              onCellDoubleClick={(params) => {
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
                if (event.key === 'Tab' && !event.shiftKey) {
                  event.preventDefault()
                  const currentField = params.field
                  const currentRowId = params.id
                  const editableColumns = columns.filter((col) => col.field !== 'select' && col.editable)
                  const currentIndex = editableColumns.findIndex((col) => col.field === currentField)
                  
                  if (currentIndex >= 0 && currentIndex < editableColumns.length - 1) {
                    const nextField = editableColumns[currentIndex + 1].field
                    params.api.stopCellEditMode({ id: currentRowId, field: currentField })
                    setTimeout(() => {
                      params.api.startCellEditMode({ id: currentRowId, field: nextField })
                    }, 0)
                  } else {
                    const nextRowId = costCenters.findIndex((cc) => cc.id === currentRowId) + 1
                    if (nextRowId < costCenters.length) {
                      const nextRow = costCenters[nextRowId]
                      params.api.stopCellEditMode({ id: currentRowId, field: currentField })
                      setTimeout(() => {
                        params.api.startCellEditMode({ id: nextRow.id, field: editableColumns[0].field })
                      }, 0)
                    }
                  }
                } else if (event.key === 'Tab' && event.shiftKey) {
                  event.preventDefault()
                  const currentField = params.field
                  const currentRowId = params.id
                  const editableColumns = columns.filter((col) => col.field !== 'select' && col.editable)
                  const currentIndex = editableColumns.findIndex((col) => col.field === currentField)
                  
                  if (currentIndex > 0) {
                    const prevField = editableColumns[currentIndex - 1].field
                    params.api.stopCellEditMode({ id: currentRowId, field: currentField })
                    setTimeout(() => {
                      params.api.startCellEditMode({ id: currentRowId, field: prevField })
                    }, 0)
                  } else {
                    const prevRowId = costCenters.findIndex((cc) => cc.id === currentRowId) - 1
                    if (prevRowId >= 0) {
                      const prevRow = costCenters[prevRowId]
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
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
            onClick={() => setModalOpen(false)}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
            }}
          >
            <Close />
          </IconButton>

          <CostCenterForm
            costCenter={editingCostCenter}
            sites={sites}
            users={users}
            onSave={handleSave}
            onCancel={() => setModalOpen(false)}
          />
        </Paper>
      </Modal>

      {ContextMenuComponent}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={handleDeleteCancel}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {pendingDeleteRows.length > 1 ? 'Confirm Deletion' : 'Confirm Delete Cost Center'}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {pendingDeleteRows.length > 1
              ? `Are you sure you want to delete ${pendingDeleteRows.length} cost centers? This action cannot be undone.`
              : 'Are you sure you want to delete this cost center? This action cannot be undone.'}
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
            You are about to delete {pendingDeleteRows.length} cost centers. This action is permanent and cannot be undone. Are you absolutely sure?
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

interface CostCenterFormProps {
  costCenter: CostCenter | null
  sites: Site[]
  users: User[]
  onSave: (data: { key: string; name: string; remark: string; site_id: number }) => Promise<void>
  onCancel: () => void
}

function CostCenterForm({ costCenter, sites, users, onSave, onCancel }: CostCenterFormProps) {
  // Get current user's default site (site_id) from localStorage
  const getDefaultSiteId = useCallback(() => {
    try {
      const userStr = localStorage.getItem('user')
      if (userStr) {
        const user = JSON.parse(userStr)
        if (user.site_id) {
          // Verify the site exists in the sites list
          const siteExists = sites.some(s => s.id === user.site_id)
          if (siteExists) {
            return user.site_id
          }
        }
      }
    } catch (e) {
      console.error('Error getting user default site:', e)
    }
    // Fallback to first site if no default site is set
    return sites[0]?.id || 0
  }, [sites])

  const [formData, setFormData] = useState({ key: '', name: '', remark: '', site_id: sites[0]?.id || 0 })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (costCenter) {
      setFormData({
        key: costCenter.key,
        name: costCenter.name,
        remark: costCenter.remark || '',
        site_id: costCenter.site_id,
      })
    } else {
      setFormData({
        key: '',
        name: '',
        remark: '',
        site_id: getDefaultSiteId(),
      })
    }
    setError(null)
  }, [costCenter, sites, getDefaultSiteId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.key || !formData.name || !formData.site_id) {
      setError('Key, name, and site are required')
      return
    }

    try {
      setSaving(true)
      setError(null)
      await onSave({
        key: formData.key,
        name: formData.name,
        remark: formData.remark,
        site_id: formData.site_id,
      })
      onCancel()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save cost center')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h5" sx={{ fontWeight: 600 }}>
        {costCenter ? 'Edit Cost Center' : 'Create Cost Center'}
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

          <TextField
            label="Remark"
            value={formData.remark}
            onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
            multiline
            rows={3}
            fullWidth
            disabled={saving}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
              },
            }}
          />

          <FormControl fullWidth required disabled={saving}>
            <InputLabel>Site</InputLabel>
            <Select
              value={formData.site_id}
              onChange={(e) => setFormData({ ...formData, site_id: e.target.value as number })}
              label="Site"
              sx={{
                borderRadius: 2,
                '& .MuiOutlinedInput-notchedOutline': {
                  borderRadius: 2,
                },
              }}
            >
              {sites.map((site) => (
                <MenuItem key={site.id} value={site.id}>
                  {site.name} ({site.key})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Audit fields - read-only, only shown when editing */}
          {costCenter && (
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
                      costCenter.createdBy
                        ? (() => {
                            const creator = users.find((u) => u.id === costCenter.createdBy)
                            return creator ? `${creator.firstName} ${creator.lastName} (${creator.loginName})` : `User ${costCenter.createdBy}`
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
                    value={costCenter.createdOn ? new Date(costCenter.createdOn).toLocaleString() : 'N/A'}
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
                      costCenter.updatedBy
                        ? (() => {
                            const updater = users.find((u) => u.id === costCenter.updatedBy)
                            return updater ? `${updater.firstName} ${updater.lastName} (${updater.loginName})` : `User ${costCenter.updatedBy}`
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
                    value={costCenter.updatedOn ? new Date(costCenter.updatedOn).toLocaleString() : 'N/A'}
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

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button
              onClick={onCancel}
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
              disabled={saving || !formData.key || !formData.name || !formData.site_id}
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
  )
}

export default CostCenterManager

