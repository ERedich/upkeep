import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

/**
 * Format time in 24-hour format (HH:mm:ss)
 */
export const formatTime24h = (date: Date | dayjs.Dayjs): string => {
  return dayjs(date).format('HH:mm:ss')
}

/**
 * Format time in 24-hour format without seconds (HH:mm)
 */
export const formatTime24hShort = (date: Date | dayjs.Dayjs): string => {
  return dayjs(date).format('HH:mm')
}

/**
 * Format full date (e.g., "Monday, December 11, 2024")
 */
export const formatFullDate = (date: Date | dayjs.Dayjs): string => {
  return dayjs(date).format('dddd, MMMM D, YYYY')
}

/**
 * Format date in a short format (e.g., "Dec 11, 2024")
 */
export const formatShortDate = (date: Date | dayjs.Dayjs): string => {
  return dayjs(date).format('MMM D, YYYY')
}

/**
 * Format date and time together
 */
export const formatDateTime = (date: Date | dayjs.Dayjs): string => {
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

/**
 * Get current date/time as dayjs object
 */
export const now = () => dayjs()

/**
 * Check if a date is today
 */
export const isToday = (date: Date | dayjs.Dayjs): boolean => {
  return dayjs(date).isSame(dayjs(), 'day')
}

/**
 * Get relative time (e.g., "2 hours ago", "in 3 days")
 */
export const getRelativeTime = (date: Date | dayjs.Dayjs): string => {
  return dayjs(date).fromNow()
}

/**
 * Add time to a date
 */
export const addTime = (
  date: Date | dayjs.Dayjs,
  amount: number,
  unit: 'day' | 'week' | 'month' | 'year' | 'hour' | 'minute' | 'second'
): dayjs.Dayjs => {
  return dayjs(date).add(amount, unit)
}

/**
 * Subtract time from a date
 */
export const subtractTime = (
  date: Date | dayjs.Dayjs,
  amount: number,
  unit: 'day' | 'week' | 'month' | 'year' | 'hour' | 'minute' | 'second'
): dayjs.Dayjs => {
  return dayjs(date).subtract(amount, unit)
}


