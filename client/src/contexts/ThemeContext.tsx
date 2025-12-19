import { createContext, useContext, useState, useMemo } from 'react'
import type { ReactNode } from 'react'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'

type ThemeMode = 'light' | 'dark'

interface ThemeContextType {
  mode: ThemeMode
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeContextProvider')
  }
  return context
}

interface ThemeContextProviderProps {
  children: ReactNode
}

export const ThemeContextProvider = ({ children }: ThemeContextProviderProps) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const savedMode = localStorage.getItem('themeMode')
    return (savedMode === 'light' || savedMode === 'dark' ? savedMode : 'dark') as ThemeMode
  })

  const toggleTheme = () => {
    setMode((prevMode) => {
      const newMode = prevMode === 'light' ? 'dark' : 'light'
      localStorage.setItem('themeMode', newMode)
      return newMode
    })
  }

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: { main: mode === 'light' ? '#1f6feb' : '#ff9800' }, // Blue for light, orange for dark
          secondary: { main: '#ff7043' },
          ...(mode === 'light'
            ? {
                background: {
                  default: '#f6f8fa',
                  paper: '#ffffff',
                },
                text: {
                  primary: 'rgba(0, 0, 0, 0.87)',
                  secondary: 'rgba(0, 0, 0, 0.6)',
                },
              }
            : {
                background: {
                  default: '#050810', // Industrial dark blue-black
                  paper: 'rgba(15, 18, 28, 0.95)', // Dark glassmorphism
                },
                text: {
                  primary: 'rgba(255, 255, 255, 0.95)',
                  secondary: 'rgba(255, 255, 255, 0.7)',
                },
                divider: 'rgba(120, 140, 160, 0.2)', // Gray-blueish divider
              }),
        },
        shape: {
          borderRadius: 2,
        },
        typography: {
          fontFamily: `'Inter', 'Roboto', 'Helvetica', 'Arial', sans-serif`,
          h4: { fontWeight: 700 },
          h6: { fontWeight: 600 },
        },
        components: {
          MuiButton: {
            styleOverrides: {
              root: {
                textTransform: 'none',
                fontWeight: 600,
                transition: 'background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                border: mode === 'light' ? '1px solid #e5e7eb' : '1px solid rgba(120, 140, 160, 0.2)',
                transition: 'background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease',
                ...(mode === 'dark' && {
                  bgcolor: 'rgba(15, 18, 28, 0.95)',
                  backdropFilter: 'blur(12px)',
                }),
              },
            },
          },
          MuiDataGrid: {
            styleOverrides: {
              root: {
                transition: 'background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease',
                ...(mode === 'dark' && {
                  border: 'none',
                  '& .MuiDataGrid-cell': {
                    borderColor: 'rgba(120, 140, 160, 0.15)',
                    color: 'rgba(255, 255, 255, 0.9)',
                    transition: 'background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease',
                  },
                  '& .MuiDataGrid-columnHeaders': {
                    borderColor: 'rgba(120, 140, 160, 0.2)',
                    backgroundColor: 'rgba(15, 18, 28, 0.8)',
                    color: 'rgba(255, 255, 255, 0.9)',
                    transition: 'background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease',
                  },
                  '& .MuiDataGrid-footerContainer': {
                    borderColor: 'rgba(120, 140, 160, 0.2)',
                    borderTop: '1px solid rgba(120, 140, 160, 0.2)',
                    transition: 'background-color 0.3s ease, border-color 0.3s ease',
                  },
                  '& .MuiDataGrid-row:hover': {
                    backgroundColor: 'rgba(255, 152, 0, 0.1)',
                  },
                }),
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                textTransform: 'none',
                fontWeight: 600,
                transition: 'background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
                ...(mode === 'dark' && {
                  '&.MuiButton-contained': {
                    boxShadow: '0 4px 16px rgba(255, 152, 0, 0.35)',
                    '&:hover': {
                      boxShadow: '0 6px 24px rgba(255, 152, 0, 0.5)',
                    },
                  },
                }),
              },
            },
          },
          MuiAlert: {
            styleOverrides: {
              root: {
                transition: 'background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease',
                ...(mode === 'dark' && {
                  '&.MuiAlert-standardError': {
                    bgcolor: 'rgba(211, 47, 47, 0.12)',
                    color: '#ff6b6b',
                    border: '1px solid rgba(211, 47, 47, 0.25)',
                  },
                  '&.MuiAlert-standardSuccess': {
                    bgcolor: 'rgba(46, 125, 50, 0.12)',
                    color: '#66bb6a',
                    border: '1px solid rgba(46, 125, 50, 0.25)',
                  },
                  '&.MuiAlert-standardInfo': {
                    bgcolor: 'rgba(25, 118, 210, 0.12)',
                    color: '#64b5f6',
                    border: '1px solid rgba(25, 118, 210, 0.25)',
                  },
                  '&.MuiAlert-standardWarning': {
                    bgcolor: 'rgba(237, 108, 2, 0.12)',
                    color: '#ffb74d',
                    border: '1px solid rgba(237, 108, 2, 0.25)',
                  },
                }),
              },
            },
          },
          MuiTooltip: {
            defaultProps: {
              placement: 'right',
            },
          },
          MuiInputLabel: {
            styleOverrides: {
              root: {
                '&.MuiInputLabel-outlined': {
                  transition: 'left 0.2s ease, right 0.2s ease, transform 0.2s ease',
                },
                '&[style*="right"]': {
                  textAlign: 'right',
                  '&.MuiInputLabel-shrink': {
                    textAlign: 'right',
                    '& > span': {
                      textAlign: 'right',
                      display: 'block',
                      width: '100%',
                    },
                  },
                },
              },
            },
          },
          MuiTextField: {
            styleOverrides: {
              root: {
                position: 'relative',
                '& .MuiOutlinedInput-root': {
                  transition: 'padding-right 0.2s ease',
                  '&:hover, &.Mui-focused': {
                    paddingRight: '100px', // Add padding to prevent text overlap with label on hover/focus
                    '& ~ .MuiInputLabel-root, & .MuiInputLabel-root': {
                      left: 'auto !important',
                      right: 14,
                      transformOrigin: 'top right',
                      textAlign: 'right',
                      justifyContent: 'flex-end',
                      '&.MuiInputLabel-shrink': {
                        transform: 'translate(0, -9px) scale(0.75)',
                        right: 14,
                        left: 'auto !important',
                        textAlign: 'right',
                        width: 'auto',
                        maxWidth: 'calc(100% - 28px)',
                        transformOrigin: 'top right',
                        display: 'flex',
                        justifyContent: 'flex-end',
                        alignItems: 'flex-start',
                        '& > span': {
                          textAlign: 'right',
                          display: 'inline-block',
                        },
                      },
                    },
                  },
                  '&:not(:hover):not(.Mui-focused)': {
                    paddingRight: '14px',
                    '& ~ .MuiInputLabel-root, & .MuiInputLabel-root': {
                      left: 14,
                      right: 'auto',
                      transformOrigin: 'top left',
                      textAlign: 'left',
                      '&.MuiInputLabel-shrink': {
                        transform: 'translate(14px, -9px) scale(0.75)',
                        left: 14,
                        right: 'auto',
                        textAlign: 'left',
                      },
                    },
                  },
                },
                '& .MuiFormHelperText-root': {
                  position: 'absolute',
                  right: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  margin: 0,
                  marginTop: 0,
                  marginLeft: 'auto',
                  textAlign: 'right',
                  pointerEvents: 'none',
                  zIndex: 1,
                  whiteSpace: 'nowrap',
                  opacity: 0,
                  transition: 'opacity 0.2s',
                },
                '&:focus-within .MuiFormHelperText-root': {
                  opacity: 1,
                },
                '& .MuiOutlinedInput-root.Mui-focused': {
                  '& ~ .MuiFormHelperText-root': {
                    opacity: 1,
                  },
                },
              },
            },
          },
        },
      }),
    [mode]
  )

  const value = useMemo(() => ({ mode, toggleTheme }), [mode])

  return (
    <ThemeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  )
}

