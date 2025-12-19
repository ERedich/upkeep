/**
 * Utility function to make API requests with user authentication headers
 */
export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  // Get user from localStorage
  const userStr = localStorage.getItem('user')
  let userId: string | null = null
  
  if (userStr) {
    try {
      const user = JSON.parse(userStr)
      userId = user.id?.toString() || null
    } catch (e) {
      console.error('Error parsing user from localStorage:', e)
    }
  }

  // Merge headers
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  
  if (userId) {
    headers.set('x-user-id', userId)
  }

  // Make the request with merged options
  return fetch(url, {
    ...options,
    headers,
  })
}

