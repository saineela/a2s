/**
 * Unit registry and dimensional analysis.
 *
 * A quantity is a numeric value plus a unit. Dimensions are kept separately
 * from scale so that adding a length to a time is rejected. The registry covers
 * the SI base and derived units used by the A2S library, plus common teaching
 * units.
 */

export type Dimension = {
  length: number;
  mass: number;
  time: number;
  temperature: number;
  amount: number;
  current: number;
  luminous: number;
  angle: number;
};

export type UnitDefinition = {
  symbol: string;
  name: string;
  dimension: Dimension;
  /** Multiplier to the SI base unit. */
  toSI: number;
  /** Offset for affine units such as Celsius. */
  offset?: number;
};

const D = (parts: Partial<Dimension> = {}): Dimension => ({
  length: 0,
  mass: 0,
  time: 0,
  temperature: 0,
  amount: 0,
  current: 0,
  luminous: 0,
  angle: 0,
  ...parts,
});

export const DIMENSIONLESS = D();
export const LENGTH = D({length: 1});
export const MASS = D({mass: 1});
export const TIME = D({time: 1});
export const TEMPERATURE = D({temperature: 1});
export const AMOUNT = D({amount: 1});
export const CURRENT = D({current: 1});
export const ANGLE = D({angle: 1});

