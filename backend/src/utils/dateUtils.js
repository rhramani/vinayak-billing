const { format, startOfDay, endOfDay, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subMonths } = require('date-fns');
const { toZonedTime, fromZonedTime } = require('date-fns-tz');

const TIMEZONE = 'Asia/Kolkata';

// Get current date/time in Asia/Kolkata
const getNowIST = () => {
  return toZonedTime(new Date(), TIMEZONE);
};

// Format a date to standard display format: e.g. "04 Sep 2026"
const formatDateDisplay = (date) => {
  if (!date) return '-';
  const zoned = toZonedTime(new Date(date), TIMEZONE);
  return format(zoned, 'dd MMM yyyy');
};

// Format a date with time: e.g. "04 Sep 2026, 05:30 PM"
const formatDateTimeDisplay = (date) => {
  if (!date) return '-';
  const zoned = toZonedTime(new Date(date), TIMEZONE);
  return format(zoned, 'dd MMM yyyy, hh:mm a');
};

// Parse input date string or Date to UTC bounds for querying by IST day
const getDateRangeBounds = (preset, customStart, customEnd) => {
  const now = new Date();
  let start;
  let end;

  switch (preset) {
    case 'today':
      start = startOfDay(now);
      end = endOfDay(now);
      break;
    case 'yesterday': {
      const yesterday = subDays(now, 1);
      start = startOfDay(yesterday);
      end = endOfDay(yesterday);
      break;
    }
    case 'thisWeek':
      start = startOfWeek(now, { weekStartsOn: 1 }); // Monday
      end = endOfWeek(now, { weekStartsOn: 1 });
      break;
    case 'thisMonth':
      start = startOfMonth(now);
      end = endOfMonth(now);
      break;
    case 'lastMonth': {
      const lastMonth = subMonths(now, 1);
      start = startOfMonth(lastMonth);
      end = endOfMonth(lastMonth);
      break;
    }
    case 'custom':
      if (customStart && customEnd) {
        start = startOfDay(new Date(customStart));
        end = endOfDay(new Date(customEnd));
      } else if (customStart) {
        start = startOfDay(new Date(customStart));
        end = endOfDay(new Date(customStart));
      } else {
        start = startOfDay(now);
        end = endOfDay(now);
      }
      break;
    case 'all':
      start = new Date(0);
      end = new Date(8640000000000000);
      break;
    default:
      start = startOfDay(now);
      end = endOfDay(now);
      break;
  }

  return { start, end };
};

module.exports = {
  TIMEZONE,
  getNowIST,
  formatDateDisplay,
  formatDateTimeDisplay,
  getDateRangeBounds,
};
