// Claude-inspired dark theme tokens
export const T = {
  bg:              '#1C1917',
  surface:         '#262421',
  surfaceHover:    '#2E2B27',
  surfaceRaised:   '#312E2A',
  border:          '#3A3730',
  borderSubtle:    '#2E2B27',
  borderFocus:     '#D97748',

  text:            '#F5F3EE',
  textSecondary:   '#9B9792',
  textMuted:       '#5C5955',

  accent:          '#D97748',
  accentHover:     '#C86238',
  accentMuted:     'rgba(217, 119, 72, 0.15)',

  error:           '#E05D44',
  errorMuted:      'rgba(224, 93, 68, 0.15)',
  success:         '#5A9B6A',
  warning:         '#D4A843',
}

export const STATUS_COLOR = {
  'Idle':                T.textMuted,
  'Loading SOPs...':     T.warning,
  'Connecting to AI...': T.warning,
  'Streaming...':        T.success,
  'Completed':           T.success,
  'Aborted':             T.warning,
  'Error':               T.error,
}