const defs: UnitDefinition[] = [
  {symbol: "", name: "dimensionless", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "1", name: "dimensionless", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "%", name: "percent", dimension: DIMENSIONLESS, toSI: 0.01},
  {symbol: "ppm", name: "parts per million", dimension: DIMENSIONLESS, toSI: 1e-6},
  // Length
  {symbol: "m", name: "metre", dimension: LENGTH, toSI: 1},
  {symbol: "km", name: "kilometre", dimension: LENGTH, toSI: 1000},
  {symbol: "cm", name: "centimetre", dimension: LENGTH, toSI: 0.01},
  {symbol: "mm", name: "millimetre", dimension: LENGTH, toSI: 0.001},
  {symbol: "um", name: "micrometre", dimension: LENGTH, toSI: 1e-6},
  {symbol: "nm", name: "nanometre", dimension: LENGTH, toSI: 1e-9},
  {symbol: "pm", name: "picometre", dimension: LENGTH, toSI: 1e-12},
  {symbol: "ft", name: "foot", dimension: LENGTH, toSI: 0.3048},
  {symbol: "mi", name: "mile", dimension: LENGTH, toSI: 1609.344},
  {symbol: "au", name: "astronomical unit", dimension: LENGTH, toSI: 1.495978707e11},
  {symbol: "ly", name: "light year", dimension: LENGTH, toSI: 9.4607304725808e15},
  // Mass
  {symbol: "kg", name: "kilogram", dimension: MASS, toSI: 1},
  {symbol: "g", name: "gram", dimension: MASS, toSI: 0.001},
  {symbol: "mg", name: "milligram", dimension: MASS, toSI: 1e-6},
  {symbol: "ug", name: "microgram", dimension: MASS, toSI: 1e-9},
  {symbol: "t", name: "tonne", dimension: MASS, toSI: 1000},
  {symbol: "lb", name: "pound", dimension: MASS, toSI: 0.45359237},
  {symbol: "u", name: "atomic mass unit", dimension: MASS, toSI: 1.6605390666e-27},
  // Time
  {symbol: "s", name: "second", dimension: TIME, toSI: 1},
  {symbol: "ms", name: "millisecond", dimension: TIME, toSI: 0.001},
  {symbol: "min", name: "minute", dimension: TIME, toSI: 60},
  {symbol: "h", name: "hour", dimension: TIME, toSI: 3600},
  {symbol: "day", name: "day", dimension: TIME, toSI: 86400},
  {symbol: "1/day", name: "per day", dimension: D({time: -1}), toSI: 1 / 86400},
  {symbol: "yr", name: "year", dimension: TIME, toSI: 31557600},
  // Temperature
  {symbol: "K", name: "kelvin", dimension: TEMPERATURE, toSI: 1},
  {symbol: "degC", name: "degree Celsius", dimension: TEMPERATURE, toSI: 1, offset: 273.15},
  {symbol: "degF", name: "degree Fahrenheit", dimension: TEMPERATURE, toSI: 5 / 9, offset: 255.3722222222},
  // Amount
  {symbol: "mol", name: "mole", dimension: AMOUNT, toSI: 1},
  {symbol: "mmol", name: "millimole", dimension: AMOUNT, toSI: 0.001},
  {symbol: "umol", name: "micromole", dimension: AMOUNT, toSI: 1e-6},
  // Current and derived electrical units
  {symbol: "A", name: "ampere", dimension: CURRENT, toSI: 1},
  {symbol: "mA", name: "milliampere", dimension: CURRENT, toSI: 0.001},
  {symbol: "C", name: "coulomb", dimension: D({current: 1, time: 1}), toSI: 1},
  {symbol: "V", name: "volt", dimension: D({mass: 1, length: 2, time: -3, current: -1}), toSI: 1},
  {symbol: "mV", name: "millivolt", dimension: D({mass: 1, length: 2, time: -3, current: -1}), toSI: 0.001},
  {symbol: "ohm", name: "ohm", dimension: D({mass: 1, length: 2, time: -3, current: -2}), toSI: 1},
  {symbol: "W", name: "watt", dimension: D({mass: 1, length: 2, time: -3}), toSI: 1},
  {symbol: "kW", name: "kilowatt", dimension: D({mass: 1, length: 2, time: -3}), toSI: 1000},
  {symbol: "J", name: "joule", dimension: D({mass: 1, length: 2, time: -2}), toSI: 1},
  {symbol: "kJ", name: "kilojoule", dimension: D({mass: 1, length: 2, time: -2}), toSI: 1000},
  {symbol: "cal", name: "calorie", dimension: D({mass: 1, length: 2, time: -2}), toSI: 4.184},
  {symbol: "kcal", name: "kilocalorie", dimension: D({mass: 1, length: 2, time: -2}), toSI: 4184},
  {symbol: "N", name: "newton", dimension: D({mass: 1, length: 1, time: -2}), toSI: 1},
  {symbol: "Pa", name: "pascal", dimension: D({mass: 1, length: -1, time: -2}), toSI: 1},
  {symbol: "kPa", name: "kilopascal", dimension: D({mass: 1, length: -1, time: -2}), toSI: 1000},
  {symbol: "MPa", name: "megapascal", dimension: D({mass: 1, length: -1, time: -2}), toSI: 1e6},
  {symbol: "atm", name: "atmosphere", dimension: D({mass: 1, length: -1, time: -2}), toSI: 101325},
  {symbol: "bar", name: "bar", dimension: D({mass: 1, length: -1, time: -2}), toSI: 100000},
  {symbol: "mmHg", name: "millimetre of mercury", dimension: D({mass: 1, length: -1, time: -2}), toSI: 133.322387415},
  // Volume
  {symbol: "m3", name: "cubic metre", dimension: D({length: 3}), toSI: 1},
  {symbol: "L", name: "litre", dimension: D({length: 3}), toSI: 0.001},
  {symbol: "mL", name: "millilitre", dimension: D({length: 3}), toSI: 1e-6},
  {symbol: "cm3", name: "cubic centimetre", dimension: D({length: 3}), toSI: 1e-6},
  // Concentration
  {symbol: "M", name: "molar", dimension: D({amount: 1, length: -3}), toSI: 1000},
  {symbol: "mM", name: "millimolar", dimension: D({amount: 1, length: -3}), toSI: 1},
  {symbol: "mol/L", name: "moles per litre", dimension: D({amount: 1, length: -3}), toSI: 1000},
  {symbol: "mol/kg", name: "molal", dimension: D({amount: 1, mass: -1}), toSI: 1},
  // Frequency and angles
  {symbol: "Hz", name: "hertz", dimension: D({time: -1}), toSI: 1},
  {symbol: "1/s", name: "per second", dimension: D({time: -1}), toSI: 1},
  {symbol: "kHz", name: "kilohertz", dimension: D({time: -1}), toSI: 1000},
  {symbol: "MHz", name: "megahertz", dimension: D({time: -1}), toSI: 1e6},
  {symbol: "GHz", name: "gigahertz", dimension: D({time: -1}), toSI: 1e9},
  {symbol: "THz", name: "terahertz", dimension: D({time: -1}), toSI: 1e12},
  {symbol: "rad", name: "radian", dimension: ANGLE, toSI: 1},
  {symbol: "deg", name: "degree", dimension: ANGLE, toSI: Math.PI / 180},
  // Magnetism and light
  {symbol: "T", name: "tesla", dimension: D({mass: 1, time: -2, current: -1}), toSI: 1},
  {symbol: "Wb", name: "weber", dimension: D({mass: 1, length: 2, time: -2, current: -1}), toSI: 1},
  {symbol: "F", name: "farad", dimension: D({mass: -1, length: -2, time: 4, current: 2}), toSI: 1},
  {symbol: "H", name: "henry", dimension: D({mass: 1, length: 2, time: -2, current: -2}), toSI: 1},
  {symbol: "Bq", name: "becquerel", dimension: D({time: -1}), toSI: 1},
  {symbol: "Gy", name: "gray", dimension: D({length: 2, time: -2}), toSI: 1},
  {symbol: "Sv", name: "sievert", dimension: D({length: 2, time: -2}), toSI: 1},
  // Compound teaching units
  {symbol: "eV", name: "electronvolt", dimension: D({mass: 1, length: 2, time: -2}), toSI: 1.602176634e-19},
  {symbol: "g/mol", name: "grams per mole", dimension: D({mass: 1, amount: -1}), toSI: 0.001},
  {symbol: "kg/mol", name: "kilograms per mole", dimension: D({mass: 1, amount: -1}), toSI: 1},
  {symbol: "J/mol", name: "joules per mole", dimension: D({mass: 1, length: 2, time: -2, amount: -1}), toSI: 1},
  {symbol: "kJ/mol", name: "kilojoules per mole", dimension: D({mass: 1, length: 2, time: -2, amount: -1}), toSI: 1000},
  {symbol: "J/(mol K)", name: "joules per mole kelvin", dimension: D({mass: 1, length: 2, time: -2, amount: -1, temperature: -1}), toSI: 1},
  {symbol: "J/K", name: "joules per kelvin", dimension: D({mass: 1, length: 2, time: -2, temperature: -1}), toSI: 1},
  {symbol: "J/(kg K)", name: "joules per kilogram kelvin", dimension: D({length: 2, time: -2, temperature: -1}), toSI: 1},
  {symbol: "kg/m3", name: "kilograms per cubic metre", dimension: D({mass: 1, length: -3}), toSI: 1},
  {symbol: "g/cm3", name: "grams per cubic centimetre", dimension: D({mass: 1, length: -3}), toSI: 1000},
  {symbol: "g/L", name: "grams per litre", dimension: D({mass: 1, length: -3}), toSI: 1},
  {symbol: "W/m2", name: "watts per square metre", dimension: D({mass: 1, time: -3}), toSI: 1},
  {symbol: "W/(m K)", name: "watts per metre kelvin", dimension: D({mass: 1, length: 1, time: -3, temperature: -1}), toSI: 1},
  {symbol: "V/m", name: "volts per metre", dimension: D({mass: 1, length: 1, time: -3, current: -1}), toSI: 1},
  {symbol: "N/m", name: "newtons per metre", dimension: D({mass: 1, time: -2}), toSI: 1},
  {symbol: "C/mol", name: "coulombs per mole", dimension: D({current: 1, time: 1, amount: -1}), toSI: 1},
  {symbol: "L/(mol s)", name: "litres per mole second", dimension: D({length: 3, amount: -1, time: -1}), toSI: 0.001},
  {symbol: "M/s", name: "molar per second", dimension: D({amount: 1, length: -3, time: -1}), toSI: 1000},
  {symbol: "mol/s", name: "moles per second", dimension: D({amount: 1, time: -1}), toSI: 1},
  {symbol: "S/m", name: "siemens per metre", dimension: D({mass: -1, length: -3, time: 3, current: 2}), toSI: 1},
  {symbol: "dB", name: "decibel", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "amu", name: "atomic mass unit", dimension: MASS, toSI: 1.6605390666e-27},
  {symbol: "C m", name: "coulomb metre", dimension: D({current: 1, time: 1, length: 1}), toSI: 1},
  {symbol: "D", name: "debye", dimension: D({current: 1, time: 1, length: 1}), toSI: 3.33564e-30},
  {symbol: "M⁻¹", name: "inverse molar", dimension: D({amount: -1, length: 3}), toSI: 0.001},
  {symbol: "mol⁻¹", name: "inverse mole", dimension: D({amount: -1}), toSI: 1},
  {symbol: "kg m/s", name: "kilogram metre per second", dimension: D({mass: 1, length: 1, time: -1}), toSI: 1},
  {symbol: "N s", name: "newton second", dimension: D({mass: 1, length: 1, time: -1}), toSI: 1},
  {symbol: "J s", name: "joule second", dimension: D({mass: 1, length: 2, time: -1}), toSI: 1},
  {symbol: "kWh", name: "kilowatt hour", dimension: D({mass: 1, length: 2, time: -2}), toSI: 3.6e6},
  {symbol: "kg/m³", name: "kilograms per cubic metre", dimension: D({mass: 1, length: -3}), toSI: 1},
  {symbol: "N/m²", name: "newtons per square metre", dimension: D({mass: 1, length: -1, time: -2}), toSI: 1},
  {symbol: "rad/s", name: "radians per second", dimension: D({angle: 1, time: -1}), toSI: 1},
  {symbol: "m/s²", name: "metres per second squared", dimension: D({length: 1, time: -2}), toSI: 1},
  {symbol: "m/s", name: "metres per second", dimension: D({length: 1, time: -1}), toSI: 1},
  {symbol: "m/s2", name: "metres per second squared", dimension: D({length: 1, time: -2}), toSI: 1},
  {symbol: "N m", name: "newton metre", dimension: D({mass: 1, length: 2, time: -2}), toSI: 1},
  {symbol: "kg m²", name: "kilogram metre squared", dimension: D({mass: 1, length: 2}), toSI: 1},
  {symbol: "kg m²/s", name: "kilogram metre squared per second", dimension: D({mass: 1, length: 2, time: -1}), toSI: 1},
  {symbol: "rad/s²", name: "radians per second squared", dimension: D({angle: 1, time: -2}), toSI: 1},
  {symbol: "Mt TNT", name: "megaton of TNT", dimension: D({mass: 1, length: 2, time: -2}), toSI: 4.184e15},
  {symbol: "1/m", name: "per metre", dimension: D({length: -1}), toSI: 1},
  {symbol: "Da", name: "dalton", dimension: MASS, toSI: 1.6605390666e-27},
  {symbol: "bp", name: "base pair", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "cells", name: "cells", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "copies", name: "copies", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "CFU/mL", name: "colony forming units per millilitre", dimension: D({length: -3}), toSI: 1e6},
  {symbol: "cells/mL", name: "cells per millilitre", dimension: D({length: -3}), toSI: 1e6},
  {symbol: "spikes/s", name: "spikes per second", dimension: D({time: -1}), toSI: 1},
  {symbol: "L/min", name: "litres per minute", dimension: D({length: 3, time: -1}), toSI: 0.001 / 60},
  {symbol: "mL/min", name: "millilitres per minute", dimension: D({length: 3, time: -1}), toSI: 1e-6 / 60},
  {symbol: "bpm", name: "beats per minute", dimension: D({time: -1}), toSI: 1 / 60},
  {symbol: "kg/m2", name: "kilograms per square metre", dimension: D({mass: 1, length: -2}), toSI: 1},
  {symbol: "ug/mL", name: "micrograms per millilitre", dimension: D({mass: 1, length: -3}), toSI: 0.001},
  {symbol: "kcal/mol", name: "kilocalories per mole", dimension: D({mass: 1, length: 2, time: -2, amount: -1}), toSI: 4184},
  {symbol: "m²", name: "square metre", dimension: D({length: 2}), toSI: 1},
  {symbol: "m³", name: "cubic metre", dimension: D({length: 3}), toSI: 1},
  {symbol: "m³/s", name: "cubic metre per second", dimension: D({length: 3, time: -1}), toSI: 1},
  {symbol: "kDa", name: "kilodalton", dimension: MASS, toSI: 1.6605390666e-24},
  {symbol: "individuals", name: "individuals", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "nmol/s", name: "nanomoles per second", dimension: D({amount: 1, time: -1}), toSI: 1e-9},
  {symbol: "µL/s", name: "microlitres per second", dimension: D({length: 3, time: -1}), toSI: 1e-9},
  {symbol: "individuals/km²", name: "individuals per square kilometre", dimension: D({length: -2}), toSI: 1e-6},
  {symbol: "mg/mL", name: "milligrams per millilitre", dimension: D({mass: 1, length: -3}), toSI: 1},
  {symbol: "cases", name: "cases", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "nA", name: "nanoampere", dimension: CURRENT, toSI: 1e-9},
  {symbol: "km2", name: "square kilometre", dimension: D({length: 2}), toSI: 1e6},
  {symbol: "km3", name: "cubic kilometre", dimension: D({length: 3}), toSI: 1e9},
  {symbol: "m2", name: "square metre", dimension: D({length: 2}), toSI: 1},
  {symbol: "cm/yr", name: "centimetres per year", dimension: D({length: 1, time: -1}), toSI: 0.01 / 31557600},
  {symbol: "mm/yr", name: "millimetres per year", dimension: D({length: 1, time: -1}), toSI: 0.001 / 31557600},
  {symbol: "m/yr", name: "metres per year", dimension: D({length: 1, time: -1}), toSI: 1 / 31557600},
  {symbol: "cm/s", name: "centimetres per second", dimension: D({length: 1, time: -1}), toSI: 0.01},
  {symbol: "mm/s", name: "millimetres per second", dimension: D({length: 1, time: -1}), toSI: 0.001},
  {symbol: "km/s", name: "kilometres per second", dimension: D({length: 1, time: -1}), toSI: 1000},
  {symbol: "km/h", name: "kilometres per hour", dimension: D({length: 1, time: -1}), toSI: 1 / 3.6},
  {symbol: "kt", name: "knot", dimension: D({length: 1, time: -1}), toSI: 0.514444},
  {symbol: "km/day", name: "kilometres per day", dimension: D({length: 1, time: -1}), toSI: 1000 / 86400},
  {symbol: "mm/h", name: "millimetres per hour", dimension: D({length: 1, time: -1}), toSI: 0.001 / 3600},
  {symbol: "GPa", name: "gigapascal", dimension: D({mass: 1, length: -1, time: -2}), toSI: 1e9},
  {symbol: "hPa", name: "hectopascal", dimension: D({mass: 1, length: -1, time: -2}), toSI: 100},
  {symbol: "MW", name: "megawatt", dimension: D({mass: 1, length: 2, time: -3}), toSI: 1e6},
  {symbol: "GW", name: "gigawatt", dimension: D({mass: 1, length: 2, time: -3}), toSI: 1e9},
  {symbol: "TW", name: "terawatt", dimension: D({mass: 1, length: 2, time: -3}), toSI: 1e12},
  {symbol: "EJ", name: "exajoule", dimension: D({mass: 1, length: 2, time: -2}), toSI: 1e18},
  {symbol: "Gt", name: "gigatonne", dimension: MASS, toSI: 1e12},
  {symbol: "Mt", name: "megatonne", dimension: MASS, toSI: 1e9},
  {symbol: "Myr", name: "million years", dimension: TIME, toSI: 1e6 * 31557600},
  {symbol: "Gyr", name: "billion years", dimension: TIME, toSI: 1e9 * 31557600},
  {symbol: "kyr", name: "thousand years", dimension: TIME, toSI: 1e3 * 31557600},
  {symbol: "ppb", name: "parts per billion", dimension: DIMENSIONLESS, toSI: 1e-9},
  {symbol: "J/m2", name: "joules per square metre", dimension: D({mass: 1, time: -2}), toSI: 1},
  {symbol: "J/kg", name: "joules per kilogram", dimension: D({length: 2, time: -2}), toSI: 1},
  {symbol: "N/m", name: "newtons per metre", dimension: D({mass: 1, time: -2}), toSI: 1},
  {symbol: "Pa s", name: "pascal second", dimension: D({mass: 1, length: -1, time: -1}), toSI: 1},
  {symbol: "K/m", name: "kelvin per metre", dimension: D({temperature: 1, length: -1}), toSI: 1},
  {symbol: "K/km", name: "kelvin per kilometre", dimension: D({temperature: 1, length: -1}), toSI: 0.001},
  {symbol: "mW/m2", name: "milliwatts per square metre", dimension: D({mass: 1, time: -3}), toSI: 0.001},
  {symbol: "kW/m", name: "kilowatts per metre", dimension: D({mass: 1, length: 1, time: -3}), toSI: 1000},
  {symbol: "kWh/m2", name: "kilowatt hours per square metre", dimension: D({mass: 1, time: -2}), toSI: 3.6e6},
  {symbol: "kg/s", name: "kilograms per second", dimension: D({mass: 1, time: -1}), toSI: 1},
  {symbol: "pc", name: "parsec", dimension: LENGTH, toSI: 3.0856775814913673e16},
  {symbol: "Mpc", name: "megaparsec", dimension: LENGTH, toSI: 3.0856775814913673e22},
  {symbol: "arcsec", name: "arcsecond", dimension: ANGLE, toSI: Math.PI / 648000},
  {symbol: "mag", name: "magnitude", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "mGal", name: "milligal", dimension: D({length: 1, time: -2}), toSI: 1e-5},
  {symbol: "R_sun", name: "solar radius", dimension: LENGTH, toSI: 6.957e8},
  {symbol: "g0", name: "standard gravity", dimension: D({length: 1, time: -2}), toSI: 9.80665},
  {symbol: "um/s", name: "micrometres per second", dimension: D({length: 1, time: -1}), toSI: 1e-6},
  {symbol: "m3/s", name: "cubic metres per second", dimension: D({length: 3, time: -1}), toSI: 1},
  {symbol: "m2/s", name: "square metres per second", dimension: D({length: 2, time: -1}), toSI: 1},
  {symbol: "mm/day", name: "millimetres per day", dimension: D({length: 1, time: -1}), toSI: 0.001 / 86400},
  {symbol: "B", name: "byte", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "KB", name: "kilobyte", dimension: DIMENSIONLESS, toSI: 1000},
  {symbol: "MB", name: "megabyte", dimension: DIMENSIONLESS, toSI: 1e6},
  {symbol: "GB", name: "gigabyte", dimension: DIMENSIONLESS, toSI: 1e9},
  {symbol: "TB", name: "terabyte", dimension: DIMENSIONLESS, toSI: 1e12},
  {symbol: "bit", name: "bit", dimension: DIMENSIONLESS, toSI: 1},
  {symbol: "kbit", name: "kilobit", dimension: DIMENSIONLESS, toSI: 1000},
  {symbol: "Mbit", name: "megabit", dimension: DIMENSIONLESS, toSI: 1e6},
  {symbol: "Gbit", name: "gigabit", dimension: DIMENSIONLESS, toSI: 1e9},
  {symbol: "ns", name: "nanosecond", dimension: TIME, toSI: 1e-9},
  {symbol: "us", name: "microsecond", dimension: TIME, toSI: 1e-6},
  {symbol: "ops/s", name: "operations per second", dimension: D({time: -1}), toSI: 1},
  {symbol: "GB/s", name: "gigabytes per second", dimension: D({time: -1}), toSI: 1e9},
  {symbol: "Mbps", name: "megabits per second", dimension: D({time: -1}), toSI: 1e6},
  {symbol: "um3", name: "cubic micrometre", dimension: D({length: 3}), toSI: 1e-18},
  {symbol: "kJ/K", name: "kilojoules per kelvin", dimension: D({mass: 1, length: 2, time: -2, temperature: -1}), toSI: 1000},
];

