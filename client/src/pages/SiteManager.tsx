import { useState, useEffect, useRef, useCallback } from 'react'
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
} from '@mui/material'
import { keyframes } from '@mui/system'
import { Add, Delete, Edit, Close, Search } from '@mui/icons-material'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef, GridRenderEditCellParams, GridRowSelectionModel, GridRowParams } from '@mui/x-data-grid'

interface Site {
  id: number
  key: string
  name: string
  color: string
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

interface SiteModalProps {
  open: boolean
  site: Site | null
  isEdit: boolean
  onClose: () => void
  onSave: (site: Omit<Site, 'id'>) => Promise<void>
}

function SiteModal({ open, site, isEdit, onClose, onSave }: SiteModalProps) {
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

interface SiteManagerProps {
  onFooterButtons?: (buttons: React.ReactNode) => void
}

function SiteManager({ onFooterButtons }: SiteManagerProps = {}) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [sites, setSites] = useState<Site[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRows, setSelectedRows] = useState<GridRowSelectionModel>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSite, setEditingSite] = useState<Site | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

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
      const response = await fetch('http://localhost:4000/sites')
      if (!response.ok) throw new Error('Failed to fetch sites')
      const data = await response.json()
      setSites(data || [])
    } catch (error) {
      console.error('Error fetching sites:', error)
      setError(error instanceof Error ? error.message : 'Failed to load sites')
      setSites([])
    } finally {
      setLoading(false)
    }
  }

  const processRowUpdate = async (newRow: Site) => {
    try {
      const response = await fetch(`http://localhost:4000/sites/${newRow.id}`, {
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
      const response = await fetch(`http://localhost:4000/sites/${editingSite.id}`, {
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
    } else {
      // Create new site
      const response = await fetch('http://localhost:4000/sites', {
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

  const handleDelete = useCallback(async () => {
    if (selectedRows.length === 0) return

    try {
      setError(null)
      const deletePromises = selectedRows.map((id) =>
        fetch(`http://localhost:4000/sites/${id}`, {
          method: 'DELETE',
        })
      )

      const results = await Promise.all(deletePromises)
      const failed = results.some((r) => !r.ok)

      if (failed) {
        throw new Error('Failed to delete some sites')
      }

      setSites((prevSites) =>
        prevSites.filter((s) => !selectedRows.includes(s.id))
      )
      setSelectedRows([])
    } catch (error) {
      console.error('Error deleting sites:', error)
      setError(error instanceof Error ? error.message : 'Failed to delete sites')
    }
  }, [selectedRows])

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
          disabled={selectedRows.length !== 1}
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
          disabled={selectedRows.length === 0}
          color="error"
          sx={{
            textTransform: 'none',
            borderRadius: '0 2px 2px 0',
            '& .MuiButton-startIcon': {
              margin: isMobile ? 0 : '0 8px 0 -4px',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Delete {selectedRows.length > 0 && `(${selectedRows.length})`}
          </Box>
        </Button>
      </ButtonGroup>
    )

    return () => {
      if (onFooterButtons) {
        onFooterButtons(null)
      }
    }
  }, [onFooterButtons, selectedRows, isMobile, handleCreate, handleEdit, handleDelete])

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

          <Paper elevation={0} sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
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
                        {sites.length} {sites.length === 1 ? 'site' : 'sites'}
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

        <SiteModal
          open={modalOpen}
          site={editingSite}
          isEdit={isEditMode}
          onClose={() => {
            setModalOpen(false)
            setEditingSite(null)
            setIsEditMode(false)
          }}
          onSave={handleSaveSite}
        />
    </Box>
  )
}

export default SiteManager

