const sectors = [
  'AI & ML',
  'Fintech',
  'Healthtech',
  'Edtech',
  'Climate tech',
  'Consumer',
];

export const mockStartups = Array.from({ length: 60 }, (_, index) => ({
  id: `startup-${index + 1}`,
  sector: sectors[index % sectors.length],
}));
