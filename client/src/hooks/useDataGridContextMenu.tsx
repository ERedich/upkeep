import { useState, useRef, useEffect, useCallback } from 'react'
import { Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material'
import { Add, Edit, Delete } from '@mui/icons-material'

interface ContextMenuOption {
  label: string
  icon?: React.ReactNode
  onClick: () => void
  disabled?: boolean
}

interface UseDataGridContextMenuOptions {
  onCreate?: () => void
  onEdit?: (rowId: number) => void
  onDelete?: (rowId: number) => void
  customOptions?: ContextMenuOption[]
}

export const useDataGridContextMenu = (options: UseDataGridContextMenuOptions = {}) => {
  const { onCreate, onEdit, onDelete, customOptions = [] } = options
  const [contextMenu, setContextMenu] = useState<{
    mouseX: number
    mouseY: number
    rowId: number | null
  } | null>(null)
  const pressTimerRef = useRef<NodeJS.Timeout | null>(null)
  const pressStartRef = useRef<{ x: number; y: number; rowId: number | null } | null>(null)
  const menuOpenTimeRef = useRef<number | null>(null)

  const handleContextMenu = useCallback((event: React.MouseEvent | React.TouchEvent, rowId: number | null = null) => {
    event.preventDefault()
    const clientX = 'touches' in event ? event.touches[0].clientX : event.clientX
    const clientY = 'touches' in event ? event.touches[0].clientY : event.clientY

    menuOpenTimeRef.current = Date.now()
    setContextMenu({
      mouseX: clientX,
      mouseY: clientY,
      rowId,
    })
  }, [])

  const handleMouseDown = useCallback((event: React.MouseEvent, rowId: number | null = null) => {
    // Only handle left mouse button
    if (event.button !== 0) return

    const clientX = event.clientX
    const clientY = event.clientY
    pressStartRef.current = { x: clientX, y: clientY, rowId }

    pressTimerRef.current = setTimeout(() => {
      if (pressStartRef.current) {
        menuOpenTimeRef.current = Date.now()
        setContextMenu({
          mouseX: pressStartRef.current.x,
          mouseY: pressStartRef.current.y,
          rowId: pressStartRef.current.rowId,
        })
      }
    }, 500) // 500ms hold
  }, [])

  const handleMouseUp = useCallback(() => {
    // Only clear the timer if menu is not already open
    // Once menu is open, mouseup should not close it
    if (contextMenu === null && pressTimerRef.current) {
      clearTimeout(pressTimerRef.current)
      pressTimerRef.current = null
    }
    // Only reset pressStart if menu is not open
    if (contextMenu === null) {
      pressStartRef.current = null
    }
  }, [contextMenu])

  const handleMouseMove = useCallback((event: React.MouseEvent) => {
    if (pressStartRef.current && pressTimerRef.current) {
      const deltaX = Math.abs(event.clientX - pressStartRef.current.x)
      const deltaY = Math.abs(event.clientY - pressStartRef.current.y)
      // If moved more than 10px, cancel the press
      if (deltaX > 10 || deltaY > 10) {
        handleMouseUp()
      }
    }
  }, [handleMouseUp])

  const handleTouchStart = useCallback((event: React.TouchEvent, rowId: number | null = null) => {
    const touch = event.touches[0]
    const clientX = touch.clientX
    const clientY = touch.clientY
    pressStartRef.current = { x: clientX, y: clientY, rowId }

    pressTimerRef.current = setTimeout(() => {
      if (pressStartRef.current) {
        menuOpenTimeRef.current = Date.now()
        setContextMenu({
          mouseX: pressStartRef.current.x,
          mouseY: pressStartRef.current.y,
          rowId: pressStartRef.current.rowId,
        })
      }
    }, 500) // 500ms hold
  }, [])

  const handleTouchEnd = useCallback(() => {
    // Only clear the timer if menu is not already open
    // Once menu is open, touchend should not close it
    if (contextMenu === null && pressTimerRef.current) {
      clearTimeout(pressTimerRef.current)
      pressTimerRef.current = null
    }
    // Only reset pressStart if menu is not open
    if (contextMenu === null) {
      pressStartRef.current = null
    }
  }, [contextMenu])

  const handleTouchMove = useCallback((event: React.TouchEvent) => {
    if (pressStartRef.current && pressTimerRef.current) {
      const touch = event.touches[0]
      const deltaX = Math.abs(touch.clientX - pressStartRef.current.x)
      const deltaY = Math.abs(touch.clientY - pressStartRef.current.y)
      // If moved more than 10px, cancel the press
      if (deltaX > 10 || deltaY > 10) {
        handleTouchEnd()
      }
    }
  }, [handleTouchEnd])

  const handleClose = useCallback(() => {
    setContextMenu(null)
  }, [])

  // Close menu when clicking anywhere
  useEffect(() => {
    if (!contextMenu) {
      menuOpenTimeRef.current = null
      return
    }

    const handleClick = (e: MouseEvent | TouchEvent) => {
      // Don't close if menu was just opened (within 200ms) - prevents immediate closing on mouseup
      if (menuOpenTimeRef.current && Date.now() - menuOpenTimeRef.current < 200) {
        return
      }
      
      // Don't close if clicking on the menu itself
      const target = e.target as HTMLElement
      if (target.closest('.MuiMenu-root') || target.closest('.MuiPaper-root')) {
        return
      }
      
      handleClose()
    }

    // Use capture phase to catch all clicks
    document.addEventListener('click', handleClick as EventListener, true)
    document.addEventListener('touchstart', handleClick as EventListener, true)

    return () => {
      document.removeEventListener('click', handleClick as EventListener, true)
      document.removeEventListener('touchstart', handleClick as EventListener, true)
    }
  }, [contextMenu, handleClose])

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (pressTimerRef.current) {
        clearTimeout(pressTimerRef.current)
      }
    }
  }, [])

  // Build menu items
  const menuItems: ContextMenuOption[] = []
  
  if (onCreate) {
    menuItems.push({
      label: 'Create',
      icon: <Add />,
      onClick: () => {
        onCreate()
        handleClose()
      },
    })
  }

  if (onEdit && contextMenu?.rowId !== null && contextMenu?.rowId !== undefined) {
    menuItems.push({
      label: 'Edit',
      icon: <Edit />,
      onClick: () => {
        onEdit(contextMenu.rowId!)
        handleClose()
      },
    })
  }

  if (onDelete && contextMenu?.rowId !== null && contextMenu?.rowId !== undefined) {
    menuItems.push({
      label: 'Delete',
      icon: <Delete />,
      onClick: () => {
        onDelete(contextMenu.rowId!)
        handleClose()
      },
    })
  }

  // Add custom options
  menuItems.push(...customOptions)

  const ContextMenuComponent = contextMenu ? (
    <Menu
      open={contextMenu !== null}
      onClose={handleClose}
      anchorReference="anchorPosition"
      anchorPosition={
        contextMenu !== null
          ? { top: contextMenu.mouseY, left: contextMenu.mouseX }
          : undefined
      }
      MenuListProps={{
        'aria-labelledby': 'context-menu',
      }}
      sx={{
        '& .MuiPaper-root': {
          minWidth: 150,
        },
      }}
    >
      {menuItems.map((item, index) => (
        <MenuItem
          key={index}
          onClick={item.onClick}
          disabled={item.disabled}
        >
          {item.icon && <ListItemIcon>{item.icon}</ListItemIcon>}
          <ListItemText>{item.label}</ListItemText>
        </MenuItem>
      ))}
    </Menu>
  ) : null

  return {
    contextMenu,
    handleMouseDown,
    handleMouseUp,
    handleMouseMove,
    handleTouchStart,
    handleTouchEnd,
    handleTouchMove,
    handleContextMenu,
    handleClose,
    ContextMenuComponent,
  }
}

