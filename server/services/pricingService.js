const DEFAULT_SERVICE_CATALOG = {
  'General Service': { basePrice: 500, isActive: true },
  'Oil Change': { basePrice: 400, isActive: true },
  'Battery Replacement': { basePrice: 300, isActive: true },
  'Brake Repair': { basePrice: 800, isActive: true },
  'Tyre Replacement': { basePrice: 500, isActive: true },
  'Engine Repair': { basePrice: 2000, isActive: true },
  'AC Repair': { basePrice: 1500, isActive: true },
  'Emergency Breakdown': { basePrice: 700, isActive: true },
};

const SERVICE_ALIASES = {
  'Flat Tyre': 'Tyre Replacement',
  'Engine Failure': 'Engine Repair',
  'Battery Dead': 'Battery Replacement',
  'Brake Issue': 'Brake Repair',
  'Chain Problem': 'General Service',
  'Fuel Issue': 'Emergency Breakdown',
  'Overheating': 'Engine Repair',
  'Electrical Issue': 'General Service',
  'Other': 'General Service',
};

const getNumericEnv = (name, fallback) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) ? value : fallback;
};

const getPricingConfig = () => ({
  freeDistanceKm: getNumericEnv('PRICING_FREE_DISTANCE_KM', 3),
  distanceRatePerKm: getNumericEnv('PRICING_DISTANCE_RATE_PER_KM', 15),
  emergencyMultiplier: getNumericEnv('PRICING_EMERGENCY_MULTIPLIER', 0.3),
  currency: process.env.PRICING_CURRENCY || 'INR',
});

const getServiceCatalog = () => {
  const catalog = {};
  Object.entries(DEFAULT_SERVICE_CATALOG).forEach(([name, config]) => {
    catalog[name] = {
      ...config,
      basePrice: Number(config.basePrice) || 0,
      isActive: config.isActive !== false,
    };
  });
  return catalog;
};

const roundCurrency = (value) => Math.round(value);

const resolveServiceName = (serviceName, issueType) => {
  if (serviceName && typeof serviceName === 'string' && serviceName.trim()) {
    const requestedService = serviceName.trim();
    return SERVICE_ALIASES[requestedService] || requestedService;
  }

  if (issueType && typeof issueType === 'string' && issueType.trim()) {
    return SERVICE_ALIASES[issueType.trim()] || issueType.trim();
  }

  return null;
};

const calculateDynamicPrice = ({ serviceName, issueType, distanceKm = 0, partsCost = 0, isEmergency = false } = {}) => {
  const config = getPricingConfig();
  const catalog = getServiceCatalog();
  const resolvedServiceName = resolveServiceName(serviceName, issueType);

  if (!resolvedServiceName) {
    throw new Error('Service name is required.');
  }

  const serviceConfig = catalog[resolvedServiceName];
  if (!serviceConfig) {
    throw new Error(`Service '${resolvedServiceName}' is not available.`);
  }

  if (serviceConfig.isActive === false) {
    throw new Error(`Service '${resolvedServiceName}' is currently inactive.`);
  }

  if (config.freeDistanceKm < 0 || config.distanceRatePerKm < 0 || config.emergencyMultiplier < 0) {
    throw new Error('Pricing configuration values cannot be negative.');
  }

  if (config.emergencyMultiplier > 1) {
    throw new Error('Emergency multiplier cannot exceed 1.0.');
  }

  const basePrice = Number(serviceConfig.basePrice);
  if (!Number.isFinite(basePrice) || basePrice < 0) {
    throw new Error('Base price must be a valid non-negative number.');
  }

  const normalizedDistanceKm = Number(distanceKm || 0);
  const normalizedPartsCost = Number(partsCost || 0);

  if (!Number.isFinite(normalizedDistanceKm) || normalizedDistanceKm < 0) {
    throw new Error('Distance cannot be negative.');
  }

  if (!Number.isFinite(normalizedPartsCost) || normalizedPartsCost < 0) {
    throw new Error('Parts cost cannot be negative.');
  }

  const travelCharge = Math.max(0, normalizedDistanceKm - config.freeDistanceKm) * config.distanceRatePerKm;
  const emergencyCharge = isEmergency ? roundCurrency((basePrice + travelCharge) * config.emergencyMultiplier) : 0;
  const subtotal = basePrice + travelCharge + normalizedPartsCost;
  const totalPrice = subtotal + emergencyCharge;

  return {
    serviceName: resolvedServiceName,
    basePrice: roundCurrency(basePrice),
    travelCharge: roundCurrency(travelCharge),
    partsCost: roundCurrency(normalizedPartsCost),
    emergencyCharge: roundCurrency(emergencyCharge),
    subtotal: roundCurrency(subtotal),
    totalPrice: roundCurrency(totalPrice),
    currency: config.currency,
    distanceKm: roundCurrency(normalizedDistanceKm),
    isEmergency: Boolean(isEmergency),
  };
};

module.exports = {
  calculateDynamicPrice,
  getPricingConfig,
  getServiceCatalog,
  resolveServiceName,
  SERVICE_ALIASES,
};
