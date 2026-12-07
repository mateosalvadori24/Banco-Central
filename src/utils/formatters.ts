export function formatNumber(value: number, decimals = 1): string {
  return value.toLocaleString('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatInteger(value: number): string {
  return Math.round(value).toLocaleString('es-AR');
}

export function formatFx(value: number): string {
  if (Math.abs(value) < 20) {
    return formatNumber(value, 2);
  }
  return formatInteger(value);
}

export function formatUsdM(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}USD ${Math.abs(Math.round(value)).toLocaleString('es-AR')}M`;
}

export function formatSignedDelta(value: number, decimals = 1, suffix = ''): string {
  const rounded = Number(value.toFixed(decimals));
  if (rounded === 0) {
    return `0${decimals > 0 ? ',' + '0'.repeat(decimals) : ''}${suffix}`;
  }
  const sign = rounded > 0 ? '+' : '-';
  return `${sign}${formatNumber(Math.abs(rounded), decimals)}${suffix}`;
}

export function formatSignedIntDelta(value: number, prefix = '', suffix = ''): string {
  const rounded = Math.round(value);
  if (rounded === 0) return `${prefix}0${suffix}`;
  const sign = rounded > 0 ? '+' : '-';
  return `${sign}${prefix}${Math.abs(rounded).toLocaleString('es-AR')}${suffix}`;
}

export function getExchangeRegimeLabel(regime: 'free-float' | 'crawling-peg' | 'strict-controls'): string {
  switch (regime) {
    case 'free-float':
      return 'Flotación Libre';
    case 'crawling-peg':
      return 'Crawling Peg';
    case 'strict-controls':
      return 'Control Estricto';
  }
}