const UNIT_MAP = new Map(defs.map((unit) => [unit.symbol, unit]));

// Unit symbols are case-sensitive: m is metre and M is molar. A lower-case
// fallback is kept only for symbols whose lower-case form is unambiguous.
const LOWER_UNIT_MAP = new Map<string, UnitDefinition | null>();
for (const unit of defs) {
  const key = unit.symbol.toLowerCase();
  LOWER_UNIT_MAP.set(key, LOWER_UNIT_MAP.has(key) ? null : unit);
}

export const UNITS = defs;

export function getUnit(symbol: string): UnitDefinition | undefined {
  const text = symbol.trim();
  const exact = UNIT_MAP.get(text);
  if (exact) return exact;
  return LOWER_UNIT_MAP.get(text.toLowerCase()) ?? undefined;
}

export function isKnownUnit(symbol: string): boolean {
  return getUnit(symbol) !== undefined;
}

export function dimensionOf(symbol: string): Dimension {
  const unit = getUnit(symbol);
  if (!unit) throw new Error(`Unknown unit "${symbol}".`);
  return unit.dimension;
}

export function sameDimension(left: Dimension, right: Dimension): boolean {
  return (Object.keys(left) as Array<keyof Dimension>).every((key) => left[key] === right[key]);
}

export function dimensionName(dimension: Dimension): string {
  const parts: string[] = [];
  const names: Array<[keyof Dimension, string]> = [
    ["length", "length"],
    ["mass", "mass"],
    ["time", "time"],
    ["temperature", "temperature"],
    ["amount", "amount"],
    ["current", "current"],
    ["luminous", "luminous intensity"],
    ["angle", "angle"],
  ];
  for (const [key, name] of names) {
    if (dimension[key] !== 0) parts.push(`${name}^${dimension[key]}`);
  }
  return parts.length === 0 ? "dimensionless" : parts.join(" · ");
}

