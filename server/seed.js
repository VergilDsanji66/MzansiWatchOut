const seedData = [
  {
    id: 1,
    type: 'Robbery',
    location: 'Polokwane City Center, near Savannah Mall',
    description: 'Armed robbery at shopping center',
    anonymous: true,
    timestamp: new Date('2024-01-01T10:00:00Z').toISOString(),
    verified: false
  },
  {
    id: 2,
    type: 'Assault',
    location: 'Thohoyandou Main Road, opposite University of Venda',
    description: 'Street assault reported',
    anonymous: false,
    timestamp: new Date('2024-01-02T14:30:00Z').toISOString(),
    verified: false
  },
  {
    id: 3,
    type: 'Theft',
    location: 'Polokwane Game Shopping Center parking lot',
    description: 'Car theft in parking lot',
    anonymous: true,
    timestamp: new Date('2024-01-03T09:15:00Z').toISOString(),
    verified: false
  },
  {
    id: 4,
    type: 'Robbery',
    location: 'Thohoyandou residential area, Makhado Street',
    description: 'House robbery',
    anonymous: false,
    timestamp: new Date('2024-01-04T20:00:00Z').toISOString(),
    verified: false
  },
  {
    id: 5,
    type: 'Assault',
    location: 'Polokwane CBD, near taxi rank',
    description: 'Bar fight',
    anonymous: true,
    timestamp: new Date('2024-01-05T22:00:00Z').toISOString(),
    verified: false
  }
];

module.exports = seedData;
