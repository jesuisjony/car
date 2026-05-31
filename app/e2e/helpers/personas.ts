export const qaPersonas = {
  passenger: {
    email: 'passenger.cecilia@demo.car.test',
    password: 'DemoCecilia2026!',
    displayName: 'Cecilia',
  },
  unverifiedPassenger: {
    email: 'passenger.marcos@demo.car.test',
    password: 'DemoMarcos2026!',
    displayName: 'Marcos',
  },
  verifiedDriver: {
    email: 'driver.verified@demo.car.test',
    password: 'DemoDriver2026!',
    displayName: 'Manuel',
  },
  upgradeDriver: {
    email: 'driver.upgrade@demo.car.test',
    password: 'DemoUpgrade2026!',
    displayName: 'Lucía',
  },
  admin: {
    email: 'admin.super@demo.car.test',
    password: 'DemoSuperAdmin2026!',
    displayName: 'SofíaAdmin',
  },
} as const;

export type QaPersonaName = keyof typeof qaPersonas;
