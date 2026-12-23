/*
 * Doctorio's English for Selldone's own booking parts on a product page that is not a visit. Selldone's storefront language pack has no
 * "service_design.refined.*" (the keys live in its dashboard pack), so the booking widget showed the raw keys
 * (SERVICE_DESIGN.REFINED.CHECKIN). Merged once into Selldone's i18n beside the basket word
 * (kalio-brand.ts bagWords), English only; another language keeps Selldone's own words.
 */
export const DX_SELLDONE_EN = {
  service_design: {
    refined: {
      /* the booking widget: the visit's hours and the two date fields */
      checkin: "From",
      checkout: "To",
      pickup: "From",
      return: "To",
      units: "units",
      /* Selldone's newer calendar and appointment request (shown when a product uses them) */
      dates_title: "Dates",
      available: "Available",
      blocked: "Not available",
      selected_dates: "{count} dates selected",
      select_dates: "Select one date, or two dates for a range.",
      clear_selection: "Clear selection",
      unavailable_dates: "Dates that are not available",
      previous_month: "Previous month",
      next_month: "Next month",
      blocked_range: "This range includes dates that are not available. Choose another range.",
      request_date: "Day of the visit",
      request_time: "Hour of the visit",
      request_timezone: "Times in {timezone}",
      request_help: "Choose the hour you prefer. The clinic confirms the visit.",
      request_no_times: "No hours are open on this day.",
      request_summary: "Your visit",
      request_clear: "Clear",
      week_days: "Weekdays",
      selected_hours: "{count} selected hours",
      all_hours: "Select all hours",
      clear_day: "Clear this day",
      show_all_hours: "Show all 24 hours",
      show_daytime_hours: "Show daytime hours",
      make_available: "Make available",
      block_dates: "Block dates",
    },
  },
  global: {
    service: {
      appointment: {
        title: "Visit time",
        message: "Pick a day, then one of the open hours.",
      },
      booking: {
        title: "Visit dates",
        message: "Choose the day of the visit. The end date is set to the day after; move it for a longer job.",
      },
    },
  },
};