export function convert(value: number, from: string, to: string): number {
  const source = getUnit(from);
  const target = getUnit(to);
  if (!source || !target) {
    throw new Error(`Unknown unit conversion: "${from}" to "${to}".`);
  }
  if (!sameDimension(source.dimension, target.dimension)) {
    throw new Error(`Cannot convert ${from} (${dimensionName(source.dimension)}) to ${to} (${dimensionName(target.dimension)}).`);
  }
  const sourceSI = value * source.toSI + (source.offset ?? 0);
  return (sourceSI - (target.offset ?? 0)) / target.toSI;
}

export type Quantity = {value: number; unit: string};

export function quantity(value: number, unit = ""): Quantity {
  if (!isKnownUnit(unit)) throw new Error(`Unknown unit "${unit}".`);
  return {value, unit};
}

export function addQuantities(left: Quantity, right: Quantity): Quantity {
  const leftUnit = getUnit(left.unit);
  const rightUnit = getUnit(right.unit);
  if (!leftUnit || !rightUnit || !sameDimension(leftUnit.dimension, rightUnit.dimension)) {
    throw new Error("Cannot add quantities with different dimensions.");
  }
  return {value: left.value + convert(right.value, right.unit, left.unit), unit: left.unit};
}

export function multiplyQuantities(left: Quantity, right: Quantity): Quantity {
  const leftUnit = getUnit(left.unit);
  const rightUnit = getUnit(right.unit);
  if (!leftUnit || !rightUnit) throw new Error("Unknown unit.");
  const dimension: Dimension = {...leftUnit.dimension};
  for (const key of Object.keys(dimension) as Array<keyof Dimension>) {
    dimension[key] += rightUnit.dimension[key];
  }
  return {value: left.value * right.value, unit: `composite:${dimensionName(dimension)}`};
}

export function assertSameDimension(left: string, right: string): void {
  if (!sameDimension(dimensionOf(left), dimensionOf(right))) {
    throw new Error(`Incompatible units: ${left} and ${right}.`);
  }
}

/** Validate every declared unit in a unit map and return the unknown symbols. */
export function unknownUnits(units: Record<string, string>): string[] {
  return Object.entries(units)
    .filter(([, unit]) => unit !== "" && !isKnownUnit(unit))
    .map(([key, unit]) => `${key}: ${unit}`);
}

export function unitSummary(): Array<{symbol: string; name: string; dimension: string}> {
  return defs.map((unit) => ({symbol: unit.symbol, name: unit.name, dimension: dimensionName(unit.dimension)}));
}
